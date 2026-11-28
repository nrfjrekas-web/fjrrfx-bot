import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { onCall, onRequest, HttpsError } from "firebase-functions/v2/https";
import { createHash, randomBytes } from "crypto";
initializeApp();
const db = getFirestore();
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const uidOf = (r: any): string => { if (!r.auth) throw new HttpsError("unauthenticated", "Masuk dulu."); return r.auth.uid; };
const TYPES = ["START", "STOP", "PAUSE", "CLOSE_ALL"];
const RISK = { maxDailyLossPct: 2, maxLot: 0.1, maxPositions: 3 };
const num = (v: any, a: number, b: number) => typeof v === "number" && v >= a && v <= b;

const fm = (n: number) => (n > 0 ? "+" : "") + n.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Satu notifikasi per id (idempoten): disimpan untuk daftar di aplikasi, lalu dikirim push FCM bila ada token.
async function notify(uid: string, kind: string, title: string, body: string, id: string) {
  const u = (await db.doc(`users/${uid}`).get()).data() ?? {};
  if (u.notif && u.notif[kind] === false) return;
  try { await db.doc(`notifications/${id}`).create({ ownerUid: uid, kind, title, body, createdAt: FieldValue.serverTimestamp() }); } catch { return; }
  const tokens: string[] = u.fcmTokens ?? [];
  if (!tokens.length) return;
  const r = await getMessaging().sendEachForMulticast({ tokens, notification: { title, body }, android: { priority: "high", notification: { channelId: "trade" } } });
  const dead = tokens.filter((_, i) => !r.responses[i].success && /not-registered|invalid/.test(r.responses[i].error?.code ?? ""));
  if (dead.length) await db.doc(`users/${uid}`).update({ fcmTokens: FieldValue.arrayRemove(...dead) });
}

export const registerPushToken = onCall(async (req) => {
  const t = req.data?.token;
  if (typeof t !== "string" || t.length < 20 || t.length > 400) throw new HttpsError("invalid-argument", "Token tidak valid.");
  await db.doc(`users/${uidOf(req)}`).set({ fcmTokens: FieldValue.arrayUnion(t) }, { merge: true });
  return { ok: true };
});

export const setNotifPrefs = onCall(async (req) => {
  const p: Record<string, boolean> = {};
  for (const k of ["open", "close", "daily", "risk", "system"]) if (typeof req.data?.[k] === "boolean") p[k] = req.data[k];
  await db.doc(`users/${uidOf(req)}`).set({ notif: p }, { merge: true });
  return { ok: true };
});

export const acceptRisk = onCall(async (req) => {
  await db.doc(`users/${uidOf(req)}`).set({ riskAcceptedAt: FieldValue.serverTimestamp(), riskVersion: "2026-11" }, { merge: true });
  return { ok: true };
});

export const createPairingCode = onCall(async (req) => {
  const uid = uidOf(req);
  if (!(await db.doc(`users/${uid}`).get()).data()?.riskAcceptedAt) throw new HttpsError("failed-precondition", "Setujui pernyataan risiko dulu.");
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = randomBytes(8);
  const code = Array.from(b, (x) => A[x % 32]).join("");
  await db.doc(`pairings/${code}`).set({ ownerUid: uid, used: false, expiresAt: Timestamp.fromMillis(Date.now() + 10 * 60000) });
  return { code };
});

export const updateRisk = onCall(async (req) => {
  const uid = uidOf(req), { accountId, maxDailyLossPct, maxLot, maxPositions } = req.data ?? {};
  if (!num(maxDailyLossPct, 0.5, 5) || !num(maxLot, 0.01, 5) || !num(maxPositions, 1, 10)) throw new HttpsError("invalid-argument", "Nilai risiko di luar batas.");
  const a = await db.doc(`accounts/${accountId}`).get();
  if (!a.exists || a.data()!.ownerUid !== uid) throw new HttpsError("permission-denied", "Bukan akun Anda.");
  await a.ref.update({ risk: { maxDailyLossPct, maxLot, maxPositions } });
  return { ok: true };
});

