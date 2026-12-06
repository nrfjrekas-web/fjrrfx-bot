//+------------------------------------------------------------------+
//| FjrrFX-BOT.mq5                                                   |
//| Gabungan Trap & Step Trailing + Remote Firestore & Risk Guard    |
//| Allow WebRequest (Tools > Options > Expert Advisors), 3-4 URL:    |
//|  https://identitytoolkit.googleapis.com                           |
//|  https://securetoken.googleapis.com                               |
//|  https://firestore.googleapis.com                                 |
//|  https://exp.host           (push ke HP lewat aplikasi)           |
//|  https://api.telegram.org   (hanya bila memakai Telegram)         |
//+------------------------------------------------------------------+
#property copyright "FjrrFX-BOT"
#property link      "https://lynk.id/FajarBot.AutoTred"
#property version   "13.99"
#property strict
#include <Trade\Trade.mqh>

//--- INPUT KONEKSI APLIKASI FJRR-FX (URUTAN DIPERTAHANKAN)
const string ProjectId = "fjrrfx-bot";   // tertanam: pengguna cukup mengisi PairCode
const string ApiKey    = "AIzaSyCLuyrnQ1NqrHfYn_fu7POHAFU9_Bjqk1w";   // kunci web Firebase (bersifat publik)
input string   PairCode       = "";           // kode 8 karakter (sekali pakai)
input string   TelegramToken  = "";           // opsional: push gratis via bot Telegram
input string   TelegramChatId = "";           // opsional
input int      SyncSeconds    = 10;           // jangan diturunkan (kuota gratis)
input int    DayResetUTCOffset = 7;     // reset harian tiap 00:00 menurut zona ini (7 = WIB)

//--- USER SETTINGS (STRATEGI TRAP & TRAILING)
input group "=== USER SETTINGS ==="
input double   InpLotAwal     = 0.01;         // Start Lot
input double   InpMultiplier  = 2.0;          // Pengali Lot
input int      InpMaxStep     = 5;            // Max Step (Robot WAJIB berhenti di sini)
input int      InpTriggerTS   = 6000;         // Start Trailing (Poin)
input int      InpSL_Initial  = 4000;         // SL Awal (Poin)
input int      InpStepPoin    = 1000;         // Jarak Geser Trailing (Poin)

input group "=== PROTEKSI ==="
input int      InpSlippage    = 30;           // Max Slippage
input bool     InpUseIOC      = true;         // Mode Eksekusi Cepat

input group "=== SYSTEM SETTINGS ==="
input int      InpSL_Distance = 1000;         // Jarak SL dari Harga
input int      InpMagic       = 999891;

struct Ev { string id; string kind; string title; string body; };
string pushToks[];
string nick = "";
string lastCode = "";
CTrade trade;
Ev evq[];

string devId = "", refreshTok = "", idTok = "", ownerUid = "", handled = "";
datetime tokExp = 0, pausedUntil = 0, lastFailOrderTime = 0;
bool armed = false, paused = false, riskStop = false;
bool nOpen = true, nClose = true, nDaily = true, nRisk = true, nSys = true;
double maxLossPct = 5, maxLot = 1.0, dayStart = 0, peak = 0;
int maxPos = 10, dayKey = -1, syncN = 0, failN = 0;

double currentLot;
int currentStep = 0;
ENUM_POSITION_TYPE lastWinnerType = POSITION_TYPE_SELL;

//--- util -----------------------------------------------------------
string DB()            { return "https://firestore.googleapis.com/v1/projects/" + ProjectId + "/databases/(default)/documents"; }
string Nm(string path) { return "projects/" + ProjectId + "/databases/(default)/documents/" + path; }
string JH()            { return "Content-Type: application/json\r\nAuthorization: Bearer " + idTok + "\r\n"; }
string Sg(double v)    { return (v > 0 ? "+" : "") + DoubleToString(v, 2); }
string SV(string v)    { return "{\"stringValue\":\"" + v + "\"}"; }
string DV(double v, int d = 2) { return "{\"doubleValue\":" + DoubleToString(v, d) + "}"; }
string IV(long v)      { return "{\"integerValue\":\"" + IntegerToString(v) + "\"}"; }
datetime LocalNow() { return TimeGMT() + DayResetUTCOffset * 3600; }   // jam lokal pengguna
int TodayKey() { MqlDateTime t; TimeToStruct(LocalNow(), t); return t.year * 1000 + t.day_of_year; }

int VolumeDigits(double step)
{
   int dig = 0;
   double s = step;
   while(dig < 4 && MathAbs(s - MathRound(s)) > 1e-7)
   {
      s *= 10.0;
      dig++;
   }
   return dig;
}

// Mengembalikan 0.0 jika lot permintaan berada di bawah batas minimum simbol agar tidak dipaksa naik ke lot mahal
double NormalizeLotSafe(double lot)
{
   double minLot = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);
   double maxSymLot = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX);
   double stepLot = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP);
   if(stepLot <= 0) stepLot = 0.01;
   int vDig = VolumeDigits(stepLot);

   double capped = MathMin(lot, maxLot);
   if(maxSymLot > 0) capped = MathMin(capped, maxSymLot);
   if(capped < minLot - 1e-9) return 0.0;

   double norm = MathFloor((capped + 1e-9) / stepLot) * stepLot;
   if(norm < minLot - 1e-9) return 0.0;
   return NormalizeDouble(norm, vDig);
}

int Http(string method, string url, string headers, string body, string &out)
{
   char data[], res[]; string rh;
   if(body != "") { int n = StringToCharArray(body, data, 0, WHOLE_ARRAY, CP_UTF8); ArrayResize(data, n - 1); }
   int c = WebRequest(method, url, headers, 8000, data, res, rh);
   out = (ArraySize(res) > 0) ? CharArrayToString(res, 0, WHOLE_ARRAY, CP_UTF8) : "";
   if(c == -1) PrintFormat("WebRequest gagal (err %d). Cek whitelist URL: %s", GetLastError(), url);
   return c;
}

