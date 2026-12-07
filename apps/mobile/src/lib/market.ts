// Data pasar XAUUSD H1 tanpa EA: harga, RSI 14, MA 50, MA 200, MACD (12,26,9).
// Sumber utama: TradingView (nilai indikator langsung dari TradingView, sama dengan di chart-nya, via endpoint scanner tidak resmi).
// Cadangan: Yahoo Finance (candle H1 dihitung di aplikasi). Keduanya tidak resmi, jadi bisa berubah/dibatasi sewaktu-waktu.
export type Mkt = { symbol: string; tf: string; price: number; rsi: number; ma50: number; ma200: number; macd: number; macdSignal: number; at: number; src: "ea" | "tv" | "web"; closed?: boolean };

const HDR = { "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36", Accept: "application/json" };
// Emas tutup sekitar Jumat 22:00 UTC sampai Minggu 22:00 UTC.
const weekendClosed = () => { const d = new Date(), w = d.getUTCDay(), h = d.getUTCHours(); return w === 6 || (w === 5 && h >= 22) || (w === 0 && h < 22); };
let cache: { t: number; m: Mkt } | null = null;
const rd = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

const sma = (v: number[], n: number) => v.slice(-n).reduce((a, b) => a + b, 0) / n;
function ema(v: number[], n: number) { const k = 2 / (n + 1), o: number[] = []; for (let i = 0; i < v.length; i++) o.push(i === 0 ? v[0] : v[i] * k + o[i - 1] * (1 - k)); return o; }
function rsi(v: number[], n = 14) {
  let g = 0, l = 0;
  for (let i = 1; i <= n; i++) { const d = v[i] - v[i - 1]; if (d >= 0) g += d; else l -= d; }
  g /= n; l /= n;
  for (let i = n + 1; i < v.length; i++) { const d = v[i] - v[i - 1]; g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; }
  return l === 0 ? 100 : 100 - 100 / (1 + g / l);
}

async function tv(screener: string, ticker: string, label: string): Promise<Mkt> {
  const r = await fetch(`https://scanner.tradingview.com/${screener}/scan`, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": HDR["User-Agent"] },
    body: JSON.stringify({ symbols: { tickers: [ticker], query: { types: [] } }, columns: ["close|60", "RSI|60", "SMA50|60", "SMA200|60", "MACD.macd|60", "MACD.signal|60"] }) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = (await r.json())?.data?.[0]?.d;
  if (!Array.isArray(d) || d.length < 6 || d.slice(0, 6).some((x: unknown) => typeof x !== "number")) throw new Error("kosong");
  return { symbol: label, tf: "H1", price: rd(d[0], 2), rsi: rd(d[1], 2), ma50: rd(d[2], 2), ma200: rd(d[3], 2), macd: rd(d[4], 3), macdSignal: rd(d[5], 3), at: Math.floor(Date.now() / 1000), src: "tv", closed: weekendClosed() };
}

async function chart(sym: string, label: string): Promise<Mkt> {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=60m&range=3mo`, { headers: HDR });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const res = (await r.json())?.chart?.result?.[0], ts: number[] = res?.timestamp ?? [], cl: (number | null)[] = res?.indicators?.quote?.[0]?.close ?? [];
  const v: number[] = [], t: number[] = [];
  cl.forEach((c, i) => { if (typeof c === "number" && ts[i]) { v.push(c); t.push(ts[i]); } });
  if (v.length < 210) throw new Error("data kurang");
  const e12 = ema(v, 12), e26 = ema(v, 26), macdLine = e12.map((x, i) => x - e26[i]), sig = ema(macdLine, 9);
  return { symbol: label, tf: "H1", price: rd(v[v.length - 1], 2), rsi: rd(rsi(v), 2), ma50: rd(sma(v, 50), 2), ma200: rd(sma(v, 200), 2), macd: rd(macdLine[macdLine.length - 1], 3), macdSignal: rd(sig[sig.length - 1], 3), at: t[t.length - 1], src: "web" };
}

export async function fetchMarket(): Promise<Mkt> {
  if (cache && Date.now() - cache.t < 5 * 60000) return cache.m;
  const tries: (() => Promise<Mkt>)[] = [
    () => tv("forex", "OANDA:XAUUSD", "XAUUSD"), () => tv("forex", "FX_IDC:XAUUSD", "XAUUSD"), () => tv("cfd", "TVC:GOLD", "XAUUSD (TVC:GOLD)"),
    () => chart("XAUUSD=X", "XAUUSD"), () => chart("GC=F", "XAUUSD (futures emas GC=F)"),
  ];
  for (const f of tries) {
    try { const m = await f(); cache = { t: Date.now(), m }; return m; } catch { /* coba sumber berikutnya */ }
  }
  throw new Error("Data harga XAUUSD tidak bisa diambil. Cek koneksi lalu coba lagi.");
}
