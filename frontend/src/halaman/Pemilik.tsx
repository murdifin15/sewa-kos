import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { kirim, useData } from "../data.ts";
import { rupiah, tanggal } from "../format.ts";
import { Halaman } from "../komponen/Halaman.tsx";
import { KeluhanPemilik } from "../komponen/KeluhanPemilik.tsx";
import { Pelat } from "../komponen/Pelat.tsx";
import { TagihanPemilik } from "../komponen/TagihanPemilik.tsx";
import { Wajib } from "../komponen/Wajib.tsx";
import gaya from "./Akun.module.css";

type Ringkasan = { kamar: number; terisi: number; dipesan: number; tersedia: number };
type Pesanan = {
  id: number;
  nomor: string;
  nama: string;
  telepon: string;
  tanggalMasuk: string;
  uangMuka: number;
  status: "baru" | "diterima" | "ditolak";
};
type AkunBaru = { namaPengguna: string; pin: string };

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
  const ringkasan = useData<Ringkasan>("/api/pemilik/ringkasan");
  const pesanan = useData<Pesanan[]>("/api/pemilik/pesanan");
  const [akun, setAkun] = useState<(AkunBaru & { nomor: string }) | null>(null);
  const [gagal, setGagal] = useState("");
  const [sibuk, setSibuk] = useState(false);

  // Hasilnya muncul di atas daftar, jadi digeser ke layar supaya PIN tidak terlewat.
  const hasilTindakan = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (akun || gagal) hasilTindakan.current?.scrollIntoView({ block: "nearest" });
  }, [akun, gagal]);

  if (ringkasan.keadaan === "memuat" || pesanan.keadaan === "memuat") return <p>Memuat ringkasan...</p>;
  if (ringkasan.keadaan === "gagal" || pesanan.keadaan === "gagal") {
    return (
      <>
        <p className={gaya.gagal} role="alert">Data gagal dimuat.</p>
        <button className={gaya.biasa} onClick={() => window.location.reload()}>Coba lagi</button>
      </>
    );
  }

  const tindak = async (p: Pesanan, tindakan: "terima" | "tolak" | "pin") => {
    setSibuk(true);
    setGagal("");
    setAkun(null);
    const hasil = await kirim<AkunBaru | null>(`/api/pemilik/pesanan/${p.id}/${tindakan}`);
    setSibuk(false);
    if (!hasil.ok) setGagal(hasil.pesan);
    else if (hasil.data) setAkun({ ...hasil.data, nomor: p.nomor });
    ringkasan.segarkan();
    pesanan.segarkan();
  };

  const r = ringkasan.data;
  return (
    <>
      <h1>Halaman pemilik</h1>
      <p className={gaya.angka}>
        {r.terisi} dari {r.kamar} kamar terisi
      </p>
      <p>
        {r.dipesan} dipesan dan {r.tersedia} masih tersedia. <Link to="/">Lihat denah kamar</Link>
      </p>

      <section className={gaya.bagian} aria-labelledby="judul-pesanan">
        <h2 id="judul-pesanan">Pesanan</h2>
        <div ref={hasilTindakan} className={gaya.hasil}>
          {gagal && (
            <p className={gaya.gagal} role="alert">
              {gagal}
            </p>
          )}
          {akun && (
            <div className={gaya.akunBaru} role="status">
              <p>Akun penghuni kamar {akun.nomor}. Catat sekarang, PIN hanya ditampilkan sekali.</p>
              <dl>
                <dt>Nama pengguna</dt>
                <dd>{akun.namaPengguna}</dd>
                <dt>PIN</dt>
                <dd>{akun.pin}</dd>
              </dl>
              <p>Untuk mencoba sisi penghuni: tekan Keluar, lalu masuk dengan akun ini.</p>
            </div>
          )}
        </div>
        {pesanan.data.length === 0 && <p>Belum ada pesanan. Pesanan dari pencari kos muncul di sini.</p>}
        <ul className={gaya.daftar}>
          {pesanan.data.map((p) => (
            <li key={p.id} className={gaya.lembar}>
              <div className={gaya.judulLembar}>
                <Pelat nomor={p.nomor} />
                <h3>{p.nama}</h3>
              </div>
              <dl>
                <dt>Nomor HP</dt>
                <dd>{p.telepon}</dd>
                <dt>Tanggal masuk</dt>
                <dd>{tanggal(p.tanggalMasuk)}</dd>
                <dt>Uang muka</dt>
                <dd>{rupiah(p.uangMuka)}</dd>
              </dl>
              <div className={gaya.tindakan}>
                {p.status === "baru" && (
                  <div className={gaya.tombol}>
                    <button className={gaya.utama} disabled={sibuk} onClick={() => tindak(p, "terima")}>
                      Terima pesanan
                    </button>
                    <button className={gaya.biasa} disabled={sibuk} onClick={() => tindak(p, "tolak")}>
                      Tolak
                    </button>
                  </div>
                )}
                {p.status === "diterima" && (
                  <>
                    <p>Diterima. Menunggu penghuni menyetujui kontrak.</p>
                    <button className={gaya.biasa} disabled={sibuk} onClick={() => tindak(p, "pin")}>
                      Buat PIN baru
                    </button>
                  </>
                )}
                {p.status === "ditolak" && <p>Ditolak. Uang muka dikembalikan (simulasi).</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <KeluhanPemilik />
      <TagihanPemilik />
    </>
  );
}