// Idempoten: commandId sama tidak membuat command kedua.
export const createCommand = onCall(async (req) => {
  const uid = uidOf(req), { commandId, accountId, type, payload = {} } = req.data ?? {};
  if (!/^[0-9a-f-]{36}$/i.test(commandId ?? "") || !TYPES.includes(type) || typeof accountId !== "string") throw new HttpsError("invalid-argument", "Perintah tidak valid.");
  if (type === "PAUSE" && ![1, 4].includes(payload.h)) throw new HttpsError("invalid-argument", "Durasi jeda tidak valid.");
  const a = await db.doc(`accounts/${accountId}`).get();
  if (!a.exists || a.data()!.ownerUid !== uid) throw new HttpsError("permission-denied", "Bukan akun Anda.");
  if (!(await db.doc(`users/${uid}`).get()).data()?.riskAcceptedAt) throw new HttpsError("failed-precondition", "Setujui pernyataan risiko dulu.");
  if (Date.now() - (a.data()!.lastHeartbeatAt?.toMillis?.() ?? 0) > 30000) throw new HttpsError("failed-precondition", "EA_OFFLINE");
  const ref = db.doc(`commands/${commandId}`);
  return db.runTransaction(async (tx) => {
    const ex = await tx.get(ref);
    if (ex.exists) return { commandId, status: ex.data()!.status };
    tx.set(ref, { ownerUid: uid, accountId, type, payload: type === "PAUSE" ? { h: payload.h } : {}, status: "queued", errorCode: null, createdAt: FieldValue.serverTimestamp(), processedAt: null });
    return { commandId, status: "queued" };
  });
});

// ---- Endpoint untuk EA (teks biasa, mudah diparse di MQL5) ----
export const eaPair = onRequest(async (req, res) => {
  const { code, login, server } = req.body ?? {};
  if (req.method !== "POST" || !/^[A-Z2-9]{8}$/.test(code ?? "")) return void res.status(400).send("BAD_REQUEST");
  const pr = db.doc(`pairings/${code}`);
  const ok = await db.runTransaction(async (tx) => {
    const p = await tx.get(pr);
    if (!p.exists || p.data()!.used || p.data()!.expiresAt.toMillis() < Date.now()) return null;
    tx.update(pr, { used: true }); return p.data()!.ownerUid as string;
  });
  if (!ok) return void res.status(403).send("CODE_INVALID");
  const ex = await db.collection("accounts").where("ownerUid", "==", ok).limit(1).get();
  const ref = ex.empty ? db.collection("accounts").doc() : ex.docs[0].ref, token = randomBytes(32).toString("hex");
  await db.doc(`devices/${ref.id}`).set({ ownerUid: ok, tokenHash: sha(token) });
  await ref.set({ ownerUid: ok, login: Number(login) || 0, server: String(server ?? "").slice(0, 60), pairedAt: FieldValue.serverTimestamp(), ...(ex.empty ? { state: "stopped", risk: RISK, balance: 0, equity: 0, floating: 0, dayStartEquity: 0, peakEquity: 0, positions: [] } : {}) }, { merge: true });
  await notify(ok, "system", "EA terhubung", `Akun ${Number(login) || "-"} · ${String(server ?? "").slice(0, 40)}`, `${ref.id}_pair_${Date.now()}`);
  res.send(`OK|${ref.id}|${token}`);
});

