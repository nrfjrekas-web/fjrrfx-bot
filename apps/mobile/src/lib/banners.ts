import { useEffect, useState } from "react";
import { collection, getDocs, limit, query, where, Timestamp } from "firebase/firestore";
import { db } from "./firebase";

export type Banner = { id: string; title: string; subtitle?: string; cta?: string; imageUrl?: string; linkUrl?: string; tag?: string; order?: number; placement?: string; startAt?: Timestamp; endAt?: Timestamp };

// Dimuat sekali per sesi aplikasi (hemat kuota gratis Firestore).
let cache: Promise<Banner[]> | null = null;
const load = () => (cache ??= getDocs(query(collection(db, "banners"), where("active", "==", true), limit(12)))
  .then((s) => s.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as Banner)))
  .catch(() => { cache = null; return [] as Banner[]; }));

export const httpsOnly = (u?: string) => (u && /^https:\/\//i.test(u.trim()) ? u.trim() : undefined);

export function useBanners(place: string) {
  const [all, setAll] = useState<Banner[]>([]);
  useEffect(() => { let on = true; load().then((l) => on && setAll(l)); return () => { on = false; }; }, []);
  const now = Date.now();
  return all
    .filter((b) => b.title && (!b.placement || b.placement === "all" || b.placement === place) && (!b.startAt || b.startAt.toMillis() <= now) && (!b.endAt || b.endAt.toMillis() >= now))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