string ReadVal(string j, int p)
{
   int n = StringLen(j); p++;
   while(p < n && (StringGetCharacter(j, p) == ' ' || StringGetCharacter(j, p) == '\n' || StringGetCharacter(j, p) == '\r')) p++;
   if(p >= n) return "";
   if(StringGetCharacter(j, p) == '"') { p++; int e = StringFind(j, "\"", p); return e < 0 ? "" : StringSubstr(j, p, e - p); }
   int e = p;
   while(e < n) { ushort c = StringGetCharacter(j, e); if(c == ',' || c == '}' || c == ']' || c == ' ' || c == '\n' || c == '\r') break; e++; }
   return StringSubstr(j, p, e - p);
}
string JStr(string j, string k, int from = 0)
{
   int p = StringFind(j, "\"" + k + "\"", from); if(p < 0) return "";
   p = StringFind(j, ":", p + StringLen(k) + 2); if(p < 0) return "";
   return ReadVal(j, p);
}
string FVal(string j, string k, int from = 0)
{
   int p = StringFind(j, "\"" + k + "\"", from); if(p < 0) return "";
   int q = StringFind(j, "Value\"", p); if(q < 0) return "";
   q = StringFind(j, ":", q); if(q < 0) return "";
   return ReadVal(j, q);
}

//--- konfigurasi & token --------------------------------------------
void SaveCfg()
{
   int f = FileOpen("fjrrfx.cfg", FILE_WRITE | FILE_TXT | FILE_ANSI);
   if(f != INVALID_HANDLE) { FileWriteString(f, devId + "|" + refreshTok + "|" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + "|" + PairCode); FileClose(f); }
}
void LoadCfg()
{
   int f = FileOpen("fjrrfx.cfg", FILE_READ | FILE_TXT | FILE_ANSI); if(f == INVALID_HANDLE) return;
   string s = FileReadString(f), p[]; FileClose(f);
   int n = StringSplit(s, '|', p);
   if(n < 2) return;
   if(n >= 3 && StringToInteger(p[2]) != AccountInfoInteger(ACCOUNT_LOGIN))
   { Print("Terminal ini login ke akun lain. Buat kode pairing baru untuk akun ini."); GlobalVariablesDeleteAll("fjrrfx_"); return; }
   devId = p[0]; refreshTok = p[1];
   if(n >= 4) lastCode = p[3];
}
bool SignUp()
{
   string out;
   int c = Http("POST", "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + ApiKey, "Content-Type: application/json\r\n", "{\"returnSecureToken\":true}", out);
   if(c != 200) { Print("Daftar perangkat gagal (HTTP ", c, "). Pastikan Anonymous diaktifkan di Firebase Auth. ", out); return false; }
   idTok = JStr(out, "idToken"); refreshTok = JStr(out, "refreshToken"); devId = JStr(out, "localId");
   tokExp = TimeLocal() + (int)StringToInteger(JStr(out, "expiresIn")) - 120;
   return devId != "";
}
bool EnsureToken()
{
   if(idTok != "" && TimeLocal() < tokExp) return true;
   if(refreshTok == "") return false;
   string out;
   int c = Http("POST", "https://securetoken.googleapis.com/v1/token?key=" + ApiKey, "Content-Type: application/x-www-form-urlencoded\r\n", "grant_type=refresh_token&refresh_token=" + refreshTok, out);
   if(c != 200) { Print("Refresh token gagal (HTTP ", c, ")"); return false; }
   idTok = JStr(out, "id_token"); string r = JStr(out, "refresh_token"); if(r != "") refreshTok = r;
   tokExp = TimeLocal() + (int)StringToInteger(JStr(out, "expires_in")) - 120;
   return idTok != "";
}
int Commit(string writes, string &out) { return Http("POST", DB() + ":commit", JH(), "{\"writes\":[" + writes + "]}", out); }

//--- notifikasi -------------------------------------------------------
void Push(string id, string kind, string title, string body)
{
   int n = ArraySize(evq); if(n >= 30) return;
   ArrayResize(evq, n + 1); evq[n].id = id; evq[n].kind = kind; evq[n].title = title; evq[n].body = body;
}
void Telegram(string text)
{
   if(TelegramToken == "" || TelegramChatId == "") return;
   StringReplace(text, "\n", "\\n"); string out;
   Http("POST", "https://api.telegram.org/bot" + TelegramToken + "/sendMessage", "Content-Type: application/json\r\n", "{\"chat_id\":\"" + TelegramChatId + "\",\"text\":\"" + text + "\"}", out);
}
void ParseTokens(string j)   // token Expo Push milik HP pemilik (diisi aplikasi)
{
   ArrayResize(pushToks, 0); int p = 0;
   while(ArraySize(pushToks) < 5)
   {
      int q = StringFind(j, "PushToken[", p); if(q < 0) break;
      int st = q;
      if(q >= 8 && StringSubstr(j, q - 8, 8) == "Exponent") st = q - 8; else if(q >= 4 && StringSubstr(j, q - 4, 4) == "Expo") st = q - 4;
      int e = StringFind(j, "]", q); if(e < 0) break;
      int n = ArraySize(pushToks); ArrayResize(pushToks, n + 1); pushToks[n] = StringSubstr(j, st, e - st + 1); p = e + 1;
   }
}
void ExpoPush(string title, string body)   // push gratis ke HP lewat Expo, langsung dari EA
{
   int n = ArraySize(pushToks); if(n == 0) return;
   StringReplace(title, "\"", "'"); StringReplace(body, "\"", "'");
   string arr = "", out;
   for(int i = 0; i < n; i++)
   {
      if(i > 0) arr += ",";
      arr += "{\"to\":\"" + pushToks[i] + "\",\"title\":\"" + title + "\",\"body\":\"" + body + "\",\"sound\":\"default\",\"channelId\":\"trade\",\"priority\":\"high\"}";
   }
   Http("POST", "https://exp.host/--/api/v2/push/send", "Content-Type: application/json\r\nAccept: application/json\r\n", "[" + arr + "]", out);
}
void FlushEvents()
{
   int sent = 0;
   while(ArraySize(evq) > 0 && sent < 5)
   {
      Ev e = evq[0];
      bool on = (e.kind == "open" && nOpen) || (e.kind == "close" && nClose) || (e.kind == "daily" && nDaily) || (e.kind == "risk" && nRisk) || (e.kind == "system" && nSys);
      if(on)
      {
         string out;
         string w = "{\"update\":{\"name\":\"" + Nm("notifications/" + devId + "_" + e.id) + "\",\"fields\":{\"ownerUid\":" + SV(ownerUid) + ",\"accountId\":" + SV(devId) + ",\"kind\":" + SV(e.kind) + ",\"title\":" + SV(e.title) + ",\"body\":" + SV(e.body) + "}},\"updateTransforms\":[{\"fieldPath\":\"createdAt\",\"setToServerValue\":\"REQUEST_TIME\"}],\"currentDocument\":{\"exists\":false}}";
         int c = Commit(w, out);
         if(c == -1 || c == 401 || c == 429 || c >= 500) break;
         if(c == 200 || c == 403)
         {
            string lab = (nick != "" ? nick : "Akun " + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)));
            Telegram(lab + " · " + e.title + "\n" + e.body);
            ExpoPush(lab + " · " + e.title, e.body);
         }
      }
      for(int i = 1; i < ArraySize(evq); i++) evq[i - 1] = evq[i];
      ArrayResize(evq, ArraySize(evq) - 1); sent++;
   }
}

