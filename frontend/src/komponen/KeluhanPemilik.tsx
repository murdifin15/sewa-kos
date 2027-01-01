// Keluhan di halaman pemilik: isi teknisi, lalu tandai selesai.
import { useState, type FormEvent } from "react";
import { kirim, useData, type Keluhan } from "../data.ts";
import { NAMA_JENIS, NAMA_KELUHAN, tanggalDari } from "../format.ts";
import akun from "../halaman/Akun.module.css";
import { Pelat } from "./Pelat.tsx";
import gaya from "./Keluhan.module.css";

type Laporan = Keluhan & { nomor: string; nama: string };

export function KeluhanPemilik() {
  const muatan = useData<Laporan[]>("/api/pemilik/keluhan");

  return (
    <section className={akun.sempit} aria-labelledby="judul-keluhan">
      <h1 id="judul-keluhan">Keluhan</h1>
      {muatan.keadaan === "memuat" && <p>Memuat keluhan...</p>}
      {muatan.keadaan === "gagal" && (
        <>
          <p className={akun.gagal} role="alert">Keluhan gagal dimuat.</p>
          <button className={akun.biasa} onClick={muatan.ulangi}>Coba lagi</button>
        </>
      )}
      {muatan.keadaan === "siap" && (
        <>
          {muatan.data.length === 0 && <p>Belum ada keluhan dari penghuni.</p>}
          <ul className={gaya.daftar}>
            {muatan.data.map((k) => (
              <Baris key={k.id} laporan={k} selesai={muatan.segarkan} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Baris({ laporan: k, selesai }: { laporan: Laporan; selesai: () => void }) {
  const [teknisi, setTeknisi] = useState("");
  const [berhasil, setBerhasil] = useState("");
  const [gagal, setGagal] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const ubah = async (isi: { status: "dikerjakan"; teknisi: string } | { status: "selesai" }) => {
    setSibuk(true);
    setGagal("");
    const hasil = await kirim(`/api/pemilik/keluhan/${k.id}`, isi);
    setSibuk(false);
    if (hasil.ok) setBerhasil(`Laporan kamar ${k.nomor} ditandai ${isi.status}.`);
    else setGagal(hasil.pesan);
    selesai();
  };

  const kerjakan = (e: FormEvent) => {
    e.preventDefault();
    ubah({ status: "dikerjakan", teknisi });
  };

  return (
    <li className={gaya.baris}>
      <div className={akun.judulLembar}>
        <Pelat nomor={k.nomor} />
        <p className={gaya.judul}>
          <strong>
            {NAMA_JENIS[k.jenis]}, {k.nama}
          </strong>
          <span className={gaya[k.status]}>{NAMA_KELUHAN[k.status]}</span>
        </p>
      </div>
      {/* Di baris yang diubah, supaya terlihat tanpa menggulir. */}
      {berhasil && (
        <p className={gaya.berhasil} role="status">
          {berhasil}
        </p>
      )}
      <p className={gaya.isi}>{k.keterangan}</p>
      <p className={gaya.rinci}>
        Dilaporkan {tanggalDari(k.dibuatPada)}.{k.teknisi && ` Teknisi: ${k.teknisi}.`}
      </p>
      {k.status === "baru" && (
        <form className={gaya.tindak} onSubmit={kerjakan}>
          <input
            value={teknisi}
            onChange={(e) => setTeknisi(e.target.value)}
            maxLength={40}
            required
            aria-label={`Nama teknisi untuk kamar ${k.nomor}`}
            placeholder="Nama teknisi"
          />
          <button className={akun.biasa} disabled={sibuk}>
            Kerjakan
          </button>
        </form>
      )}
      {k.status === "dikerjakan" && (
        <div className={gaya.tindak}>
          <button className={akun.biasa} disabled={sibuk} onClick={() => ubah({ status: "selesai" })}>
            Tandai selesai
          </button>
        </div>
      )}
      {gagal && (
        <p className={akun.gagal} role="alert">
          {gagal}
        </p>
      )}
    </li>
  );
}
