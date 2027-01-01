import { useCallback, useEffect, useState } from "react";

// Bentuknya mengikuti jawaban backend.
export type StatusKamar = "tersedia" | "dipesan" | "terisi";

export type Kamar = {
  nomor: string;
  lantai: number;
  status: StatusKamar;
  tipe: { kode: string; nama: string; harga: number; ukuran: string; fasilitas: string[] };
};

export type Kos = {
  nama: string;
  jenis: string;
  alamat: string;
  hargaMulai: number;
  fasilitas: string[];
  aturan: string[];
  sekitar: { tempat: string; jarak: string }[];
  pemesanan: { uangMuka: number; palingCepat: string; palingLambat: string };
};

export type Tagihan = {
  id: number;
  nomor: string;
  nama: string;
  periode: string;
  sewa: number;
  kwh: number;
  listrik: number;
  potonganUangMuka: number;
  total: number;
  jatuhTempo: string;
  status: "belum" | "lunas" | "terlambat";
  dibayarPada: string | null;
  caraBayar: "qris" | "transfer" | "dompet" | null;
  pengingat: string | null;
};

export type Keluhan = {
  id: number;
  jenis: "listrik" | "air" | "ac" | "perabot" | "lainnya";
  keterangan: string;
  status: "baru" | "dikerjakan" | "selesai";
  teknisi: string | null;
  dibuatPada: string;
};

export type Keadaan = "kosong" | "dipesan" | "terisi" | "lunas" | "belum" | "terlambat";

export type Pantauan = {
  bulan: string;
  pemasukan: { tagihan: number; uangMuka: number };
  terisi: number;
  kamar: {
    nomor: string;
    lantai: number;
    keadaan: Keadaan;
    nama: string | null;
    tagihan: { periode: string; total: number; jatuhTempo: string; status: Tagihan["status"] } | null;
    keluhan: number;
    keluhanBaru: boolean;
  }[];
  perlu: {
    pesanan: { nomor: string; nama: string }[];
    terlambat: { nomor: string; nama: string; periode: string; total: number }[];
    keluhan: { nomor: string; jenis: Keluhan["jenis"] }[];
    meteran: { nomor: string; periode: string }[];
  };
};

export type Muatan<T> =
  | { keadaan: "memuat" }
  | { keadaan: "gagal"; ulangi: () => void }
  | { keadaan: "siap"; data: T; segarkan: () => void };

export function useData<T>(alamat: string): Muatan<T> {
  const [hasil, setHasil] = useState<{ data: T } | { gagal: true } | null>(null);
  const [percobaan, setPercobaan] = useState(0);
  const ulangi = useCallback(() => {
    setHasil(null);
    setPercobaan((n) => n + 1);
  }, []);

  // Memuat ulang tanpa mengosongkan layar.
  const segarkan = useCallback(() => setPercobaan((n) => n + 1), []);

  useEffect(() => {
    const batal = new AbortController();
    fetch(alamat, { signal: batal.signal })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<T>;
      })
      .then((data) => setHasil({ data }))
      .catch(() => {
        if (!batal.signal.aborted) setHasil({ gagal: true });
      });
    return () => batal.abort();
  }, [alamat, percobaan]);

  if (!hasil) return { keadaan: "memuat" };
  if ("gagal" in hasil) return { keadaan: "gagal", ulangi };
  return { keadaan: "siap", data: hasil.data, segarkan };
}

/** Mengirim isian ke backend. Pesan gagalnya sudah siap ditampilkan. */
export async function kirim<T>(alamat: string, isi?: unknown): Promise<{ ok: true; data: T } | { ok: false; pesan: string }> {
  try {
    const res = await fetch(alamat, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: isi === undefined ? undefined : JSON.stringify(isi),
    });
    const data = res.status === 204 ? null : await res.json();
    if (res.ok) return { ok: true, data: data as T };
    return { ok: false, pesan: (data as { pesan: string }).pesan };
  } catch {
    return { ok: false, pesan: "Tidak tersambung. Periksa koneksi, lalu coba lagi." };
  }
}