//--- risiko & hari ----------------------------------------------------
void DailySummary()
{
   long ln = (long)LocalNow(), mid = ln - (ln % 86400);   // 00:00 lokal
   datetime end = (datetime)(mid - (long)DayResetUTCOffset * 3600 + (long)(TimeTradeServer() - TimeGMT())), from = end - 86400;
   if(!HistorySelect(from, end)) return;
   double pl = 0; int n = 0;
   for(int i = 0; i < HistoryDealsTotal(); i++)
   {
      ulong t = HistoryDealGetTicket(i); if(t == 0) continue;
      long e = HistoryDealGetInteger(t, DEAL_ENTRY);
      if(e != DEAL_ENTRY_OUT && e != DEAL_ENTRY_OUT_BY) continue;
      pl += HistoryDealGetDouble(t, DEAL_PROFIT) + HistoryDealGetDouble(t, DEAL_SWAP) + HistoryDealGetDouble(t, DEAL_COMMISSION); n++;
   }
   Push("daily" + IntegerToString(dayKey), "daily", "Ringkasan harian: " + Sg(pl), IntegerToString(n) + " posisi ditutup kemarin.");
}
void DayRoll()
{
   int k = TodayKey(); if(k == dayKey) return;
   if(dayKey != -1) DailySummary();
   dayKey = k; riskStop = false; dayStart = AccountInfoDouble(ACCOUNT_EQUITY);
   GlobalVariableSet("fjrrfx_day", k); GlobalVariableSet("fjrrfx_ds", dayStart); GlobalVariableSet("fjrrfx_rs", 0);
}
int CloseAll()
{
   for(int i = PositionsTotal() - 1; i >= 0; i--) { ulong t = PositionGetTicket(i); if(t > 0) trade.PositionClose(t); }
   return PositionsTotal();
}
void Guard()
{
   DayRoll(); if(!armed) return;
   double eq = AccountInfoDouble(ACCOUNT_EQUITY);
   if(dayStart > 0 && dayStart - eq >= dayStart * maxLossPct / 100.0)
   {
      CloseAll(); armed = false; paused = false; riskStop = true; GlobalVariableSet("fjrrfx_rs", 1);
      Push("risk" + IntegerToString(dayKey), "risk", "Batas rugi harian tercapai", "Semua posisi ditutup dan EA dikunci sampai pukul 00:00. Setelah itu bisa diaktifkan lagi.");
      Print("BATAS RUGI HARIAN TERCAPAI: semua posisi ditutup, EA dikunci sampai pukul 00:00."); return;
   }
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      ulong t = PositionGetTicket(i); if(t == 0) continue;
      if(PositionGetDouble(POSITION_VOLUME) > maxLot + 1e-9 || PositionsTotal() > maxPos) trade.PositionClose(t);
   }
}
bool OrderAllowed(double lot) { return armed && !paused && !riskStop && lot > 0 && lot <= maxLot + 1e-9 && PositionsTotal() < maxPos; }

//--- helper posisi & pending ----------------------------------------
int CountPending(ENUM_ORDER_TYPE type)
{
   int count = 0;
   for(int i = OrdersTotal() - 1; i >= 0; i--)
   {
      ulong ticket = OrderGetTicket(i);
      if(OrderSelect(ticket) && OrderGetInteger(ORDER_MAGIC) == InpMagic && OrderGetInteger(ORDER_TYPE) == type) count++;
   }
   return count;
}
int CountPositions()
{
   int count = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      ulong ticket = PositionGetTicket(i);
      if(PositionSelectByTicket(ticket) && PositionGetInteger(POSITION_MAGIC) == InpMagic) count++;
   }
   return count;
}
void DeletePendingOrders()
{
   for(int i = OrdersTotal() - 1; i >= 0; i--)
   {
      ulong ticket = OrderGetTicket(i);
      if(OrderSelect(ticket) && OrderGetInteger(ORDER_MAGIC) == InpMagic) trade.OrderDelete(ticket);
   }
}

