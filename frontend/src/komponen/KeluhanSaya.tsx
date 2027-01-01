// Lapor kerusakan di halaman penghuni.
import { useState, type FormEvent } from "react";
import { kirim, useData, type Keluhan } from "../data.ts";
import { NAMA_JENIS, NAMA_KELUHAN, tanggalDari } from "../format.ts";
import akun from "../halaman/Akun.module.css";
import gaya from "./Keluhan.module.css";

export function KeluhanSaya() {
  const muatan = useData<Keluhan[]>("/api/penghuni/keluhan");
  const [buka, setBuka] = useState(false);
  const [jenis, setJenis] = useState<Keluhan["jenis"]>("listrik");
  const [keterangan, setKeterangan] = useState("");
  const [terkirim, setTerkirim] = useState(false);
  const [gagal, setGagal] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const lapor = async (e: FormEvent, segarkan: () => void) => {
    e.preventDefault();
    setSibuk(true);
    setGagal("");
    const hasil = await kirim("/api/penghuni/keluhan", { jenis, keterangan });
    setSibuk(false);
    if (!hasil.ok) return setGagal(hasil.pesan);
    setBuka(false);
    setKeterangan("");
    setTerkirim(true);
    segarkan();
  };

  return (
    <section className={akun.bagian} aria-labelledby="judul-keluhan">
      <h2 id="judul-keluhan">Keluhan</h2>
      {muatan.keadaan === "memuat" && <p>Memuat keluhan...</p>}
      {muatan.keadaan === "gagal" && (
        <>
          <p className={akun.gagal} role="alert">Keluhan gagal dimuat.</p>
          <button className={akun.biasa} onClick={muatan.ulangi}>Coba lagi</button>
        </>
      )}
      {muatan.keadaan === "siap" && (
        <>
          {terkirim && (
            <p className={gaya.berhasil} role="status">
              Laporan terkirim.
            </p>
          )}
          {buka ? (
            <form className={gaya.isian} onSubmit={(e) => lapor(e, muatan.segarkan)}>
              <p className={akun.keterangan}>Ini contoh. Jangan isi data asli.</p>
              <label>
                Yang rusak
                <select value={jenis} onChange={(e) => setJenis(e.target.value as Keluhan["jenis"])}>
                  {Object.entries(NAMA_JENIS).map(([nilai, nama]) => (
                    <option key={nilai} value={nilai}>
                      {nama}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Keterangan
                <textarea
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  maxLength={200}
                  rows={3}
                  required
                />
              </label>
              {gagal && (
                <p className={akun.gagal} role="alert">
                  {gagal}
                </p>
              )}
              <div className={akun.tombol}>
                <button className={akun.utama} disabled={sibuk}>
                  Kirim laporan
                </button>
                <button type="button" className={akun.biasa} disabled={sibuk} onClick={() => setBuka(false)}>
                  Batal
                </button>
              </div>
            </form>
          ) : (
            <button
              className={akun.biasa}
              onClick={() => {
                setBuka(true);
                setTerkirim(false);
              }}
            >
              Lapor kerusakan
            </button>
          )}
          {muatan.data.length === 0 && (
            <p className={gaya.kosong}>Belum ada keluhan. Kalau ada yang rusak, laporkan di sini.</p>
          )}
          <ul className={gaya.daftar}>
            {muatan.data.map((k) => (
              <li key={k.id} className={gaya.baris}>
                <p className={gaya.judul}>
                  <strong>{NAMA_JENIS[k.jenis]}</strong>
                  <span className={gaya[k.status]}>{NAMA_KELUHAN[k.status]}</span>
                </p>
                <p className={gaya.isi}>{k.keterangan}</p>
                <p className={gaya.rinci}>
                  Dilaporkan {tanggalDari(k.dibuatPada)}.{k.teknisi && ` Teknisi: ${k.teknisi}.`}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
