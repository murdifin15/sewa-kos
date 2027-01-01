import type { StatusKamar } from "./data.ts";

export function rupiah(jumlah: number): string {
  return `Rp${jumlah.toLocaleString("id-ID")}`;
}

export const NAMA_STATUS: Record<StatusKamar, string> = {
  tersedia: "Tersedia",
  dipesan: "Dipesan",
  terisi: "Terisi",
};
