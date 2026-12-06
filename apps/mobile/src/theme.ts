export const C = { bg: "#0A0F1E", card: "#1A2338", raise: "#222D47", line: "#2A3552", p: "#00C853", ink: "#04140A", hi: "#00C853", cyan: "#8FA3C8", tx: "#EEF2FF", mu: "#8A96B2", ok: "#00C853", wn: "#FFC107", er: "#FF3B30" };
export const money = (n: number) => n.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const signed = (n: number) => (n > 0 ? "+" : "") + money(n);
export const brand = { fontStyle: "italic" as const, fontWeight: "900" as const, letterSpacing: -0.5 };
