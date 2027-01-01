// Bingkai halaman selain beranda: nama kos, menu akun, dan tanda bahwa ini contoh.
import type { ReactNode } from "react";
import { Link } from "react-router";
import { MenuAkun } from "./MenuAkun.tsx";
import gaya from "./Halaman.module.css";

export function Halaman({ children }: { children: ReactNode }) {
  return (
    <div className={gaya.halaman}>
      <header className={gaya.kepala}>
        <Link to="/" className={gaya.namaKos}>Kos Pondok Kenari</Link>
        <MenuAkun />
      </header>
      <p className={gaya.contoh}>Contoh kos untuk portofolio. Semua datanya karangan.</p>
      <main className={gaya.isi}>{children}</main>
    </div>
  );
}
