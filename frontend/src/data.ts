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
};

export type Muatan<T> =
  | { keadaan: "memuat" }
  | { keadaan: "gagal"; ulangi: () => void }
  | { keadaan: "siap"; data: T };

export function useData<T>(alamat: string): Muatan<T> {
  const [hasil, setHasil] = useState<{ data: T } | { gagal: true } | null>(null);
  const [percobaan, setPercobaan] = useState(0);
  const ulangi = useCallback(() => {
    setHasil(null);
    setPercobaan((n) => n + 1);
  }, []);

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
  return { keadaan: "siap", data: hasil.data };
}
