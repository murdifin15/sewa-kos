// Rincian satu kamar: lembar dari bawah di HP, laci samping di laptop.
import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router";
import type { Kamar } from "../data.ts";
import { NAMA_STATUS, rupiah } from "../format.ts";
import { fotoKamar } from "../foto/index.ts";
import { Denah, ruanganKamar } from "./Denah.tsx";
import gaya from "./RincianKamar.module.css";

export function RincianKamar({ kamar, nomor, semua }: { kamar?: Kamar; nomor: string; semua: Kamar[] }) {
  const judul = useRef<HTMLHeadingElement>(null);
  const pindah = useNavigate();

  useEffect(() => {
    judul.current?.focus({ preventScroll: true });
  }, [nomor]);

  useEffect(() => {
    const tutup = (e: KeyboardEvent) => {
      if (e.key === "Escape") pindah("/");
    };
    document.addEventListener("keydown", tutup);
    return () => document.removeEventListener("keydown", tutup);
  }, [pindah]);

  return (
    <aside className={gaya.lembar} aria-labelledby="judul-rincian">
      <div className={gaya.kepala}>
        <h2 id="judul-rincian" ref={judul} tabIndex={-1}>
          {kamar ? `Kamar ${kamar.nomor}, ${kamar.tipe.nama}` : "Kamar tidak ditemukan"}
        </h2>
        <Link className={gaya.tutup} to="/">Tutup</Link>
      </div>

      {kamar ? (
        <>
          <figure className={gaya.foto}>
            <img src={fotoKamar(kamar)} alt={`Foto contoh kamar ${kamar.tipe.nama}`} />
            <figcaption>Foto contoh</figcaption>
          </figure>
          <p className={gaya.harga}>
            {rupiah(kamar.tipe.harga)} <span>sebulan, belum termasuk listrik</span>
          </p>
          <p className={`${gaya.status} ${gaya[kamar.status]}`}>{NAMA_STATUS[kamar.status]}</p>
          <p className={gaya.ukuran}>Ukuran {kamar.tipe.ukuran}</p>
          <ul className={gaya.fasilitas}>
            {kamar.tipe.fasilitas.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <h3 className={gaya.letak}>Letak di lantai {kamar.lantai}</h3>
          <Denah ruangan={ruanganKamar(semua)} lantai={kamar.lantai} terpilih={nomor} />
          {kamar.status === "tersedia" ? (
            <Link className={gaya.pesan} to={`/pesan/${kamar.nomor}`}>
              Pesan kamar
            </Link>
          ) : (
            <p className={gaya.catatan}>
              Kamar ini sudah {kamar.status === "terisi" ? "terisi" : "dipesan"}. Pilih kamar yang masih tersedia di denah.
            </p>
          )}
        </>
      ) : (
        <p className={gaya.catatan}>Tidak ada kamar bernomor {nomor}. Pilih kamar dari daftar.</p>
      )}
    </aside>
  );
}