//--- logika trap & trailing (dari file 1) ----------------------------
void PlaceTrapOrder(ENUM_ORDER_TYPE type, double price, double lot)
{
   if(TimeCurrent() - lastFailOrderTime < 15) return;
   double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   double safeLot = NormalizeLotSafe(lot);
   if(!OrderAllowed(safeLot)) return;

   double sl = (InpSL_Initial > 0 && price > 0) ? ((type == ORDER_TYPE_BUY_STOP) ? price - InpSL_Initial * point : price + InpSL_Initial * point) : 0.0;
   double normSl = (sl > 0) ? NormalizeDouble(sl, digits) : 0.0;
   bool ok = false;
   if(type == ORDER_TYPE_BUY_STOP) ok = trade.BuyStop(safeLot, NormalizeDouble(price, digits), _Symbol, normSl, 0, 0, 0, "FjrrFX-BOT Trap");
   else ok = trade.SellStop(safeLot, NormalizeDouble(price, digits), _Symbol, normSl, 0, 0, 0, "FjrrFX-BOT Trap");
   if(!ok) lastFailOrderTime = TimeCurrent();
}

void ManagePendingTrap()
{
   long lastType = -1;
   double lastLot = 0, lastSL = 0, lastOpen = 0;

   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      ulong ticket = PositionGetTicket(i);
      if(PositionSelectByTicket(ticket) && PositionGetInteger(POSITION_MAGIC) == InpMagic)
      {
         lastType = PositionGetInteger(POSITION_TYPE);
         lastLot = PositionGetDouble(POSITION_VOLUME);
         lastSL = PositionGetDouble(POSITION_SL);
         lastOpen = PositionGetDouble(POSITION_PRICE_OPEN);
      }
   }

   double maxAllowedLot = MathMin(InpLotAwal * MathPow(InpMultiplier, MathMax(0, InpMaxStep - 1)), maxLot);
   if(lastLot >= maxAllowedLot - 1e-9 || PositionsTotal() >= maxPos) return;

   double nextLot = NormalizeLotSafe(lastLot * InpMultiplier);
   if(nextLot <= 0) return;

   double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
   double trapPrice = lastSL;
   if(trapPrice <= 0 && InpSL_Distance > 0 && lastOpen > 0)
      trapPrice = (lastType == POSITION_TYPE_BUY) ? lastOpen - InpSL_Distance * point : lastOpen + InpSL_Distance * point;
   if(trapPrice <= 0) return;

   if(lastType == POSITION_TYPE_BUY && CountPending(ORDER_TYPE_SELL_STOP) == 0)
      PlaceTrapOrder(ORDER_TYPE_SELL_STOP, trapPrice, nextLot);
   else if(lastType == POSITION_TYPE_SELL && CountPending(ORDER_TYPE_BUY_STOP) == 0)
      PlaceTrapOrder(ORDER_TYPE_BUY_STOP, trapPrice, nextLot);
}

void ApplyStepTrailing()
{
   if(InpStepPoin <= 0) return;

   double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);

   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      ulong ticket = PositionGetTicket(i);
      if(PositionSelectByTicket(ticket) && PositionGetInteger(POSITION_MAGIC) == InpMagic)
      {
         double openPrice = PositionGetDouble(POSITION_PRICE_OPEN);
         double currentSL = PositionGetDouble(POSITION_SL);
         long type = PositionGetInteger(POSITION_TYPE);
         double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
         double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);

         if(type == POSITION_TYPE_BUY)
         {
            int profitPoin = (int)((bid - openPrice) / point);
            if(profitPoin >= InpTriggerTS)
            {
               double newSL = openPrice + (double)(((profitPoin - InpSL_Distance) / InpStepPoin) * InpStepPoin) * point;
               if(newSL > currentSL) trade.PositionModify(ticket, NormalizeDouble(newSL, digits), 0);
            }
         }
         else
         {
            int profitPoin = (int)((openPrice - ask) / point);
            if(profitPoin >= InpTriggerTS)
            {
               double newSL = openPrice - (double)(((profitPoin - InpSL_Distance) / InpStepPoin) * InpStepPoin) * point;
               if(newSL < currentSL || currentSL == 0) trade.PositionModify(ticket, NormalizeDouble(newSL, digits), 0);
            }
         }
      }
   }
}

void CheckLastDealResult()
{
   if(HistorySelect(TimeCurrent() - 86400, TimeCurrent()))
   {
      int totalDeals = HistoryDealsTotal();
      bool found = false;
      for(int i = totalDeals - 1; i >= 0; i--)
      {
         ulong dealTicket = HistoryDealGetTicket(i);
         if(HistoryDealGetInteger(dealTicket, DEAL_MAGIC) == InpMagic)
         {
            long entry = HistoryDealGetInteger(dealTicket, DEAL_ENTRY);
            if(entry != DEAL_ENTRY_OUT && entry != DEAL_ENTRY_OUT_BY) continue;

            double profit = HistoryDealGetDouble(dealTicket, DEAL_PROFIT);
            long dealType = HistoryDealGetInteger(dealTicket, DEAL_TYPE);
            found = true;
            if(profit < 0)
            {
               currentStep++;
               double candLot = InpLotAwal * MathPow(InpMultiplier, currentStep);
               if(currentStep >= InpMaxStep || NormalizeLotSafe(candLot) <= 0)
               {
                  currentLot = InpLotAwal;
                  currentStep = 0;
               }
               else currentLot = candLot;
            }
            else
            {
               lastWinnerType = (dealType == DEAL_TYPE_SELL) ? POSITION_TYPE_BUY : POSITION_TYPE_SELL;
               currentStep = 0;
               currentLot = InpLotAwal;
            }
            break;
         }
      }
      if(!found) { currentLot = InpLotAwal; currentStep = 0; }
   }
}

