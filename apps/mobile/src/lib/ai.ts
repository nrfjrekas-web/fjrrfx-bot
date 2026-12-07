import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "./firebase";
import { fetchMarket, type Mkt } from "./market";
import type { Acc } from "./accounts";

// FjrrFX-BOT + AI — Google Gemini (Flash), dipanggil langsung dari aplikasi (gratis).
// Kunci API disimpan di cloud: Firestore users/{uid}.geminiKey (hanya bisa dibaca akun itu sendiri dan
// hanya bisa diisi lewat Firebase Console). Tidak ada di kode, GitHub, APK, maupun penyimpanan HP.
// gemini-2.5-flash sudah deprecated (Des 2026). Urutan coba: model di Firestore users/{uid}.geminiModel (opsional), lalu daftar ini.
const MODELS = ["gemini-3.5-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"], STALE_MS = 15 * 60000;
let userModel = "", sharedModel = "", okModel = "";
export type Arah = "BUY" | "SELL" | "WAIT";
export type AiAnalysis = { arah: Arah; kepercayaan: number; analisa: string; entry: number; target: number; stop_loss: number; risiko: "Rendah" | "Sedang" | "Tinggi"; updatedAt: number };
export type AiMsg = { id: string; role: "user" | "model"; text: string; createdAt: number };

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
// Kunci pribadi (users/{uid}.geminiKey) diutamakan; bila tidak ada, pakai kunci bersama (appConfig/ai.geminiKey).
export function useGeminiKey() {
  const [mine, setMine] = useState<string | null | undefined>(), [shared, setShared] = useState<string | null | undefined>();
  useEffect(() => {
    const uid = auth.currentUser?.uid; if (!uid) { setMine(null); setShared(null); return; }
    const u1 = onSnapshot(doc(db, "users", uid), (d) => { userModel = str(d.data()?.geminiModel) ?? ""; setMine(str(d.data()?.geminiKey)); }, () => setMine(null));
    const u2 = onSnapshot(doc(db, "appConfig", "ai"), (d) => { sharedModel = str(d.data()?.geminiModel) ?? ""; setShared(str(d.data()?.geminiKey)); }, () => setShared(null));
    return () => { u1(); u2(); };
  }, []);
  return mine === undefined || shared === undefined ? undefined : mine ?? shared;
}

const SYS_ANALISA = "Kamu adalah analis trading XAUUSD profesional untuk aplikasi FjrrFX-BOT. Analisa data ini dalam Bahasa Indonesia yang santai dan mudah dipahami pemula. Berikan: 1. Arah: BUY / SELL / WAIT, 2. Kepercayaan 0-100%, 3. Analisa 2 kalimat, 4. Entry, Target, Stop Loss, 5. Level Risiko: Rendah/Sedang/Tinggi. Jangan menjamin profit. Balas hanya JSON dengan kunci: arah, kepercayaan, analisa, entry, target, stop_loss, risiko.";
const SYS_CHAT = "Kamu adalah Fjrr AI, asisten trading di aplikasi FjrrFX-BOT. Jawab dalam Bahasa Indonesia yang santai, ringkas, dan mudah dipahami pemula. Pakai data akun dan data pasar XAUUSD pada konteks. Jika pengguna menyebut angka modal sendiri, pakai angka itu, bukan equity akun. Untuk pertanyaan ukuran lot, tunjukkan hitungan singkat (risiko per trade sekitar 1-2% dari modal, jarak stop loss, nilai per poin) dan sebut asumsinya. Jangan menjamin profit dan jangan mengarang data yang tidak ada di konteks. Jika di luar topik trading, tolak dengan singkat.";
const SCHEMA = { type: "OBJECT", properties: { arah: { type: "STRING", enum: ["BUY", "SELL", "WAIT"] }, kepercayaan: { type: "INTEGER" }, analisa: { type: "STRING" }, entry: { type: "NUMBER" }, target: { type: "NUMBER" }, stop_loss: { type: "NUMBER" }, risiko: { type: "STRING", enum: ["Rendah", "Sedang", "Tinggi"] } }, required: ["arah", "kepercayaan", "analisa", "entry", "target", "stop_loss", "risiko"] };

