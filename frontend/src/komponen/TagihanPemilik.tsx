// Bagian meteran, tagihan, dan pengingat di halaman pemilik.
import { useState, type FormEvent } from "react";
import { kirim, useData, type Tagihan } from "../data.ts";
import { bulan, rupiah, tanggal } from "../format.ts";
import akun from "../halaman/Akun.module.css";
import { Pelat } from "./Pelat.tsx";
import gaya from "./Tagihan.module.css";
import tabel from "./Tabel.module.css";

type Meteran = {
  nomor: string;
  nama: string;
  periode: string;
  pertama: boolean;
  terbit: string;
  angkaSebelumnya: number | null;
  angka: number | null;
};

const NAMA = { belum: "Belum dibayar", lunas: "Lunas", terlambat: "Terlambat" };

export function TagihanPemilik() {
  const muatan = useData<{ tagihan: Tagihan[]; meteran: Meteran[] }>("/api/pemilik/tagihan");
  const [dicatat, setDicatat] = useState("");

  if (muatan.keadaan === "memuat") return <p className={akun.bagian}>Memuat tagihan...</p>;
  if (muatan.keadaan === "gagal") {
    return (
      <div className={akun.bagian}>
        <p className={akun.gagal} role="alert">Tagihan gagal dimuat.</p>
        <button className={akun.biasa} onClick={muatan.ulangi}>Coba lagi</button>
      </div>
    );
  }

  const { tagihan, meteran } = muatan.data;
  const pengingat = tagihan.filter((t) => t.pengingat);
  return (
    <div>
      <h1>Tagihan</h1>
      <section className={akun.bagian} aria-labelledby="judul-meteran">
        <h2 id="judul-meteran">Meteran listrik</h2>
        {meteran.length === 0 && <p>Belum ada penghuni yang perlu dicatat meterannya.</p>}
        {meteran.length > 0 && (
          <table className={tabel.tabel}>
            <thead>
              <tr>
                <th scope="col">Kamar</th>
                <th scope="col">Tagihan</th>
                <th scope="col">Angka sebelumnya</th>
                <th scope="col">Angka bulan ini</th>
              </tr>
            </thead>
            <tbody>
              {meteran.map((m) => (
                <BarisMeteran
                  key={`${m.nomor}-${m.periode}`}
                  meteran={m}
                  baruDicatat={dicatat === m.nomor}
                  selesai={() => {
                    setDicatat(m.nomor);
                    muatan.segarkan();
                  }}
                />
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className={akun.bagian} aria-labelledby="judul-tagihan">
        <h2 id="judul-tagihan">Daftar tagihan</h2>
        <table className={tabel.tabel}>
          <thead>
            <tr>
              <th scope="col">Kamar</th>
              <th scope="col">Penghuni</th>
              <th scope="col">Periode</th>
              <th scope="col">Jumlah</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {tagihan.map((t) => (
              <tr key={t.id}>
                <td data-label="Kamar">
                  <Pelat nomor={t.nomor} />
                </td>
                <td data-label="Penghuni">
                  <strong>{t.nama}</strong>
                </td>
                <td data-label="Periode">
                  <span>{bulan(t.periode)}</span>
                </td>
                <td data-label="Jumlah">
                  <strong>{rupiah(t.total)}</strong>
                </td>
                <td data-label="Status">
                  <span className={t.status === "terlambat" ? gaya.terlambat : t.status === "lunas" ? gaya.lunas : gaya.belum}>
                    {NAMA[t.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={akun.bagian} aria-labelledby="judul-pengingat">
        <h2 id="judul-pengingat">Pengingat WhatsApp</h2>
        <p className={akun.keterangan}>Contoh isi pesan. Tidak ada yang benar-benar dikirim.</p>
        {pengingat.length === 0 && <p>Belum ada pengingat. Pesan muncul tiga hari sebelum jatuh tempo.</p>}
        {pengingat.map((t) => (
          <p key={t.id} className={gaya.pengingat}>
            {t.pengingat}
          </p>
        ))}
      </section>
    </div>
  );
}

type Baris = { meteran: Meteran; baruDicatat: boolean; selesai: () => void };

function BarisMeteran({ meteran: m, baruDicatat, selesai }: Baris) {
  const [angka, setAngka] = useState("");
  const [gagal, setGagal] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const catat = async (e: FormEvent) => {
    e.preventDefault();
    setSibuk(true);
    setGagal("");
    const hasil = await kirim("/api/pemilik/meteran", { nomor: m.nomor, periode: m.periode, angka: Number(angka) });
    setSibuk(false);
    if (hasil.ok) selesai();
    else setGagal(hasil.pesan);
  };

  return (
    <tr>
      <td data-label="Kamar">
        <div>
          <Pelat nomor={m.nomor} />
          <small>{m.nama}</small>
        </div>
      </td>
      <td data-label="Tagihan">
        <div>
          {bulan(m.periode)}
          <small>Terbit {tanggal(m.terbit)}</small>
        </div>
      </td>
      <td data-label="Angka sebelumnya">
        <span>
          {m.pertama ? "Tagihan pertama belum memakai listrik, jadi angka ini menjadi angka awal." : (m.angkaSebelumnya ?? "-")}
        </span>
      </td>
      <td data-label="Angka bulan ini">
        <div>
          {m.angka !== null ? (
            <span>Meteran sudah dicatat: {m.angka}.</span>
          ) : (
            <form className={gaya.isian} onSubmit={catat}>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={999999}
                required
                value={angka}
                onChange={(e) => setAngka(e.target.value)}
                aria-label={`Angka meteran kamar ${m.nomor}`}
                placeholder="Angka meteran"
              />
              <button className={akun.biasa} disabled={sibuk}>
                Catat meteran
              </button>
            </form>
          )}
          {/* Di baris yang baru diisi, supaya terlihat tanpa menggulir. */}
          {baruDicatat && (
            <p className={gaya.berhasil} role="status">
              Meteran kamar {m.nomor} dicatat.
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
