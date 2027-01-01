import { Link } from "react-router";
import { useData } from "../data.ts";
import { Halaman } from "../komponen/Halaman.tsx";
import { Wajib } from "../komponen/Wajib.tsx";
import gaya from "./Akun.module.css";

type Ringkasan = { kamar: number; terisi: number; dipesan: number; tersedia: number };

export function Pemilik() {
  return (
    <Halaman>
      <Wajib peran="pemilik">
        <Isi />
      </Wajib>
    </Halaman>
  );
}

function Isi() {
  const muatan = useData<Ringkasan>("/api/pemilik/ringkasan");

  if (muatan.keadaan === "memuat") return <p>Memuat ringkasan...</p>;
  if (muatan.keadaan === "gagal") {
    return (
      <>
        <p className={gaya.gagal} role="alert">Ringkasan gagal dimuat.</p>
        <button className={gaya.biasa} onClick={muatan.ulangi}>Coba lagi</button>
      </>
    );
  }

  const r = muatan.data;
  return (
    <>
      <h1>Halaman pemilik</h1>
      <p className={gaya.angka}>
        {r.terisi} dari {r.kamar} kamar terisi
      </p>
      <p>
        {r.dipesan} dipesan dan {r.tersedia} masih tersedia. <Link to="/">Lihat denah kamar</Link>
      </p>
      <p className={gaya.nanti}>Pesanan, tagihan, dan keluhan belum dibuat. Itu tahap berikutnya.</p>
    </>
  );
}
