//+------------------------------------------------------------------+
//| FjrrFX_Bridge.mq5 — remote + pengaman risiko untuk akun MT5 Anda  |
//| TIDAK membuka posisi sendiri. Tambahkan strategi di Strategy().   |
//| Aktifkan: Tools > Options > Expert Advisors > Allow WebRequest    |
//| lalu tambahkan BaseUrl. Uji dulu di akun DEMO.                    |
//+------------------------------------------------------------------+
#property strict
#include <Trade/Trade.mqh>
input string BaseUrl     = "https://REGION-PROJECT.cloudfunctions.net"; // URL functions
input string PairCode    = "";   // kode 8 karakter dari aplikasi (sekali pakai)
input int    SyncSeconds = 10;  // hemat kuota gratis Firestore

CTrade trade;
string devId = "", token = "", acks = "", evs = "";
bool   armed = false, paused = false, riskStop = false;
datetime pausedUntil = 0;
double maxLossPct = 2, maxLot = 0.1, dayStart = 0;
int    maxPos = 3, dayKey = -1, syncN = 0;

int TodayKey() { MqlDateTime t; TimeToStruct(TimeCurrent(), t); return t.year * 1000 + t.day_of_year; }

bool Post(string path, string body, string auth, string &out)
{
   char data[], res[]; string rh;
   int n = StringToCharArray(body, data, 0, WHOLE_ARRAY, CP_UTF8); ArrayResize(data, n - 1);
   string h = "Content-Type: application/json\r\n";
   if(auth != "") h += "Authorization: Bearer " + auth + "\r\n";
   int code = WebRequest("POST", BaseUrl + path, h, 5000, data, res, rh);
   if(code != 200) { PrintFormat("HTTP %d err %d (cek whitelist WebRequest)", code, GetLastError()); return false; }
   out = CharArrayToString(res, 0, WHOLE_ARRAY, CP_UTF8); return true;
}

void LoadCfg()
{
   int f = FileOpen("fjrrfx.cfg", FILE_READ | FILE_TXT | FILE_ANSI);
   if(f == INVALID_HANDLE) return;
   string s = FileReadString(f), p[]; FileClose(f);
   if(StringSplit(s, '|', p) == 2) { devId = p[0]; token = p[1]; }
}

void Pair()
{
   string out, body = StringFormat("{\"code\":\"%s\",\"login\":%I64d,\"server\":\"%s\"}", PairCode, AccountInfoInteger(ACCOUNT_LOGIN), AccountInfoString(ACCOUNT_SERVER));
   if(!Post("/eaPair", body, "", out)) { Print("Pairing gagal. Kode salah/kedaluwarsa?"); return; }
   string p[]; if(StringSplit(out, '|', p) != 3 || p[0] != "OK") { Print("Pairing ditolak: ", out); return; }
   int f = FileOpen("fjrrfx.cfg", FILE_WRITE | FILE_TXT | FILE_ANSI);
   if(f != INVALID_HANDLE) { FileWriteString(f, p[1] + "|" + p[2]); FileClose(f); }
   devId = p[1]; token = p[2]; Print("Terhubung ke aplikasi. Kosongkan input PairCode.");
}

void DailySummary()
{
   datetime end = StringToTime(TimeToString(TimeCurrent(), TIME_DATE)), from = end - 86400;
   if(!HistorySelect(from, end)) return;
   double pl = 0; int n = 0;
   for(int i = 0; i < HistoryDealsTotal(); i++)
   {
      ulong t = HistoryDealGetTicket(i); if(t == 0) continue;
      long e = HistoryDealGetInteger(t, DEAL_ENTRY);
      if(e != DEAL_ENTRY_OUT && e != DEAL_ENTRY_OUT_BY) continue;
      pl += HistoryDealGetDouble(t, DEAL_PROFIT) + HistoryDealGetDouble(t, DEAL_SWAP) + HistoryDealGetDouble(t, DEAL_COMMISSION); n++;
   }
   if(evs != "") evs += ",";
   evs += StringFormat("{\"id\":\"daily%d\",\"k\":\"daily\",\"pl\":%.2f,\"n\":%d}", dayKey, pl, n);
}

