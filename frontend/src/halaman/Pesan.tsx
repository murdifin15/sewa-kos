// Pemesanan dua langkah: isi data, lalu bayar uang muka (simulasi).
import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { kirim, useData, type Kamar, type Kos } from "../data.ts";
import { fotoKamar } from "../foto/index.ts";
import { rupiah, tanggal } from "../format.ts";
import { Halaman } from "../komponen/Halaman.tsx";
import { Pelat } from "../komponen/Pelat.tsx";
import gaya from "./Akun.module.css";

type Isian = { tanggalMasuk: string; nama: string; telepon: string };

export function Pesan() {
  const { nomor = "" } = useParams();
  const kos = useData<Kos>("/api/kos");
  const kamar = useData<Kamar>(`/api/kamar/${nomor}`);

  return (
    <Halaman>
      {kos.keadaan === "siap" && kamar.keadaan === "siap" ? (
        <Langkah kamar={kamar.data} syarat={kos.data.pemesanan} />
      ) : kos.keadaan === "memuat" || kamar.keadaan === "memuat" ? (
        <p>Memuat kamar...</p>
      ) : (
        <p className={gaya.gagal} role="alert">
          Kamar tidak bisa dimuat. <Link to="/#kamar">Kembali ke daftar kamar</Link>
        </p>
      )}
    </Halaman>
  );
}

function Langkah({ kamar, syarat }: { kamar: Kamar; syarat: Kos["pemesanan"] }) {
  const [isian, setIsian] = useState<Isian>({
    tanggalMasuk: syarat.palingCepat,
    nama: "Sinta",
    telepon: "0800-0000-0000",
  });
  const [langkah, setLangkah] = useState<"isi" | "bayar" | "selesai">("isi");
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);

  if (langkah === "selesai") {
    return (
      <>
        <h1>Pesanan terkirim</h1>
        <p className={gaya.bagian}>
          Kamar {kamar.nomor} sekarang berstatus Dipesan. Pemilik akan menerima atau menolaknya.
        </p>
        <p className={gaya.nanti}>
          Ini contoh, jadi kamu bisa melihat sisi pemiliknya: <Link to="/masuk">Coba sebagai pemilik</Link>
        </p>
      </>
    );
  }

  if (kamar.status !== "tersedia") {
    return (
      <>
        <h1>Kamar {kamar.nomor} tidak tersedia</h1>
        <p className={gaya.bagian}>
          Kamar ini sudah {kamar.status === "terisi" ? "terisi" : "dipesan"}. <Link to="/#kamar">Pilih kamar lain</Link>
        </p>
      </>
    );
  }

  const ubah = (e: FormEvent<HTMLInputElement>) => {
    const { name, value } = e.currentTarget;
    setIsian((lama) => ({ ...lama, [name]: value }));
  };

  const bayar = async () => {
    setSibuk(true);
    setPesan("");
    const hasil = await kirim("/api/pesanan", { nomor: kamar.nomor, ...isian });
    setSibuk(false);
    if (hasil.ok) setLangkah("selesai");
    else setPesan(hasil.pesan);
  };

  return (
    <>
      <h1>Pesan kamar</h1>
      <div className={gaya.lembar}>
        <img className={gaya.fotoLembar} src={fotoKamar(kamar)} alt={`Foto contoh kamar ${kamar.tipe.nama}`} />
        <div className={gaya.judulLembar}>
          <Pelat nomor={kamar.nomor} />
          <h2>Tipe {kamar.tipe.nama}</h2>
        </div>
        <dl>
          <dt>Sewa sebulan</dt>
          <dd>{rupiah(kamar.tipe.harga)}</dd>
          {langkah === "bayar" && (
            <>
              <dt>Tanggal masuk</dt>
              <dd>{tanggal(isian.tanggalMasuk)}</dd>
              <dt>Nama</dt>
              <dd>{isian.nama}</dd>
            </>
          )}
        </dl>
        {langkah === "bayar" && (
          <div className={gaya.sobek}>
            <p>Uang muka</p>
            <p className={gaya.angka}>{rupiah(syarat.uangMuka)}</p>
            <p className={gaya.contohBayar}>CONTOH</p>
            <p className={gaya.keterangan}>Tidak ada uang yang berpindah. Uang muka memotong tagihan pertama.</p>
          </div>
        )}
      </div>

      {langkah === "isi" ? (
        <form
          className={gaya.bagian}
          onSubmit={(e) => {
            e.preventDefault();
            setLangkah("bayar");
          }}
        >
          <p className={gaya.keterangan}>Ini contoh. Jangan isi data asli.</p>
          <label>
            Tanggal masuk
            <input
              type="date"
              name="tanggalMasuk"
              value={isian.tanggalMasuk}
              min={syarat.palingCepat}
              max={syarat.palingLambat}
              onChange={ubah}
              required
            />
          </label>
          <label>
            Nama
            <input name="nama" value={isian.nama} maxLength={40} onChange={ubah} required />
          </label>
          <label>
            Nomor HP
            <input name="telepon" type="tel" value={isian.telepon} pattern="[0-9+\- ]{8,20}" maxLength={20} onChange={ubah} required />
          </label>
          <button className={gaya.utama}>Lanjut ke uang muka</button>
        </form>
      ) : (
        <div className={gaya.bagian}>
          {pesan && (
            <p className={gaya.gagal} role="alert">
              {pesan} <Link to="/#kamar">Kembali ke daftar kamar</Link>
            </p>
          )}
          <div className={gaya.tombol}>
            <button className={gaya.utama} disabled={sibuk} onClick={bayar}>
              Anggap sudah bayar
            </button>
            <button className={gaya.biasa} disabled={sibuk} onClick={() => setLangkah("isi")}>
              Ubah data
            </button>
          </div>
        </div>
      )}
    </>
  );
}
