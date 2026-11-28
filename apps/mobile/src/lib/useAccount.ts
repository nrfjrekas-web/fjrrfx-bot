import { useEffect, useState, useCallback } from "react";
import { collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import * as Crypto from "expo-crypto";
import { auth, db } from "./firebase";

export type Pos = { t: string; y: string; k: string; v: number; o: number; pl: number };
export type Hist = { t: string; y: string; k: string; v: number; c: number; pl: number; at: number };
export type Acc = { id: string; state: string; balance: number; equity: number; floating: number; dayStartEquity: number; peakEquity: number; login: number; server: string; positions: Pos[]; history?: Hist[]; risk: { maxDailyLossPct: number; maxLot: number; maxPositions: number }; notif?: Record<string, boolean>; pairedAt?: { toMillis(): number }; lastHeartbeatAt?: { toMillis(): number } };
export type Cmd = { id: string; type: string; status: string; errorCode: string | null };

export function useAccount() {
  const uid = auth.currentUser!.uid;
  const [consent, setConsent] = useState<boolean | undefined>();
  const [acc, setAcc] = useState<Acc | null | undefined>();
  const [cmds, setCmds] = useState<Cmd[]>([]);
  const [eq, setEq] = useState<number[]>([]);
  useEffect(() => {
    const a = onSnapshot(doc(db, "users", uid), (s) => setConsent(!!s.data()?.riskAcceptedAt), () => setConsent(false));
    const b = onSnapshot(query(collection(db, "accounts"), where("ownerUid", "==", uid)), (s) => {
      const l = s.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as Acc)).sort((x, y) => (y.pairedAt?.toMillis?.() ?? Infinity) - (x.pairedAt?.toMillis?.() ?? Infinity));
      l.slice(1).forEach((o) => deleteDoc(doc(db, "accounts", o.id)).catch(() => {})); // pairing ulang: buang akun lama
      setAcc(l[0] ?? null); if (l[0]) setEq((e) => [...e.slice(-59), l[0].equity]);
    }, () => setAcc(null));
    const c = onSnapshot(query(collection(db, "commands"), where("ownerUid", "==", uid)), (s) =>
      setCmds(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as Cmd)).slice(-8).reverse()), () => {});
    return () => { a(); b(); c(); };
  }, [uid]);
  const pending = cmds.some((c) => c.status === "queued" || c.status === "processing");
  const acceptRisk = useCallback(() => setDoc(doc(db, "users", uid), { riskAcceptedAt: serverTimestamp(), riskVersion: "2026-11" }, { merge: true }), [uid]);
  const send = useCallback(async (type: string, payload: object = {}) => {
    if (!acc) throw new Error("NO_ACCOUNT");
    if (Date.now() - (acc.lastHeartbeatAt?.toMillis() ?? 0) > 30000) throw new Error("EA_OFFLINE");
    await setDoc(doc(db, "commands", Crypto.randomUUID()), { ownerUid: uid, accountId: acc.id, type, payload, status: "queued", errorCode: null, createdAt: serverTimestamp(), processedAt: null });
  }, [acc, uid]);
  return { consent, acc, cmds, eq, pending, send, acceptRisk };
}
