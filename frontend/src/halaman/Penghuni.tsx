import { useData } from "../data.ts";
import { rupiah, tanggal } from "../format.ts";
import { Halaman } from "../komponen/Halaman.tsx";
import { Pelat } from "../komponen/Pelat.tsx";
import { Wajib } from "../komponen/Wajib.tsx";
import { useSesi } from "../sesi.tsx";
import gaya from "./Akun.module.css";

type KamarSaya = { nomor: string; tipe: string; harga: number; ukuran: string; tanggalMasuk: string };

export function Penghuni() {
  return (
    <Halaman>
      <Wajib peran="penghuni">
        <Isi />
      </Wajib>
    </Halaman>
  );
}

function Isi() {
  const { pengguna } = useSesi();
  const muatan = useData<{ kamar: KamarSaya | null }>("/api/penghuni/kamar");

  if (muatan.keadaan === "memuat") return <p>Memuat kamarmu...</p>;
  if (muatan.keadaan === "gagal") {
    return (
      <>
        <p className={gaya.gagal} role="alert">Data kamarmu gagal dimuat.</p>
        <button className={gaya.biasa} onClick={muatan.ulangi}>Coba lagi</button>
      </>
    );
  }

  const { kamar } = muatan.data;
  return (
    <>
      <h1>Halo, {pengguna?.nama}</h1>
      {kamar ? (
        <div className={gaya.lembar}>
          <div className={gaya.judulLembar}>
            <Pelat nomor={kamar.nomor} />
            <h2>Tipe {kamar.tipe}</h2>
          </div>
          <dl>
            <dt>Sewa sebulan</dt>
            <dd>{rupiah(kamar.harga)}</dd>
            <dt>Ukuran</dt>
            <dd>{kamar.ukuran}</dd>
            <dt>Tinggal sejak</dt>
            <dd>{tanggal(kamar.tanggalMasuk)}</dd>
          </dl>
        </div>
      ) : (
        <p className={gaya.bagian}>Kamu belum menempati kamar.</p>
      )}
      <p className={gaya.nanti}>Tagihan, pembayaran, dan lapor kerusakan belum dibuat. Itu tahap berikutnya.</p>
    </>
  );
}
