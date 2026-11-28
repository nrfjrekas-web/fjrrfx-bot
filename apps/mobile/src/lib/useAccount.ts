import { useEffect, useState, useCallback } from "react";
import { collection, doc, limit, onSnapshot, query, where } from "firebase/firestore";
import * as Crypto from "expo-crypto";
import { auth, call, db } from "./firebase";

export type Pos = { t: string; y: string; k: string; v: number; o: number; pl: number };
export type Acc = { id: string; state: string; balance: number; equity: number; floating: number; dayStartEquity: number; peakEquity: number; login: number; server: string; positions: Pos[]; history?: { t: string; y: string; k: string; v: number; c: number; pl: number; at: number }[]; risk: { maxDailyLossPct: number; maxLot: number; maxPositions: number }; lastHeartbeatAt?: { toMillis(): number } };
export type Cmd = { id: string; type: string; status: string; errorCode: string | null };

export function useAccount() {
  const uid = auth.currentUser!.uid;
  const [consent, setConsent] = useState<boolean | undefined>();
  const [acc, setAcc] = useState<Acc | null | undefined>();
  const [cmds, setCmds] = useState<Cmd[]>([]);
  const [eq, setEq] = useState<number[]>([]);
  useEffect(() => {
    const a = onSnapshot(doc(db, "users", uid), (s) => setConsent(!!s.data()?.riskAcceptedAt));
    const b = onSnapshot(query(collection(db, "accounts"), where("ownerUid", "==", uid), limit(1)), (s) => {
      const d = s.docs[0]; if (!d) return setAcc(null);
      const x = { id: d.id, ...(d.data() as any) } as Acc; setAcc(x); setEq((e) => [...e.slice(-59), x.equity]);
    });
    const c = onSnapshot(query(collection(db, "commands"), where("ownerUid", "==", uid)), (s) =>
      setCmds(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as Cmd)).slice(-8).reverse()));
    return () => { a(); b(); c(); };
  }, [uid]);
  const pending = cmds.some((c) => c.status === "queued" || c.status === "processing");
  const send = useCallback((type: string, payload: object = {}) => acc ? call("createCommand", { commandId: Crypto.randomUUID(), accountId: acc.id, type, payload }) : Promise.reject(new Error("NO_ACCOUNT")), [acc]);
  return { consent, acc, cmds, eq, pending, send };
}