void OnTradeTransaction(const MqlTradeTransaction &t, const MqlTradeRequest &rq, const MqlTradeResult &rs)
{
   if(t.type != TRADE_TRANSACTION_DEAL_ADD || StringLen(evs) > 6000) return;
   ulong d = t.deal; if(!HistoryDealSelect(d)) return;
   long e = HistoryDealGetInteger(d, DEAL_ENTRY), ty = HistoryDealGetInteger(d, DEAL_TYPE);
   if(ty != DEAL_TYPE_BUY && ty != DEAL_TYPE_SELL) return;
   string sym = HistoryDealGetString(d, DEAL_SYMBOL);
   double v = HistoryDealGetDouble(d, DEAL_VOLUME), px = HistoryDealGetDouble(d, DEAL_PRICE);
   if(e == DEAL_ENTRY_IN)
   {
      if(evs != "") evs += ",";
      evs += StringFormat("{\"id\":\"%I64u\",\"k\":\"open\",\"y\":\"%s\",\"d\":\"%s\",\"v\":%.2f,\"p\":%.5f,\"pl\":0}", d, sym, ty == DEAL_TYPE_BUY ? "BUY" : "SELL", v, px);
   }
   else if(e == DEAL_ENTRY_OUT || e == DEAL_ENTRY_OUT_BY)
   {
      double pl = HistoryDealGetDouble(d, DEAL_PROFIT) + HistoryDealGetDouble(d, DEAL_SWAP) + HistoryDealGetDouble(d, DEAL_COMMISSION);
      if(evs != "") evs += ",";
      evs += StringFormat("{\"id\":\"%I64u\",\"k\":\"close\",\"y\":\"%s\",\"d\":\"%s\",\"v\":%.2f,\"p\":%.5f,\"pl\":%.2f}", d, sym, ty == DEAL_TYPE_SELL ? "BUY" : "SELL", v, px, pl);
   }
}

void DayRoll()
{
   int k = TodayKey();
   if(k == dayKey) return;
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
   DayRoll();
   if(!armed) return;
   double eq = AccountInfoDouble(ACCOUNT_EQUITY);
   if(dayStart > 0 && dayStart - eq >= dayStart * maxLossPct / 100.0)
   {
      CloseAll(); armed = false; paused = false; riskStop = true; GlobalVariableSet("fjrrfx_rs", 1);
      Print("BATAS RUGI HARIAN TERCAPAI: semua posisi ditutup, EA dinonaktifkan sampai besok."); return;
   }
   for(int i = PositionsTotal() - 1; i >= 0; i--)
   {
      ulong t = PositionGetTicket(i); if(t == 0) continue;
      if(PositionGetDouble(POSITION_VOLUME) > maxLot + 1e-9 || PositionsTotal() > maxPos) trade.PositionClose(t);
   }
}

bool OrderAllowed(double lot) { return armed && !paused && !riskStop && lot <= maxLot && PositionsTotal() < maxPos; }
void Strategy() { /* TODO: aturan entry/exit Anda. Setiap order wajib dicek OrderAllowed(lot) dulu. */ }

void Ack(string id, string st, string err)
{
   if(acks != "") acks += ",";
   acks += StringFormat("{\"id\":\"%s\",\"s\":\"%s\",\"e\":\"%s\"}", id, st, err);
}

void Handle(string id, string type, int arg)
{
   string err = "";
   if(type == "START") { if(riskStop) err = "RISK_LOCKED_TODAY"; else { armed = true; paused = false; } }
   else if(type == "STOP") { armed = false; paused = false; }
   else if(type == "PAUSE") { if(armed) { paused = true; pausedUntil = TimeCurrent() + arg * 3600; } else err = "NOT_ARMED"; }
   else if(type == "CLOSE_ALL") { int left = CloseAll(); armed = false; paused = false; if(left > 0) err = "CLOSE_INCOMPLETE"; }
   else err = "UNSUPPORTED";
   Ack(id, err == "" ? "done" : "failed", err);
}

