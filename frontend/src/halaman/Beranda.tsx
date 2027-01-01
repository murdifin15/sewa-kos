import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { useData, type Kamar, type Kos } from "../data.ts";
import { FOTO, fotoKamar } from "../foto/index.ts";
import { Denah, ruanganKamar } from "../komponen/Denah.tsx";
import { RincianKamar } from "../komponen/RincianKamar.tsx";
import { Atas, Kaki } from "../komponen/Situs.tsx";
import { rupiah } from "../format.ts";
import gaya from "./Beranda.module.css";

export function Beranda() {
  const { nomor } = useParams();
  const kos = useData<Kos>("/api/kos");
  const kamar = useData<Kamar[]>("/api/kamar");

  if (kos.keadaan === "gagal" || kamar.keadaan === "gagal") {
    const gagal = kos.keadaan === "gagal" ? kos : kamar.keadaan === "gagal" ? kamar : null;
    return (
      <>
        <Atas />
        <main className={gaya.pesan}>
          <p role="alert">Daftar kamar gagal dimuat. Periksa koneksi, lalu coba lagi.</p>
          <button
            className={gaya.tombolPolos}
            onClick={() => {
              gagal?.ulangi();
              if (kos.keadaan === "gagal" && kamar.keadaan === "gagal") kamar.ulangi();
            }}
          >
            Coba lagi
          </button>
        </main>
      </>
    );
  }
  if (kos.keadaan === "memuat" || kamar.keadaan === "memuat") {
    return (
      <>
        <Atas />
        <main className={gaya.pesan}>Memuat kamar...</main>
      </>
    );
  }

  return <Isi kos={kos.data} kamar={kamar.data} nomor={nomor} />;
}

const LANGKAH = (uangMuka: number) => [
  ["Pilih kamar", "Lihat foto, harga, dan letaknya. Isi nama dan tanggal masuk."],
  ["Bayar uang muka", `${rupiah(uangMuka)}, memotong tagihan pertama.`],
  ["Terima akunmu", "Setelah pemilik menerima, setujui kontrak. Tagihan dan laporan kerusakan lewat halamanmu."],
];

