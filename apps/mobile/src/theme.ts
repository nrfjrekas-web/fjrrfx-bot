export const C = { bg: "#04100F", card: "#0A1D1B", raise: "#102B29", line: "#17403C", p: "#1EE6A8", ink: "#03201A", hi: "#35F0D0", cyan: "#35D8F5", tx: "#EAFBF7", mu: "#7FB0A8", ok: "#34E39A", wn: "#FFC24B", er: "#FF5C6A" };
export const money = (n: number) => n.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const signed = (n: number) => (n > 0 ? "+" : "") + money(n);
export const brand = { fontStyle: "italic" as const, fontWeight: "900" as const, letterSpacing: -0.5 };
