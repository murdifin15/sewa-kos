// Bagian website yang sama di semua halaman: menu atas dan bagian kaki.
import { Link } from "react-router";
import { MenuAkun } from "./MenuAkun.tsx";
import { useSesi } from "../sesi.tsx";
import gaya from "./Situs.module.css";

const TAUTAN = [
  { ke: "/#kamar", nama: "Kamar" },
  { ke: "/#fasilitas", nama: "Fasilitas" },
  { ke: "/#lokasi", nama: "Lokasi" },
];

export function Atas() {
  const { pengguna } = useSesi();

  return (
    <header className={`${gaya.atas} ${pengguna ? gaya.sudahMasuk : ""}`}>
      <p className={gaya.contoh}>Contoh kos untuk portofolio. Datanya karangan dan kembali ke awal tiap malam.</p>
      <div className={`${gaya.isi} ${gaya.menu}`}>
        <Link to="/" className={gaya.merek}>
          Pondok Kenari
        </Link>
        <nav className={gaya.tautan} aria-label="Bagian halaman">
          {TAUTAN.map((t) => (
            <Link key={t.ke} to={t.ke}>
              {t.nama}
            </Link>
          ))}
        </nav>
        <MenuAkun />
        {pengguna === null && (
          <Link to="/#kamar" className={gaya.pesan}>
            Pesan kamar
          </Link>
        )}
      </div>
    </header>
  );
}

export function Kaki() {
  return (
    <footer className={gaya.kaki}>
      <div className={gaya.isi}>
        <p>
          <strong>Pondok Kenari</strong>
          Jalan Kenari No. 7 (alamat karangan)
        </p>
        <p>Contoh kos untuk portofolio. Foto contoh dari Unsplash.</p>
      </div>
    </footer>
  );
}