function Isi({ kos, kamar, nomor }: { kos: Kos; kamar: Kamar[]; nomor?: string }) {
  const terpilih = kamar.find((k) => k.nomor === nomor);
  const [saring, setSaring] = useState("");
  const daftarLantai = [...new Set(kamar.map((k) => k.lantai))];
  const kosong = kamar.filter((k) => k.status === "tersedia");
  const tipe = [...new Map(kamar.map((k) => [k.tipe.kode, k.tipe])).values()];
  const tampil = saring ? kosong.filter((k) => k.tipe.kode === saring) : kosong;
  const kampus = kos.sekitar.find((s) => s.tempat === "Kampus");

  // Menu atas menunjuk ke bagian halaman; isinya baru ada setelah data dimuat.
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);

  return (
    <>
      <Atas />

      <main>
        <section className={`${gaya.isi} ${gaya.pembuka}`}>
          <div>
            <h1>Temukan kamar yang pas.</h1>
            <p className={gaya.ringkas}>
              {kos.jenis} di Jalan Kenari. Harga jelas, pesan dari HP, dan tagihan bisa dilihat kapan saja.
            </p>
            <div className={gaya.deretTombol}>
              <Link className={gaya.tombol} to="/#kamar">Lihat kamar tersedia</Link>
              <Link className={gaya.tombolPolos} to="/#lokasi">Lihat lokasi</Link>
            </div>
            <ul className={gaya.angka}>
              <li>
                <b>{kamar.length}</b> kamar, {tipe.length} tipe
              </li>
              <li>
                <b>{kosong.length}</b> masih tersedia
              </li>
              {kampus && (
                <li>
                  <b>{kampus.jarak.replace(" jalan kaki", "")}</b> jalan kaki ke kampus
                </li>
              )}
            </ul>
          </div>
          <img className={gaya.utama} src={FOTO.utama} alt="Foto contoh kamar kos" />
        </section>

        <section id="fasilitas" className={`${gaya.isi} ${gaya.deret}`} aria-labelledby="judul-fasilitas">
          <img src={FOTO.gedung} alt="Foto contoh gedung kos" />
          <img src={FOTO.teras} alt="Foto contoh teras bersama" />
          <div className={gaya.kartu}>
            <h2 id="judul-fasilitas">Fasilitas bersama</h2>
            <ul>
              {kos.fasilitas.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="kamar" className={`${gaya.isi} ${gaya.bagian}`} aria-labelledby="judul-kamar">
          <h2 id="judul-kamar" className={gaya.judul}>
            Kamar tersedia
          </h2>
          <p className={gaya.sub}>Harga sewa belum termasuk listrik, yang dihitung sesuai meteran.</p>
          <div className={gaya.saring} role="group" aria-label="Saring tipe kamar">
            {[{ kode: "", nama: "Semua kamar" }, ...tipe].map((t) => (
              <button key={t.kode} aria-pressed={saring === t.kode} onClick={() => setSaring(t.kode)}>
                {t.nama}
              </button>
            ))}
          </div>

          {tampil.length === 0 ? (
            <p className={gaya.habis}>
              {kosong.length === 0 ? "Semua kamar sedang terisi." : "Tipe ini sudah terisi semua. Coba tipe lain."}
            </p>
          ) : (
            <ul className={gaya.daftar}>
              {tampil.map((k) => (
                <li key={k.nomor}>
                  <img src={fotoKamar(k)} alt={`Foto contoh kamar ${k.tipe.nama}`} loading="lazy" />
                  <div className={gaya.nama}>
                    <h3>
                      <Link to={`/kamar/${k.nomor}`}>
                        Kamar {k.nomor}, {k.tipe.nama}
                      </Link>
                    </h3>
                    <p>
                      Lantai {k.lantai}, ukuran {k.tipe.ukuran}.
                    </p>
                    <Link className={gaya.rincian} to={`/kamar/${k.nomor}`} aria-label={`Rincian dan letak kamar ${k.nomor}`}>
                      Rincian dan letaknya
                    </Link>
                  </div>
                  <ul className={gaya.fas}>
                    {k.tipe.fasilitas.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  <div className={gaya.aksi}>
                    <p>
                      <b>{rupiah(k.tipe.harga)}</b> sebulan
                    </p>
                    <Link className={gaya.tombol} to={`/pesan/${k.nomor}`} aria-label={`Pesan kamar ${k.nomor}`}>
                      Pesan
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <details className={gaya.denah}>
            <summary>Lihat denah semua kamar</summary>
            <div>
              {daftarLantai.map((l) => (
                <div key={l}>
                  <h3>Lantai {l}</h3>
                  <Denah ruangan={ruanganKamar(kamar)} lantai={l} terpilih={nomor} />
                </div>
              ))}
            </div>
          </details>
        </section>

        <section className={`${gaya.isi} ${gaya.bagian}`} aria-labelledby="judul-cara">
          <h2 id="judul-cara" className={gaya.tersembunyi}>
            Cara memesan
          </h2>
          <ol className={gaya.cara}>
            {LANGKAH(kos.pemesanan.uangMuka).map(([judul, isi], i) => (
              <li key={judul}>
                <span>{i + 1}</span>
                <h3>{judul}</h3>
                <p>{isi}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className={`${gaya.isi} ${gaya.bagian} ${gaya.keterangan}`}>
          <section>
            <h2>Aturan kos</h2>
            <ul>
              {kos.aturan.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </section>
          <section id="lokasi">
            <h2>Lokasi</h2>
            <ul>
              <li>{kos.alamat}</li>
              {kos.sekitar.map((s) => (
                <li key={s.tempat}>
                  {s.tempat}, {s.jarak}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>

      <Kaki />
      {nomor && (
        <>
          <Link className={gaya.tirai} to="/" aria-hidden="true" tabIndex={-1} />
          <RincianKamar kamar={terpilih} nomor={nomor} semua={kamar} />
        </>
      )}
    </>
  );
}