string History()
{
   if(!HistorySelect(TimeCurrent() - 7 * 86400, TimeCurrent() + 60)) return "";
   string h = ""; int c = 0;
   for(int i = HistoryDealsTotal() - 1; i >= 0 && c < 30; i--)
   {
      ulong t = HistoryDealGetTicket(i); if(t == 0) continue;
      long e = HistoryDealGetInteger(t, DEAL_ENTRY), ty = HistoryDealGetInteger(t, DEAL_TYPE);
      if((e != DEAL_ENTRY_OUT && e != DEAL_ENTRY_OUT_BY) || (ty != DEAL_TYPE_BUY && ty != DEAL_TYPE_SELL)) continue;
      if(c > 0) h += ",";
      h += StringFormat("{\"t\":%I64u,\"y\":\"%s\",\"k\":\"%s\",\"v\":%.2f,\"c\":%.5f,\"pl\":%.2f,\"at\":%I64d}", t, HistoryDealGetString(t, DEAL_SYMBOL),
           ty == DEAL_TYPE_SELL ? "BUY" : "SELL", HistoryDealGetDouble(t, DEAL_VOLUME), HistoryDealGetDouble(t, DEAL_PRICE),
           HistoryDealGetDouble(t, DEAL_PROFIT) + HistoryDealGetDouble(t, DEAL_SWAP) + HistoryDealGetDouble(t, DEAL_COMMISSION), (long)HistoryDealGetInteger(t, DEAL_TIME));
      c++;
   }
   return h;
}

void Sync()
{
   string p = ""; int tot = MathMin(PositionsTotal(), 50);
   for(int i = 0; i < tot; i++)
   {
      ulong t = PositionGetTicket(i); if(t == 0) continue;
      if(p != "") p += ",";
      p += StringFormat("{\"t\":%I64u,\"y\":\"%s\",\"k\":\"%s\",\"v\":%.2f,\"o\":%.5f,\"pl\":%.2f}", t, PositionGetString(POSITION_SYMBOL),
           PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY ? "BUY" : "SELL", PositionGetDouble(POSITION_VOLUME), PositionGetDouble(POSITION_PRICE_OPEN),
           PositionGetDouble(POSITION_PROFIT) + PositionGetDouble(POSITION_SWAP));
   }
   string st = riskStop ? "risk_stopped" : paused ? "paused" : armed ? "armed" : "stopped";
   string body = StringFormat("{\"d\":\"%s\",\"st\":\"%s\",\"ds\":%.2f,\"a\":{\"b\":%.2f,\"e\":%.2f,\"f\":%.2f},\"p\":[%s],\"ack\":[%s],\"ev\":[%s]%s}", devId, st, dayStart,
                 AccountInfoDouble(ACCOUNT_BALANCE), AccountInfoDouble(ACCOUNT_EQUITY), AccountInfoDouble(ACCOUNT_PROFIT), p, acks, evs, (syncN++ % 3 == 0) ? ",\"h\":[" + History() + "]" : "");
   string out; if(!Post("/eaSync", body, token, out)) return;
   acks = ""; evs = "";
   string lines[]; int n = StringSplit(out, '\n', lines);
   for(int i = 0; i < n; i++)
   {
      string f[]; StringTrimLeft(lines[i]); StringTrimRight(lines[i]);
      int m = StringSplit(lines[i], '|', f);
      if(m == 3 && f[0] == "CFG")
      {
         double v = StringToDouble(f[2]);
         if(f[1] == "maxDailyLossPct" && v >= 0.5 && v <= 5) maxLossPct = v;
         if(f[1] == "maxLot" && v >= 0.01 && v <= 5) maxLot = v;
         if(f[1] == "maxPositions" && v >= 1 && v <= 10) maxPos = (int)v;
      }
      if(m == 4 && f[0] == "CMD") Handle(f[1], f[2], (int)StringToInteger(f[3]));
   }
}

int OnInit()
{
   if(!TerminalInfoInteger(TERMINAL_TRADE_ALLOWED)) Print("PERINGATAN: AutoTrading mati.");
   LoadCfg();
   if(devId == "" && PairCode != "") Pair();
   if(GlobalVariableCheck("fjrrfx_day") && (int)GlobalVariableGet("fjrrfx_day") == TodayKey())
   { dayKey = TodayKey(); dayStart = GlobalVariableGet("fjrrfx_ds"); riskStop = GlobalVariableGet("fjrrfx_rs") > 0; }
   DayRoll();
   EventSetTimer(SyncSeconds);   // armed selalu false saat start: aman secara default
   return INIT_SUCCEEDED;
}
void OnDeinit(const int r) { EventKillTimer(); }
void OnTick() { Guard(); if(armed && !paused && !riskStop) Strategy(); }
void OnTimer()
{
   if(paused && TimeCurrent() >= pausedUntil) paused = false;
   Guard();
   if(devId != "") Sync();
}