void StartSmartCycle()
{
   if(TimeCurrent() - lastFailOrderTime < 15) return;

   double safeLot = NormalizeLotSafe(currentLot);
   if(!OrderAllowed(safeLot)) return;

   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double point = SymbolInfoDouble(_Symbol, SYMBOL_POINT);
   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   double o1 = iOpen(_Symbol, _Period, 1);
   double c1 = iClose(_Symbol, _Period, 1);
   bool isGreen = (c1 > o1);

   bool ok = false;
   if(isGreen || (currentStep == 0 && lastWinnerType == POSITION_TYPE_BUY))
   {
      double sl = (InpSL_Initial > 0) ? NormalizeDouble(ask - InpSL_Initial * point, digits) : 0.0;
      ok = trade.Buy(safeLot, _Symbol, ask, sl, 0, "FjrrFX-BOT");
   }
   else
   {
      double sl = (InpSL_Initial > 0) ? NormalizeDouble(bid + InpSL_Initial * point, digits) : 0.0;
      ok = trade.Sell(safeLot, _Symbol, bid, sl, 0, "FjrrFX-BOT");
   }
   if(!ok) lastFailOrderTime = TimeCurrent();
}

void UpdateDashboard()
{
   int realStepDisplay = 0;
   double maxLotRunning = 0;
   int posCount = CountPositions();
   if(posCount > 0)
   {
      for(int i = PositionsTotal() - 1; i >= 0; i--)
      {
         ulong t = PositionGetTicket(i);
         if(PositionSelectByTicket(t) && PositionGetInteger(POSITION_MAGIC) == InpMagic)
         {
            double v = PositionGetDouble(POSITION_VOLUME);
            if(v > maxLotRunning) maxLotRunning = v;
         }
      }
      if(maxLotRunning > 0 && InpLotAwal > 0 && InpMultiplier > 1.0)
         realStepDisplay = (int)MathRound(MathLog(maxLotRunning / InpLotAwal) / MathLog(InpMultiplier)) + 1;
   }

   double safeNext = NormalizeLotSafe(currentLot);
   string modeStr = riskStop ? "RISK_STOPPED" : paused ? "PAUSED" : armed ? "ARMED (ACTIVE)" : "STOPPED";
   string info = "=== FjrrFX-BOT ===\n";
   info += "Mode    : " + modeStr + "\n";
   info += "---------------------------\n";
   info += "SETTING : Max Step = " + (string)InpMaxStep + " | MaxLot App = " + DoubleToString(maxLot, 2) + "\n";
   info += "STATUS  : Step " + (string)realStepDisplay + " / " + (string)InpMaxStep + "\n";
   if(realStepDisplay >= InpMaxStep) info += "[LIMIT REACHED - TRAP STOPPED]\n";
   else if(posCount > 0) info += "[TRAP ACTIVE]\n";
   if(safeNext <= 0) info += "Next Lot: INVALID (< MinLot/MaxLot)\n";
   else info += "Next Lot: " + DoubleToString(safeNext, 3) + "\n";
   Comment(info);
}

void Strategy()
{
   if(CountPositions() == 0)
   {
      DeletePendingOrders();
      CheckLastDealResult();
      StartSmartCycle();
   }
   else
   {
      ManagePendingTrap();
      ApplyStepTrailing();
   }
}

//--- perintah dari aplikasi -----------------------------------------
string Handle(string type, int arg)
{
   if(type == "START")     { if(riskStop) return "RISK_LOCKED_TODAY"; armed = true; paused = false; return ""; }
   if(type == "STOP")      { armed = false; paused = false; DeletePendingOrders(); return ""; }
   if(type == "PAUSE")     { if(!armed) return "NOT_ARMED"; paused = true; pausedUntil = TimeCurrent() + arg * 3600; return ""; }
   if(type == "CLOSE_ALL") { DeletePendingOrders(); int left = CloseAll(); armed = false; paused = false; return left > 0 ? "CLOSE_INCOMPLETE" : ""; }
   return "UNSUPPORTED";
}
void AckCmd(string id, string st, string err)
{
   string out, ec = (err == "") ? "{\"nullValue\":null}" : SV(err);
   string w = "{\"update\":{\"name\":\"" + Nm("commands/" + id) + "\",\"fields\":{\"status\":" + SV(st) + ",\"errorCode\":" + ec + "}},\"updateMask\":{\"fieldPaths\":[\"status\",\"errorCode\"]},\"updateTransforms\":[{\"fieldPath\":\"processedAt\",\"setToServerValue\":\"REQUEST_TIME\"}],\"currentDocument\":{\"exists\":true}}";
   Commit(w, out);
}
void PollCommands()
{
   string q = "{\"structuredQuery\":{\"from\":[{\"collectionId\":\"commands\"}],\"where\":{\"compositeFilter\":{\"op\":\"AND\",\"filters\":[{\"fieldFilter\":{\"field\":{\"fieldPath\":\"accountId\"},\"op\":\"EQUAL\",\"value\":" + SV(devId) + "}},{\"fieldFilter\":{\"field\":{\"fieldPath\":\"status\"},\"op\":\"EQUAL\",\"value\":" + SV("queued") + "}}]}},\"orderBy\":[{\"field\":{\"fieldPath\":\"createdAt\"},\"direction\":\"ASCENDING\"}],\"limit\":10}}";
   string out; int c = Http("POST", DB() + ":runQuery", JH(), q, out);
   if(c == 401) { tokExp = 0; return; }
   if(c != 200) { if(failN++ % 6 == 0) PrintFormat("Gagal membaca perintah (HTTP %d) %s", c, out); return; }
   string mk = "/documents/commands/"; int p = StringFind(out, mk);
   while(p >= 0)
   {
      int s = p + StringLen(mk), e = StringFind(out, "\"", s);
      string id = StringSubstr(out, s, e - s);
      int nx = StringFind(out, mk, e);
      string seg = StringSubstr(out, e, (nx < 0 ? StringLen(out) : nx) - e);
      p = nx;
      if(StringFind(handled, "|" + id + "|") >= 0) { AckCmd(id, "done", ""); continue; }
      string err = Handle(FVal(seg, "type"), (int)StringToInteger(FVal(seg, "h")));
      handled += "|" + id + "|"; if(StringLen(handled) > 800) handled = StringSubstr(handled, 400);
      AckCmd(id, err == "" ? "done" : "failed", err);
   }
}

