// Bagian meteran, tagihan, dan pengingat di halaman pemilik.
import { useState, type FormEvent } from "react";
import { kirim, useData, type Tagihan } from "../data.ts";
import { bulan, rupiah, tanggal } from "../format.ts";
import akun from "../halaman/Akun.module.css";
import { Pelat } from "./Pelat.tsx";
import gaya from "./Tagihan.module.css";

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
    <div className={akun.sempit}>
      <h1>Tagihan</h1>
      <section className={akun.bagian} aria-labelledby="judul-meteran">
        <h2 id="judul-meteran">Meteran listrik</h2>
        {meteran.length === 0 && <p>Belum ada penghuni yang perlu dicatat meterannya.</p>}
        <ul className={gaya.daftar}>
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
        </ul>
      </section>

      <section className={akun.bagian} aria-labelledby="judul-tagihan">
        <h2 id="judul-tagihan">Daftar tagihan</h2>
        <ul className={gaya.daftar}>
          {tagihan.map((t) => (
            <li key={t.id} className={gaya.baris}>
              <Pelat nomor={t.nomor} />
              <span className={gaya.siapa}>
                <strong>{t.nama}</strong>
                <span>{bulan(t.periode)}</span>
              </span>
              <span className={gaya.jumlah}>
                <strong>{rupiah(t.total)}</strong>
                <span className={t.status === "terlambat" ? gaya.terlambat : t.status === "lunas" ? gaya.lunas : gaya.belum}>
                  {NAMA[t.status]}
                </span>
              </span>
            </li>
          ))}
        </ul>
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
    <li className={gaya.meteran}>
      <div className={akun.judulLembar}>
        <Pelat nomor={m.nomor} />
        <h3>{m.nama}</h3>
      </div>
      {/* Di baris yang baru diisi, supaya terlihat tanpa menggulir. */}
      {baruDicatat && (
        <p className={gaya.berhasil} role="status">
          Meteran kamar {m.nomor} dicatat.
        </p>
      )}
      <p className={gaya.rinci}>
        Tagihan {bulan(m.periode)}, terbit {tanggal(m.terbit)}.{" "}
        {m.angka !== null
          ? `Meteran sudah dicatat: ${m.angka}.`
          : m.pertama
            ? "Tagihan pertama belum memakai listrik, jadi angka ini menjadi angka awal."
            : m.angkaSebelumnya !== null && `Angka sebelumnya ${m.angkaSebelumnya}.`}
      </p>
      {m.angka === null && (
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
      {gagal && (
        <p className={akun.gagal} role="alert">
          {gagal}
        </p>
      )}
    </li>
  );
}
