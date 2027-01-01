// Tanggal ditulis "YYYY-MM-DD" dan dihitung menurut waktu Jakarta.
const JAKARTA = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });

export function hariIniJakarta(sekarang: Date = new Date()): string {
  return JAKARTA.format(sekarang);
}

/** Tanggal 1 dari bulan yang berjarak `geser` bulan dari `tanggal`. */
export function awalBulan(tanggal: string, geser = 0): string {
  const [tahun, bulan] = tanggal.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(tahun, bulan - 1 + geser, 1));
  return d.toISOString().slice(0, 10);
}

/** Tanggal yang berjarak `hari` dari `tanggal`. */
export function tambahHari(tanggal: string, hari: number): string {
  const d = new Date(`${tanggal}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + hari);
  return d.toISOString().slice(0, 10);
}

/** Jatuh tempo mengikuti tanggal masuk. Tanggal 29 sampai 31 dianggap 28. */
export function jatuhTempo(periode: string, tanggalMasuk: string): string {
  const hari = Math.min(Number(tanggalMasuk.slice(8, 10)), 28);
  return `${periode.slice(0, 8)}${String(hari).padStart(2, "0")}`;
}