//--- sinkronisasi status -----------------------------------------------
string PosJson()
{
   string a = ""; int tot = MathMin(PositionsTotal(), 50);
   for(int i = 0; i < tot; i++)
   {
      ulong t = PositionGetTicket(i); if(t == 0) continue;
      if(a != "") a += ",";
      a += "{\"mapValue\":{\"fields\":{\"t\":" + SV(IntegerToString(t)) + ",\"y\":" + SV(PositionGetString(POSITION_SYMBOL)) + ",\"k\":" + SV(PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY ? "BUY" : "SELL") +
           ",\"v\":" + DV(PositionGetDouble(POSITION_VOLUME)) + ",\"o\":" + DV(PositionGetDouble(POSITION_PRICE_OPEN), 5) + ",\"pl\":" + DV(PositionGetDouble(POSITION_PROFIT) + PositionGetDouble(POSITION_SWAP)) + "}}}";
   }
   return "{\"arrayValue\":{" + (a == "" ? "" : "\"values\":[" + a + "]") + "}}";
}
string HistJson()
{
   if(!HistorySelect(TimeCurrent() - 30 * 86400, TimeCurrent() + 60)) return "";
   string a = ""; int c = 0;
   long off = (long)(TimeTradeServer() - TimeGMT());   // waktu deal dikirim sebagai UTC
   for(int i = HistoryDealsTotal() - 1; i >= 0 && c < 100; i--)
   {
      ulong t = HistoryDealGetTicket(i); if(t == 0) continue;
      long e = HistoryDealGetInteger(t, DEAL_ENTRY), ty = HistoryDealGetInteger(t, DEAL_TYPE);
      if((e != DEAL_ENTRY_OUT && e != DEAL_ENTRY_OUT_BY) || (ty != DEAL_TYPE_BUY && ty != DEAL_TYPE_SELL)) continue;
      if(c > 0) a += ",";
      a += "{\"mapValue\":{\"fields\":{\"t\":" + SV(IntegerToString(t)) + ",\"y\":" + SV(HistoryDealGetString(t, DEAL_SYMBOL)) + ",\"k\":" + SV(ty == DEAL_TYPE_SELL ? "BUY" : "SELL") +
           ",\"v\":" + DV(HistoryDealGetDouble(t, DEAL_VOLUME)) + ",\"c\":" + DV(HistoryDealGetDouble(t, DEAL_PRICE), 5) +
           ",\"pl\":" + DV(HistoryDealGetDouble(t, DEAL_PROFIT) + HistoryDealGetDouble(t, DEAL_SWAP) + HistoryDealGetDouble(t, DEAL_COMMISSION)) + ",\"at\":" + IV((long)HistoryDealGetInteger(t, DEAL_TIME) - off) + "}}}";
      c++;
   }
   return "{\"arrayValue\":{" + (a == "" ? "" : "\"values\":[" + a + "]") + "}}";
}
//--- data pasar untuk FjrrFX-BOT AI (hanya BACA indikator; tidak menyentuh logika trading) ---
input string AiSymbol = "XAUUSD";   // simbol untuk analisa AI; samakan dengan nama di broker (mis. XAUUSDm)
int hRsi = INVALID_HANDLE, hMa50 = INVALID_HANDLE, hMa200 = INVALID_HANDLE, hMacd = INVALID_HANDLE;
string MarketJson()
{
   if(AiSymbol == "" || !SymbolSelect(AiSymbol, true)) return "";
   if(hRsi == INVALID_HANDLE)
   {
      hRsi = iRSI(AiSymbol, PERIOD_H1, 14, PRICE_CLOSE);
      hMa50 = iMA(AiSymbol, PERIOD_H1, 50, 0, MODE_SMA, PRICE_CLOSE);
      hMa200 = iMA(AiSymbol, PERIOD_H1, 200, 0, MODE_SMA, PRICE_CLOSE);
      hMacd = iMACD(AiSymbol, PERIOD_H1, 12, 26, 9, PRICE_CLOSE);
   }
   double r[1], a[1], b[1], m[1], g[1];
   if(CopyBuffer(hRsi, 0, 0, 1, r) != 1 || CopyBuffer(hMa50, 0, 0, 1, a) != 1 || CopyBuffer(hMa200, 0, 0, 1, b) != 1 ||
      CopyBuffer(hMacd, 0, 0, 1, m) != 1 || CopyBuffer(hMacd, 1, 0, 1, g) != 1) return "";
   double px = SymbolInfoDouble(AiSymbol, SYMBOL_BID); if(px <= 0) return "";
   return "{\"mapValue\":{\"fields\":{\"symbol\":" + SV(AiSymbol) + ",\"tf\":" + SV("H1") + ",\"price\":" + DV(px, 5) + ",\"rsi\":" + DV(r[0], 2) +
          ",\"ma50\":" + DV(a[0], 5) + ",\"ma200\":" + DV(b[0], 5) + ",\"macd\":" + DV(m[0], 5) + ",\"macdSignal\":" + DV(g[0], 5) + ",\"at\":" + IV((long)TimeGMT()) + "}}}";
}
void Sync()
{
   if(!EnsureToken()) return;
   string out; int c = Http("GET", DB() + "/accounts/" + devId, JH(), "", out);
   if(c == 401) { tokExp = 0; return; }
   if(c != 200) { if(failN++ % 6 == 0) PrintFormat("Akun belum bisa dibaca (HTTP %d). Pairing belum selesai atau aturan Firestore belum di-deploy. %s", c, out); return; }
   failN = 0;
   string ou = FVal(out, "ownerUid"); if(ou != "") ownerUid = ou;
   nick = FVal(out, "nickname"); StringReplace(nick, "\"", "'");
   ParseTokens(out);
   int r = StringFind(out, "\"risk\"");
   if(r >= 0)
   {
      double v = StringToDouble(FVal(out, "maxDailyLossPct", r)); if(v >= 0.1 && v <= 100) maxLossPct = v;
      v = StringToDouble(FVal(out, "maxLot", r)); if(v >= 0.01 && v <= 1000) maxLot = v;
      int m = (int)StringToInteger(FVal(out, "maxPositions", r)); if(m >= 1 && m <= 500) maxPos = m;
   }
   int n = StringFind(out, "\"notif\"");
   if(n >= 0) { nOpen = FVal(out, "open", n) != "false"; nClose = FVal(out, "close", n) != "false"; nDaily = FVal(out, "daily", n) != "false"; nRisk = FVal(out, "risk", n) != "false"; nSys = FVal(out, "system", n) != "false"; }

   double eq = AccountInfoDouble(ACCOUNT_EQUITY); peak = MathMax(peak, eq); GlobalVariableSet("fjrrfx_peak", peak);
   string st = riskStop ? "risk_stopped" : paused ? "paused" : armed ? "armed" : "stopped";
   string f = "\"state\":" + SV(st) + ",\"balance\":" + DV(AccountInfoDouble(ACCOUNT_BALANCE)) + ",\"equity\":" + DV(eq) + ",\"floating\":" + DV(AccountInfoDouble(ACCOUNT_PROFIT)) +
              ",\"dayStartEquity\":" + DV(dayStart) + ",\"peakEquity\":" + DV(peak) + ",\"positions\":" + PosJson() +
              ",\"login\":" + IV(AccountInfoInteger(ACCOUNT_LOGIN)) + ",\"server\":" + SV(AccountInfoString(ACCOUNT_SERVER));
   string mask = "\"state\",\"balance\",\"equity\",\"floating\",\"dayStartEquity\",\"peakEquity\",\"positions\",\"login\",\"server\"";
   if(syncN++ % 3 == 0) { string h = HistJson(); if(h != "") { f += ",\"history\":" + h; mask += ",\"history\""; } }
   { string mk = MarketJson(); if(mk != "") { f += ",\"market\":" + mk; mask += ",\"market\""; } }
   string w = "{\"update\":{\"name\":\"" + Nm("accounts/" + devId) + "\",\"fields\":{" + f + "}},\"updateMask\":{\"fieldPaths\":[" + mask + "]},\"updateTransforms\":[{\"fieldPath\":\"lastHeartbeatAt\",\"setToServerValue\":\"REQUEST_TIME\"}],\"currentDocument\":{\"exists\":true}}";
   c = Commit(w, out);
   if(c == 401) { tokExp = 0; return; }
   if(c != 200) { if(failN++ % 6 == 0) PrintFormat("Sinkron gagal (HTTP %d) %s", c, out); return; }
   PollCommands();
   FlushEvents();
}

