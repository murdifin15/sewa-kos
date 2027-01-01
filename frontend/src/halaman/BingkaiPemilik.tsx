// Bingkai semua halaman pemilik: penjaga peran dan menunya.
import { NavLink, Outlet } from "react-router";
import { Halaman } from "../komponen/Halaman.tsx";
import { Wajib } from "../komponen/Wajib.tsx";
import gaya from "../komponen/Samping.module.css";

const MENU = [
  { ke: "/pemilik", nama: "Pantauan" },
  { ke: "/pemilik/pesanan", nama: "Pesanan" },
  { ke: "/pemilik/keluhan", nama: "Keluhan" },
  { ke: "/pemilik/tagihan", nama: "Tagihan" },
];

export function BingkaiPemilik() {
  return (
    <Halaman lebar>
      <Wajib peran="pemilik">
        <div className={gaya.bingkai}>
          <nav className={gaya.menu} aria-label="Menu pemilik">
            {MENU.map((m) => (
              <NavLink key={m.ke} to={m.ke} end>
                {m.nama}
              </NavLink>
            ))}
          </nav>
          <div className={gaya.isi}>
            <Outlet />
          </div>
        </div>
      </Wajib>
    </Halaman>
  );
}
