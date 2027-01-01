// Aturan tagihan bulanan. Tanpa database, supaya bisa diuji dengan tanggal apa saja.
import { awalBulan, jatuhTempo, tambahHari } from "./tanggal.ts";

export const TARIF_LISTRIK = 1500; // rupiah per kWh
const HARI_TERBIT = 7;
const HARI_PENGINGAT = 3;
/** Pemakaian sebulan di atas ini dianggap salah ketik. */
export const BATAS_KWH = 1000;

export type Status = "belum" | "lunas" | "terlambat";

export function tanggalTerbit(periode: string, tanggalMasuk: string): string {
  return tambahHari(jatuhTempo(periode, tanggalMasuk), -HARI_TERBIT);
}

/** Bulan tagihan berikutnya: bulan masuk bila belum pernah ditagih. */
export function periodeBerikutnya(tanggalMasuk: string, periodeTerakhir: string | null): string {
  return periodeTerakhir ? awalBulan(periodeTerakhir, 1) : awalBulan(tanggalMasuk);
}

/** `uangMuka` hanya diisi untuk tagihan pertama. */
export function hitungTagihan({ sewa, kwh, uangMuka }: { sewa: number; kwh: number; uangMuka: number }) {
  const listrik = kwh * TARIF_LISTRIK;
  const potonganUangMuka = Math.min(uangMuka, sewa + listrik);
  return { sewa, kwh, listrik, potonganUangMuka, total: sewa + listrik - potonganUangMuka };
}

export function statusTagihan(dibayar: boolean, jatuhTempo: string, hariIni: string): Status {
  if (dibayar) return "lunas";
  return hariIni > jatuhTempo ? "terlambat" : "belum";
}

export function waktunyaPengingat(jatuhTempo: string, hariIni: string): boolean {
  return hariIni >= tambahHari(jatuhTempo, -HARI_PENGINGAT);
}