const r2 = (n: number) => Math.round(n * 100) / 100;
// Data pasar: pakai kiriman EA bila baru (opsional), kalau tidak ambil dari feed publik. Tidak perlu mengubah EA.
const getMarket = async (a: Acc): Promise<Mkt> => (a.market && Date.now() / 1000 - (a.market.at ?? 0) < 600 ? { ...a.market, src: "ea" } : fetchMarket());

function context(a: Acc, m: Mkt | null) {
  const f = !!m, pos = a.positions ?? [], lots = (k: string) => r2(pos.filter((p) => p.k === k).reduce((n, p) => n + (p.v || 0), 0));
  return {
    pair: m?.symbol ?? "XAUUSD", timeframe: m?.tf ?? "H1", harga_sekarang: f ? m!.price : null, sumber_harga: m ? (m.src === "ea" ? "broker (EA)" : m.src === "tv" ? "TradingView" : "Yahoo Finance") : null, data_terakhir_utc: m ? new Date(m.at * 1000).toISOString() : null, pasar_kemungkinan_tutup: m ? m.closed ?? Date.now() / 1000 - m.at > 3 * 3600 : null,
    indikator: f ? { RSI_14: m!.rsi, MA_50: m!.ma50, MA_200: m!.ma200, MACD: m!.macd, MACD_signal: m!.macdSignal } : "data pasar tidak tersedia",
    posisi_terbuka: { BUY_lot: lots("BUY"), SELL_lot: lots("SELL"), jumlah: pos.length },
    equity: a.equity, saldo: a.balance, floating: a.floating,
    drawdown_persen: a.peakEquity ? r2(((a.peakEquity - a.equity) / a.peakEquity) * 100) : 0, rugi_hari_ini: r2(Math.max(0, a.dayStartEquity - a.equity)), batas_risiko_akun: a.risk,
    lima_trade_terakhir: [...(a.history ?? [])].sort((x, y) => y.at - x.at).slice(0, 5).map((h) => ({ simbol: h.y, arah: h.k, lot: h.v, harga_tutup: h.c, profit: h.pl })),
  };
}

async function gemini(key: string, body: object): Promise<string> {
  const list = [...new Set([userModel, sharedModel, okModel, ...MODELS].filter(Boolean))];
  let last = "AI sedang sibuk. Coba lagi sebentar.";
  for (const m of list) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body) }).catch(() => null);
    if (!r) throw new Error("Tidak ada koneksi internet.");
    const j: any = await r.json().catch(() => ({})), msg = String(j?.error?.message ?? "").slice(0, 140);
    if (r.ok) {
      const t = (j.candidates?.[0]?.content?.parts ?? []).filter((p: any) => !p.thought).map((p: any) => p.text ?? "").join("").trim();
      if (!t) { last = "AI belum memberi jawaban. Coba lagi."; continue; }
      okModel = m; return t;
    }
    if (r.status === 429) throw new Error("Kuota gratis Gemini sedang habis. Coba lagi beberapa menit lagi.");
    if (r.status === 401 || r.status === 403 || (r.status === 400 && /api key/i.test(msg))) throw new Error("Kunci AI tidak valid. Hubungi admin.");
    last = `AI gagal (kode ${r.status}${msg ? `: ${msg}` : ""})`;
    if (r.status === 404 || r.status >= 500) continue; // model tidak tersedia / server sibuk: coba model berikutnya
    break;
  }
  throw new Error(last);
}