//--- pairing ---------------------------------------------------------
bool Pair()
{
   if(ApiKey == "" || PairCode == "") return false;
   string out;
   if(devId == "" && !SignUp()) return false;
   if(!EnsureToken()) { idTok = ""; }
   string claim = "{\"update\":{\"name\":\"" + Nm("pairings/" + PairCode) + "\",\"fields\":{\"deviceUid\":" + SV(devId) + ",\"used\":{\"booleanValue\":true},\"login\":" + IV(AccountInfoInteger(ACCOUNT_LOGIN)) + ",\"server\":" + SV(AccountInfoString(ACCOUNT_SERVER)) +
                  "}},\"updateMask\":{\"fieldPaths\":[\"deviceUid\",\"used\",\"login\",\"server\"]},\"updateTransforms\":[{\"fieldPath\":\"claimedAt\",\"setToServerValue\":\"REQUEST_TIME\"}],\"currentDocument\":{\"exists\":true}}";
   int c = Commit(claim, out);
   if(c != 200) { Print("Kode pairing ditolak/kedaluwarsa/sudah dipakai (HTTP ", c, "). Buat kode baru di aplikasi. ", out); return false; }
   c = Http("GET", DB() + "/pairings/" + PairCode, JH(), "", out);
   if(c != 200) return false;
   ownerUid = FVal(out, "ownerUid"); if(ownerUid == "") return false;
   string ownerEmail = FVal(out, "ownerEmail");
   string notif = "{\"mapValue\":{\"fields\":{\"open\":{\"booleanValue\":true},\"close\":{\"booleanValue\":true},\"daily\":{\"booleanValue\":true},\"risk\":{\"booleanValue\":true},\"system\":{\"booleanValue\":true}}}}";
   string risk = "{\"mapValue\":{\"fields\":{\"maxDailyLossPct\":" + DV(5) + ",\"maxLot\":" + DV(1.0) + ",\"maxPositions\":" + IV(10) + "}}}";
   string f = "\"ownerUid\":" + SV(ownerUid) + (ownerEmail != "" ? ",\"ownerEmail\":" + SV(ownerEmail) : "") + ",\"pairingCode\":" + SV(PairCode) + ",\"state\":" + SV("stopped") + ",\"risk\":" + risk + ",\"notif\":" + notif +
              ",\"balance\":" + DV(0) + ",\"equity\":" + DV(0) + ",\"floating\":" + DV(0) + ",\"dayStartEquity\":" + DV(0) + ",\"peakEquity\":" + DV(0) + ",\"positions\":{\"arrayValue\":{}}" +
              ",\"login\":" + IV(AccountInfoInteger(ACCOUNT_LOGIN)) + ",\"server\":" + SV(AccountInfoString(ACCOUNT_SERVER));
   string create = "{\"update\":{\"name\":\"" + Nm("accounts/" + devId) + "\",\"fields\":{" + f + "}},\"updateTransforms\":[{\"fieldPath\":\"pairedAt\",\"setToServerValue\":\"REQUEST_TIME\"},{\"fieldPath\":\"lastHeartbeatAt\",\"setToServerValue\":\"REQUEST_TIME\"}],\"currentDocument\":{\"exists\":false}}";
   c = Commit(create, out);
   if(c != 200) { Print("Gagal membuat akun (HTTP ", c, "). Pastikan aturan Firestore terbaru sudah di-deploy. ", out); return false; }
   SaveCfg();
   Push("pair" + IntegerToString((long)TimeLocal()), "system", "FjrrFX-BOT terhubung", "Akun " + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + " · " + AccountInfoString(ACCOUNT_SERVER));
   Print("Terhubung ke aplikasi FjrrFX-BOT. Kosongkan input PairCode."); return true;
}

