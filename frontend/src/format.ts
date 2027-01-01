import type { StatusKamar } from "./data.ts";

export function rupiah(jumlah: number): string {
  return `Rp${jumlah.toLocaleString("id-ID")}`;
}

export const NAMA_STATUS: Record<StatusKamar, string> = {
  tersedia: "Tersedia",
  dipesan: "Dipesan",
  terisi: "Terisi",
};

/** "2026-10-08" menjadi "8 Oktober 2026". */
export function tanggal(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