// Analisa XAUUSD untuk kartu Dashboard. Disimpan di HP; diperbarui otomatis bila lebih dari 15 menit.
export function useAiAnalysis(acc?: Acc | null) {
  const key = useGeminiKey(), id = acc?.id, accRef = useRef(acc), busyRef = useRef(false), auto = useRef("");
  accRef.current = acc;
  const [data, setData] = useState<AiAnalysis | null | undefined>(), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => { setData(undefined); setErr(""); if (id) AsyncStorage.getItem(`fjrrfx.ai.${id}`).then((v) => setData(v ? JSON.parse(v) : null)).catch(() => setData(null)); }, [id]);
  const refresh = useCallback(async () => {
    const a = accRef.current; if (!a || !key || busyRef.current) return;
    busyRef.current = true; setBusy(true); setErr("");
    try {
      const m = await getMarket(a);
      const t = await gemini(key, { systemInstruction: { parts: [{ text: SYS_ANALISA }] }, contents: [{ role: "user", parts: [{ text: JSON.stringify(context(a, m)) }] }], generationConfig: { responseMimeType: "application/json", responseSchema: SCHEMA, maxOutputTokens: 4096 } });
      let j: any; try { j = JSON.parse(t); } catch { throw new Error("Jawaban AI tidak terbaca. Coba lagi."); }
      const out: AiAnalysis = { arah: ["BUY", "SELL", "WAIT"].includes(j.arah) ? j.arah : "WAIT", kepercayaan: Math.max(0, Math.min(100, Math.round(Number(j.kepercayaan) || 0))), analisa: String(j.analisa ?? "").slice(0, 700), entry: r2(Number(j.entry) || 0), target: r2(Number(j.target) || 0), stop_loss: r2(Number(j.stop_loss) || 0), risiko: ["Rendah", "Sedang", "Tinggi"].includes(j.risiko) ? j.risiko : "Sedang", updatedAt: Date.now() };
      setData(out); AsyncStorage.setItem(`fjrrfx.ai.${a.id}`, JSON.stringify(out)).catch(() => {});
    } catch (e: any) { setErr(e?.message ?? "AI gagal."); }
    busyRef.current = false; setBusy(false);
  }, [key]);
  useEffect(() => {
    if (!id || !key || data === undefined || auto.current === id) return;
    auto.current = id;
    if (data === null || Date.now() - data.updatedAt > STALE_MS) refresh();
  }, [id, key, data, refresh]);
  return { key, data, busy, err, refresh };
}

// Chat Fjrr AI. Riwayat tersimpan di HP (100 pesan terakhir).
export function useAiChat(acc?: Acc | null) {
  const key = useGeminiKey(), accRef = useRef(acc), msgsRef = useRef<AiMsg[]>([]), busyRef = useRef(false);
  accRef.current = acc;
  const [msgs, setMsgs] = useState<AiMsg[]>([]), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const put = (m: AiMsg[]) => { msgsRef.current = m; setMsgs(m); AsyncStorage.setItem("fjrrfx.chat", JSON.stringify(m.slice(-100))).catch(() => {}); };
  useEffect(() => { AsyncStorage.getItem("fjrrfx.chat").then((v) => { if (v) { msgsRef.current = JSON.parse(v); setMsgs(msgsRef.current); } }).catch(() => {}); }, []);
  const send = useCallback(async (text: string) => {
    const a = accRef.current, q = text.trim().slice(0, 600); if (!a || !key || !q || busyRef.current) return;
    busyRef.current = true; setBusy(true); setErr("");
    const hist = msgsRef.current.slice(-10).map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
    put([...msgsRef.current, { id: `${Date.now()}u`, role: "user", text: q, createdAt: Date.now() }]);
    try {
      const mk = await getMarket(a).catch(() => null);
      const reply = await gemini(key, { systemInstruction: { parts: [{ text: `${SYS_CHAT}\n\nKONTEKS AKUN & PASAR (JSON):\n${JSON.stringify(context(a, mk))}` }] }, contents: [...hist, { role: "user", parts: [{ text: q }] }], generationConfig: { maxOutputTokens: 2048 } });
      put([...msgsRef.current, { id: `${Date.now()}m`, role: "model", text: reply.slice(0, 4000), createdAt: Date.now() }]);
    } catch (e: any) { setErr(e?.message ?? "AI gagal."); }
    busyRef.current = false; setBusy(false);
  }, [key]);
  return { key, msgs, busy, err, send };
}
