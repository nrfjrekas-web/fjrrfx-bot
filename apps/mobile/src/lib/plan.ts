// Langganan belum punya backend; nilai ini ditampilkan di halaman Profil. Ubah di sini bila paket berubah.
export const PLAN = { name: "Pro", active: true, until: "30 Des 2026" };
// Isi lewat .env / EAS secrets: EXPO_PUBLIC_ADMIN_WA=62812xxxxxxx (tanpa + dan spasi), EXPO_PUBLIC_PRIVACY_URL=https://...
export const ADMIN_WA = (process.env.EXPO_PUBLIC_ADMIN_WA ?? "").replace(/\D/g, "");
export const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? "";
