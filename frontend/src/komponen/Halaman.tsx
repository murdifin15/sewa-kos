// Bingkai halaman selain beranda: nama kos, menu akun, dan tanda bahwa ini contoh.
import type { ReactNode } from "react";
import { Link } from "react-router";
import { MenuAkun } from "./MenuAkun.tsx";
import gaya from "./Halaman.module.css";

export function Halaman({ children, lebar }: { children: ReactNode; lebar?: boolean }) {
  return (
    <div className={gaya.halaman}>
      <header className={gaya.kepala}>
        <Link to="/" className={gaya.namaKos}>Kos Pondok Kenari</Link>
        <MenuAkun />
      </header>
      <p className={gaya.contoh}>Contoh kos untuk portofolio. Datanya karangan dan kembali ke awal tiap malam.</p>
      <main className={lebar ? gaya.isiLebar : gaya.isi}>{children}</main>
    </div>
  );
}
