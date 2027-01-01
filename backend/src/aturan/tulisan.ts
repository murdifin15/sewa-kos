// Cara menulis uang dan tanggal di pesan yang dibuat server.
export function rupiah(jumlah: number): string {
  return `Rp${jumlah.toLocaleString("id-ID")}`;
}

const format = (iso: string, opsi: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("id-ID", { ...opsi, timeZone: "UTC" });

export const tanggal = (iso: string) => format(iso, { day: "numeric", month: "long", year: "numeric" });
export const bulan = (iso: string) => format(iso, { month: "long", year: "numeric" });
