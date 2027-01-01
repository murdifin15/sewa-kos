import { Link } from "react-router";
import { kirim } from "../data.ts";
import { halamanSaya, useSesi } from "../sesi.tsx";
import gaya from "./MenuAkun.module.css";

export function MenuAkun() {
  const { pengguna } = useSesi();

  const keluar = async () => {
    await kirim("/api/keluar");
    // Muat ulang dari awal supaya tidak ada sisa data akun di layar.
    window.location.assign("/");
  };

  return (
    <nav className={gaya.menu} aria-label="Akun">
      {pengguna === null && <Link to="/masuk">Masuk</Link>}
      {pengguna && (
        <>
          <Link to={halamanSaya(pengguna)}>Halaman saya</Link>
          <button onClick={keluar}>Keluar</button>
        </>
      )}
    </nav>
  );
}
