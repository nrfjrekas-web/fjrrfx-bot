// Pesan error ramah, ditampilkan inline (bukan popup).
export function errMsg(e: any): string {
  const c = String(e?.code ?? e?.message ?? "");
  if (c.includes("permission-denied")) return "Akses ditolak database. Pastikan aturan terbaru sudah di-deploy (GitHub Actions › Deploy Firebase) dan pernyataan risiko sudah disetujui.";
  if (c.includes("unavailable") || c.includes("network")) return "Tidak ada koneksi internet. Coba lagi.";
  if (c.includes("EA_OFFLINE")) return "EA Offline - cek VPS/MT5 Kamu. Tutup posisi langsung di MetaTrader 5 bila perlu.";
  if (c.includes("DENIED")) return "Izin notifikasi ditolak. Aktifkan dari pengaturan HP lalu coba lagi.";
  if (c.includes("NO_PROJECT_ID") || c.includes("FirebaseApp") || c.includes("google-services")) return "Notifikasi HP belum dikonfigurasi di APK ini. Build ulang dengan secret GOOGLE_SERVICES_JSON dan EXPO_PROJECT_ID (lihat PASANG.md).";
  if (c.includes("unauthenticated") || c.includes("user-token-expired")) return "Sesi habis. Keluar lalu masuk lagi.";
  return "Terjadi kesalahan. Coba lagi.";
}
export function authMsg(e: any): string {
  const c = String(e?.code ?? "");
  const m: Record<string, string> = {
    "auth/invalid-credential": "Email atau kata sandi salah.", "auth/invalid-email": "Format email tidak valid.",
    "auth/email-already-in-use": "Email sudah terdaftar. Pilih Masuk.", "auth/weak-password": "Kata sandi minimal 6 karakter.",
    "auth/missing-password": "Isi kata sandi.", "auth/too-many-requests": "Terlalu banyak percobaan. Tunggu beberapa menit.",
    "auth/network-request-failed": "Tidak ada koneksi internet.", "auth/operation-not-allowed": "Login Email/Password belum diaktifkan di Firebase (Authentication › Sign-in method).",
  };
  return m[c] ?? "Tidak bisa masuk. Periksa data lalu coba lagi.";
}