//--- event MT5 ---------------------------------------------------------
void OnTradeTransaction(const MqlTradeTransaction &t, const MqlTradeRequest &rq, const MqlTradeResult &rs)
{
   if(t.type != TRADE_TRANSACTION_DEAL_ADD || ArraySize(evq) >= 30) return;
   ulong d = t.deal; if(!HistoryDealSelect(d)) return;
   long e = HistoryDealGetInteger(d, DEAL_ENTRY), ty = HistoryDealGetInteger(d, DEAL_TYPE);
   if(ty != DEAL_TYPE_BUY && ty != DEAL_TYPE_SELL) return;
   string sym = HistoryDealGetString(d, DEAL_SYMBOL), id = IntegerToString(d);
   double v = HistoryDealGetDouble(d, DEAL_VOLUME), px = HistoryDealGetDouble(d, DEAL_PRICE);
   if(e == DEAL_ENTRY_IN)
      Push(id, "open", "Posisi dibuka", sym + " " + (ty == DEAL_TYPE_BUY ? "BUY" : "SELL") + " " + DoubleToString(v, 2) + " @ " + DoubleToString(px, 5));
   else if(e == DEAL_ENTRY_OUT || e == DEAL_ENTRY_OUT_BY)
   {
      double pl = HistoryDealGetDouble(d, DEAL_PROFIT) + HistoryDealGetDouble(d, DEAL_SWAP) + HistoryDealGetDouble(d, DEAL_COMMISSION);
      Push(id, "close", "Posisi ditutup · " + (pl >= 0 ? "Profit " : "Loss ") + Sg(pl), sym + " " + (ty == DEAL_TYPE_SELL ? "BUY" : "SELL") + " " + DoubleToString(v, 2) + " @ " + DoubleToString(px, 5));
   }
}

int OnInit()
{
   if(!TerminalInfoInteger(TERMINAL_TRADE_ALLOWED)) Print("PERINGATAN: AutoTrading mati.");

   trade.SetExpertMagicNumber(InpMagic);
   trade.SetDeviationInPoints(InpSlippage);
   if(InpUseIOC) trade.SetTypeFilling(ORDER_FILLING_IOC);

   currentLot = InpLotAwal;
   currentStep = 0;

   LoadCfg();
   if(GlobalVariableCheck("fjrrfx_peak")) peak = GlobalVariableGet("fjrrfx_peak");
   if(GlobalVariableCheck("fjrrfx_day") && (int)GlobalVariableGet("fjrrfx_day") == TodayKey())
   { dayKey = TodayKey(); dayStart = GlobalVariableGet("fjrrfx_ds"); riskStop = GlobalVariableGet("fjrrfx_rs") > 0; }
   DayRoll();
   if(PairCode != "" && PairCode != lastCode && devId != "")
   { Print("PairCode baru terdeteksi: EA disambungkan ulang dengan kode ini."); devId = ""; refreshTok = ""; idTok = ""; }
   if(devId == "") Pair();
   else if(PairCode != "") Print("EA sudah terhubung ke aplikasi (akun ", AccountInfoInteger(ACCOUNT_LOGIN), "). PairCode sama dengan sebelumnya, diabaikan. Kosongkan PairCode.");
   UpdateDashboard();
   EventSetTimer(SyncSeconds);
   return INIT_SUCCEEDED;
}
void OnDeinit(const int r)
{
   EventKillTimer();
   Comment("");
}
void OnTick()
{
   UpdateDashboard();
   Guard();
   if(armed && !paused && !riskStop) Strategy();
}
void OnTimer()
{
   if(paused && TimeCurrent() >= pausedUntil) paused = false;
   Guard();
   if(devId == "" || refreshTok == "") { if(PairCode != "") Pair(); return; }
   Sync();
}