// Bingkai halaman selain beranda: menu atas, isi, dan bagian kaki.
import type { ReactNode } from "react";
import { Atas, Kaki } from "./Situs.tsx";
import gaya from "./Halaman.module.css";

export function Halaman({ children, lebar }: { children: ReactNode; lebar?: boolean }) {
  return (
    <div className={gaya.halaman}>
      <Atas />
      <main className={lebar ? gaya.isiLebar : gaya.isi}>{children}</main>
      <Kaki />
    </div>
  );
}
