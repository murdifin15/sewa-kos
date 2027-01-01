import type { StatusKamar } from "./data.ts";

export function rupiah(jumlah: number): string {
  return `Rp${jumlah.toLocaleString("id-ID")}`;
}

export const NAMA_STATUS: Record<StatusKamar, string> = {
  tersedia: "Tersedia",
  dipesan: "Dipesan",
  terisi: "Terisi",
};

export const NAMA_BAYAR = { qris: "QRIS", transfer: "Transfer bank", dompet: "Dompet digital" } as const;

export const NAMA_JENIS = { listrik: "Listrik", air: "Air", ac: "AC", perabot: "Perabot", lainnya: "Lainnya" } as const;
export const NAMA_KELUHAN = { baru: "Baru", dikerjakan: "Dikerjakan", selesai: "Selesai" } as const;

/** "2027-02-01" menjadi "Februari 2027". */
export function bulan(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Waktu lengkap dari server, ditulis sebagai tanggal di Jakarta. */
export function tanggalDari(waktu: string): string {
  return tanggal(new Date(waktu).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }));
}

/** "2026-10-08" menjadi "8 Oktober 2026". */
export function tanggal(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
