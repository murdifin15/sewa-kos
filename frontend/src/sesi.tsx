// Siapa yang sedang masuk. Ini hanya untuk tampilan; izinnya tetap diperiksa server.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Pengguna = { nama: string; peran: "pemilik" | "penghuni" };

type Sesi = {
  /** undefined selagi diperiksa, null bila belum masuk. */
  pengguna: Pengguna | null | undefined;
  setPengguna: (p: Pengguna | null) => void;
};

const Konteks = createContext<Sesi>({ pengguna: undefined, setPengguna: () => {} });

export const useSesi = () => useContext(Konteks);
export const halamanSaya = (p: Pengguna) => (p.peran === "pemilik" ? "/pemilik" : "/penghuni");

export function PenyediaSesi({ children }: { children: ReactNode }) {
  const [pengguna, setPengguna] = useState<Pengguna | null | undefined>(undefined);

  useEffect(() => {
    fetch("/api/saya")
      .then((res) => res.json() as Promise<{ pengguna: Pengguna | null }>)
      .then((data) => setPengguna(data.pengguna))
      .catch(() => setPengguna(null));
  }, []);

  return <Konteks value={{ pengguna, setPengguna }}>{children}</Konteks>;
}
