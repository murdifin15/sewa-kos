// Rincian satu kamar: lembar dari bawah di HP, panel samping di laptop.
import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router";
import type { Kamar } from "../data.ts";
import { NAMA_STATUS, rupiah } from "../format.ts";
import { GambarKamar } from "./GambarKamar.tsx";
import gaya from "./RincianKamar.module.css";

export function RincianKamar({ kamar, nomor }: { kamar?: Kamar; nomor: string }) {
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
          <p className={gaya.harga}>
            {rupiah(kamar.tipe.harga)} <span>sebulan, belum termasuk listrik</span>
          </p>
          <p className={`${gaya.status} ${gaya[kamar.status]}`}>{NAMA_STATUS[kamar.status]}</p>
          <GambarKamar tipe={kamar.tipe.kode} />
          <p className={gaya.ukuran}>Ukuran {kamar.tipe.ukuran}</p>
          <ul className={gaya.fasilitas}>
            {kamar.tipe.fasilitas.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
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
        <p className={gaya.catatan}>Tidak ada kamar bernomor {nomor}. Pilih kamar di denah.</p>
      )}
    </aside>
  );
}
