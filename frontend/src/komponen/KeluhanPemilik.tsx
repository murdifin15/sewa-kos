// Keluhan di halaman pemilik: isi teknisi, lalu tandai selesai.
import { useState, type FormEvent } from "react";
import { kirim, useData, type Keluhan } from "../data.ts";
import { NAMA_JENIS, NAMA_KELUHAN, tanggalDari } from "../format.ts";
import akun from "../halaman/Akun.module.css";
import { Pelat } from "./Pelat.tsx";
import gaya from "./Keluhan.module.css";
import tabel from "./Tabel.module.css";

type Laporan = Keluhan & { nomor: string; nama: string };

export function KeluhanPemilik() {
  const muatan = useData<Laporan[]>("/api/pemilik/keluhan");

  return (
    <section aria-labelledby="judul-keluhan">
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
          {muatan.data.length > 0 && (
            <table className={tabel.tabel}>
              <thead>
                <tr>
                  <th scope="col">Kamar</th>
                  <th scope="col">Laporan</th>
                  <th scope="col">Status</th>
                  <th scope="col">Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {muatan.data.map((k) => (
                  <Baris key={k.id} laporan={k} selesai={muatan.segarkan} />
                ))}
              </tbody>
            </table>
          )}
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
    <tr>
      <td data-label="Kamar">
        <Pelat nomor={k.nomor} />
      </td>
      <td data-label="Laporan">
        <div>
          <strong>
            {NAMA_JENIS[k.jenis]}, {k.nama}
          </strong>
          <p className={gaya.isi}>{k.keterangan}</p>
          <small>
            Dilaporkan {tanggalDari(k.dibuatPada)}.{k.teknisi && ` Teknisi: ${k.teknisi}.`}
          </small>
        </div>
      </td>
      <td data-label="Status">
        <span className={gaya[k.status]}>{NAMA_KELUHAN[k.status]}</span>
      </td>
      <td data-label="Tindakan">
        <div>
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
            <button className={akun.biasa} disabled={sibuk} onClick={() => ubah({ status: "selesai" })}>
              Tandai selesai
            </button>
          )}
          {/* Di baris yang diubah, supaya terlihat tanpa menggulir. */}
          {berhasil && (
            <p className={gaya.berhasil} role="status">
              {berhasil}
            </p>
          )}
          {gagal && (
            <p className={akun.gagal} role="alert">
              {gagal}
            </p>
          )}
        </div>
      </td>
    </tr>
  );
}