export const eaSync = onRequest(async (req, res) => {
  const b = req.body ?? {}, tok = (req.headers.authorization ?? "").replace("Bearer ", "");
  if (req.method !== "POST" || typeof b.d !== "string") return void res.status(400).send("BAD_REQUEST");
  const dev = await db.doc(`devices/${b.d}`).get();
  if (!dev.exists || dev.data()!.tokenHash !== sha(tok)) return void res.status(401).send("UNAUTHORIZED");
  const accRef = db.doc(`accounts/${b.d}`), acc = (await accRef.get()).data()!;
  for (const k of (Array.isArray(b.ack) ? b.ack : []).slice(0, 20)) {
    const c = db.doc(`commands/${String(k.id)}`), s = await c.get();
    if (s.exists && s.data()!.accountId === b.d && ["processing", "queued"].includes(s.data()!.status))
      await c.update({ status: k.s === "done" ? "done" : "failed", errorCode: k.s === "done" ? null : String(k.e ?? "ERROR").slice(0, 40), processedAt: FieldValue.serverTimestamp() });
  }
  const a = b.a ?? {}, eq = Number(a.e) || 0;
  await accRef.update({
    state: ["armed", "stopped", "paused", "risk_stopped"].includes(b.st) ? b.st : "stopped",
    balance: Number(a.b) || 0, equity: eq, floating: Number(a.f) || 0, dayStartEquity: Number(b.ds) || 0, peakEquity: Math.max(acc.peakEquity ?? 0, eq),
    positions: (Array.isArray(b.p) ? b.p : []).slice(0, 50).map((p: any) => ({ t: String(p.t), y: String(p.y).slice(0, 12), k: p.k === "BUY" ? "BUY" : "SELL", v: Number(p.v) || 0, o: Number(p.o) || 0, pl: Number(p.pl) || 0 })),
    lastHeartbeatAt: FieldValue.serverTimestamp(),
    ...(Array.isArray(b.h) ? { history: b.h.slice(0, 30).map((x: any) => ({ t: String(x.t), y: String(x.y).slice(0, 12), k: x.k === "BUY" ? "BUY" : "SELL", v: Number(x.v) || 0, c: Number(x.c) || 0, pl: Number(x.pl) || 0, at: Number(x.at) || 0 })) } : {}),
  });
  const uid = acc.ownerUid as string;
  if (b.st === "risk_stopped" && acc.state !== "risk_stopped")
    await notify(uid, "risk", "Batas rugi harian tercapai", "Semua posisi ditutup dan EA dikunci sampai besok.", `${b.d}_risk_${new Date().toISOString().slice(0, 10)}`);
  for (const e of (Array.isArray(b.ev) ? b.ev : []).slice(0, 20)) {
    if (!/^[0-9A-Za-z]{1,30}$/.test(String(e.id))) continue;
    const id = `${b.d}_${e.id}`, y = String(e.y ?? "").slice(0, 12), d = e.d === "BUY" ? "BUY" : "SELL", v = Number(e.v) || 0, pl = Number(e.pl) || 0;
    if (e.k === "open") await notify(uid, "open", "Posisi dibuka", `${y} ${d} ${v} @ ${Number(e.p) || 0}`, id);
    else if (e.k === "close") await notify(uid, "close", `Posisi ditutup · ${pl >= 0 ? "Profit" : "Loss"} ${fm(pl)}`, `${y} ${d} ${v} @ ${Number(e.p) || 0}`, id);
    else if (e.k === "daily") await notify(uid, "daily", `Ringkasan harian: ${fm(pl)}`, `${Number(e.n) || 0} posisi ditutup kemarin.`, id);
  }
  const q = await db.collection("commands").where("accountId", "==", b.d).where("status", "==", "queued").orderBy("createdAt").limit(10).get();
  const r = acc.risk ?? RISK, out = [`CFG|maxDailyLossPct|${r.maxDailyLossPct}`, `CFG|maxLot|${r.maxLot}`, `CFG|maxPositions|${r.maxPositions}`];
  const bt = db.batch();
  q.forEach((d) => { bt.update(d.ref, { status: "processing" }); out.push(`CMD|${d.id}|${d.data().type}|${d.data().payload?.h ?? 0}`); });
  await bt.commit();
  res.send(out.join("\n"));
});
