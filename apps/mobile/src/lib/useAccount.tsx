import { createContext, createElement, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { onAuthStateChanged, User } from "firebase/auth";
import * as Crypto from "expo-crypto";
import { auth, db } from "./firebase";
import { getPushToken } from "./push";

type TS = { toMillis(): number };
export type Pos = { t: string; y: string; k: string; v: number; o: number; pl: number };
export type Hist = { t: string; y: string; k: string; v: number; c: number; pl: number; at: number };
export type Acc = {
  id: string;
  state: string;
  balance: number;
  equity: number;
  floating: number;
  dayStartEquity: number;
  peakEquity: number;
  login: number;
  server: string;
  nickname?: string;
  positions: Pos[];
  history?: Hist[];
  pushTokens?: string[];
  risk: { maxDailyLossPct: number; maxLot: number; maxPositions: number };
  notif?: Record<string, boolean>;
  pairedAt?: TS;
  lastHeartbeatAt?: TS;
};
export type Cmd = { id: string; accountId: string; type: string; status: string; errorCode: string | null; createdAt?: TS };
export const accName = (a: Acc) => a.nickname?.trim() || `Akun ${a.login}`;
const ms = (t?: TS) => t?.toMillis?.() ?? Infinity;

type Ctx = {
  consent?: boolean;
  accounts?: Acc[];
  acc?: Acc | null;
  select: (id: string) => void;
  cmds: Cmd[];
  eq: number[];
  pending: boolean;
  send: (type: string, payload?: object) => Promise<void>;
  acceptRisk: () => Promise<void>;
  rename: (id: string, name: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  pushToken?: string | null;
  enablePush: () => Promise<void>;
};

const C = createContext<Ctx>(null as any);
export const useAccount = () => useContext(C);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const uid = user?.uid ?? null;

  const [consent, setConsent] = useState<boolean | undefined>();
  const [accounts, setAccounts] = useState<Acc[] | undefined>();
  const [allCmds, setAllCmds] = useState<Cmd[]>([]);
  const [eqMap, setEqMap] = useState<Record<string, number[]>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [pushToken, setPushToken] = useState<string | null | undefined>();
  const tried = useRef<Set<string>>(new Set());

  useEffect(() => {
    setUser(auth.currentUser);
    return onAuthStateChanged(auth, (u) => setUser(u));
  }, []);

  useEffect(() => {
    AsyncStorage.getItem("fjrrfx.sel").then((v) => v && setSel(v)).catch(() => {});
  }, []);

  useEffect(() => {
    getPushToken(false).then(setPushToken).catch(() => setPushToken(null));
  }, []);

  useEffect(() => {
    if (!uid) {
      setConsent(undefined);
      setAccounts(undefined);
      setAllCmds([]);
      return;
    }

    const a = onSnapshot(
      doc(db, "users", uid),
      (s) => setConsent(!!s.data()?.riskAcceptedAt),
      () => setConsent(false)
    );

    const b = onSnapshot(
      query(collection(db, "accounts"), where("ownerUid", "==", uid)),
      (s) => {
        const seen = new Map<string, Acc>();
        for (const d of s.docs) {
          const x = { id: d.id, ...(d.data() as any) } as Acc;
          const k = x.login ? `${x.login}|${x.server}` : x.id;
          const o = seen.get(k);
          if (!o) {
            seen.set(k, x);
          } else if (ms(x.pairedAt) > ms(o.pairedAt)) {
            deleteDoc(doc(db, "accounts", o.id)).catch(() => {});
            seen.set(k, x);
          } else {
            deleteDoc(doc(db, "accounts", x.id)).catch(() => {});
          }
        }
        const l = [...seen.values()].sort((x, y) => ms(x.pairedAt) - ms(y.pairedAt));
        setAccounts(l);
        setEqMap((m) => {
          const n = { ...m };
          l.forEach((x) => {
            n[x.id] = [...(n[x.id] ?? []).slice(-59), x.equity];
          });
          return n;
        });
      },
      () => setAccounts([])
    );

    const c = onSnapshot(
      query(collection(db, "commands"), where("ownerUid", "==", uid)),
      (s) => setAllCmds(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as Cmd))),
      () => {}
    );

    return () => {
      a();
      b();
      c();
    };
  }, [uid]);

  useEffect(() => {
    if (!pushToken || !accounts) return;
    accounts.forEach((a) => {
      if ((a.pushTokens ?? []).includes(pushToken) || tried.current.has(a.id)) return;
      tried.current.add(a.id);
      updateDoc(doc(db, "accounts", a.id), {
        pushTokens: [pushToken, ...(a.pushTokens ?? []).filter((t) => t !== pushToken).slice(0, 3)],
      }).catch(() => tried.current.delete(a.id));
    });
  }, [pushToken, accounts]);

  const acc = accounts === undefined ? undefined : accounts.find((a) => a.id === sel) ?? accounts[0] ?? null;
  const cmds = useMemo(
    () => allCmds.filter((c) => c.accountId === acc?.id).sort((x, y) => ms(y.createdAt) - ms(x.createdAt)).slice(0, 8),
    [allCmds, acc?.id]
  );
  const pending = cmds.some(
    (c) => (c.status === "queued" || c.status === "processing") && Date.now() - Math.min(ms(c.createdAt), Date.now()) < 120000
  );

  const select = useCallback((id: string) => {
    setSel(id);
    AsyncStorage.setItem("fjrrfx.sel", id).catch(() => {});
  }, []);

  const acceptRisk = useCallback(async () => {
    if (!uid) throw new Error("NOT_AUTHENTICATED");
    await setDoc(doc(db, "users", uid), { riskAcceptedAt: serverTimestamp(), riskVersion: "2026-11" }, { merge: true });
  }, [uid]);

  const send = useCallback(async (type: string, payload: object = {}) => {
    if (!uid) throw new Error("NOT_AUTHENTICATED");
    if (!acc) throw new Error("NO_ACCOUNT");
    if (Date.now() - (acc.lastHeartbeatAt?.toMillis() ?? 0) > 30000) throw new Error("EA_OFFLINE");
    await setDoc(doc(db, "commands", Crypto.randomUUID()), {
      ownerUid: uid,
      accountId: acc.id,
      type,
      payload,
      status: "queued",
      errorCode: null,
      createdAt: serverTimestamp(),
      processedAt: null,
    });
  }, [acc, uid]);

  const rename = useCallback((id: string, name: string) => updateDoc(doc(db, "accounts", id), { nickname: name.trim().slice(0, 30) }), []);
  const remove = useCallback((id: string) => deleteDoc(doc(db, "accounts", id)), []);
  const enablePush = useCallback(async () => {
    const t = await getPushToken(true);
    if (!t) throw new Error("DENIED");
    tried.current.clear();
    setPushToken(t);
  }, []);

  const value: Ctx = {
    consent,
    accounts,
    acc,
    select,
    cmds,
    eq: eqMap[acc?.id ?? ""] ?? [],
    pending,
    send,
    acceptRisk,
    rename,
    remove,
    pushToken,
    enablePush,
  };

  return createElement(C.Provider, { value }, children);
}
