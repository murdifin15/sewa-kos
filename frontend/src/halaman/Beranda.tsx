import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useData, type Kamar, type Kos } from "../data.ts";
import { Denah } from "../komponen/Denah.tsx";
import { MenuAkun } from "../komponen/MenuAkun.tsx";
import { RincianKamar } from "../komponen/RincianKamar.tsx";
import { NAMA_STATUS, rupiah } from "../format.ts";
import gaya from "./Beranda.module.css";

export function Beranda() {
  const { nomor } = useParams();
  const kos = useData<Kos>("/api/kos");
  const kamar = useData<Kamar[]>("/api/kamar");

  if (kos.keadaan === "gagal" || kamar.keadaan === "gagal") {
    const gagal = kos.keadaan === "gagal" ? kos : kamar.keadaan === "gagal" ? kamar : null;
    return (
      <main className={gaya.pesan}>
        <p role="alert">Daftar kamar gagal dimuat. Periksa koneksi, lalu coba lagi.</p>
        <button
          className={gaya.tombol}
          onClick={() => {
            gagal?.ulangi();
            if (kos.keadaan === "gagal" && kamar.keadaan === "gagal") kamar.ulangi();
          }}
        >
          Coba lagi
        </button>
      </main>
    );
  }
  if (kos.keadaan === "memuat" || kamar.keadaan === "memuat") {
    return <main className={gaya.pesan}>Memuat kamar...</main>;
  }

  return <Isi kos={kos.data} kamar={kamar.data} nomor={nomor} />;
}

function Isi({ kos, kamar, nomor }: { kos: Kos; kamar: Kamar[]; nomor?: string }) {
  const terpilih = kamar.find((k) => k.nomor === nomor);
  const [lantaiPilihan, setLantaiPilihan] = useState(terpilih?.lantai ?? 1);
  // Lantai kamar yang sedang dibuka selalu yang ditampilkan.
  const lantai = terpilih?.lantai ?? lantaiPilihan;
  const daftarLantai = [...new Set(kamar.map((k) => k.lantai))];
  const jumlahKosong = (l?: number) => kamar.filter((k) => k.status === "tersedia" && (!l || k.lantai === l)).length;
  const kosong = jumlahKosong();

  // Di HP, geser denah ke atas supaya kamar yang dipilih tidak tertutup lembar rincian.
  const denah = useRef<HTMLElement>(null);
  useEffect(() => {
    if (nomor && window.matchMedia("(max-width: 899px)").matches) {
      const halus = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      denah.current?.scrollIntoView({ behavior: halus ? "smooth" : "auto" });
    }
  }, [nomor]);

  return (
    <div className={`${gaya.halaman} ${nomor ? gaya.adaRincian : ""}`}>
      <header className={gaya.kepala}>
        <MenuAkun />
        <h1>{kos.nama}</h1>
        <p className={gaya.contoh}>Contoh kos untuk portofolio. Datanya karangan dan kembali ke awal tiap malam.</p>
        <p className={gaya.ringkas}>
          {kos.jenis}, {kosong} dari {kamar.length} kamar tersedia. Mulai <strong>{rupiah(kos.hargaMulai)}</strong> sebulan.
        </p>
      </header>

      <main className={gaya.utama}>
        <section ref={denah} className={gaya.bagianDenah} aria-labelledby="judul-denah">
          <div className={gaya.barisDenah}>
            <h2 id="judul-denah">Pilih kamar di denah</h2>
            <div className={gaya.lantai} role="group" aria-label="Pilih lantai">
              {daftarLantai.map((l) => (
                <LantaiTombol
                  key={l}
                  lantai={l}
                  kosong={jumlahKosong(l)}
                  aktif={l === lantai}
                  tertutup={!!nomor}
                  pilih={() => setLantaiPilihan(l)}
                />
              ))}
            </div>
          </div>
          <Denah
            ruangan={kamar.map((k) => ({
              nomor: k.nomor,
              lantai: k.lantai,
              ke: `/kamar/${k.nomor}`,
              keadaan: k.status,
              teks: NAMA_STATUS[k.status],
              label: `Kamar ${k.nomor}, ${k.tipe.nama}, ${rupiah(k.tipe.harga)} sebulan, ${NAMA_STATUS[k.status]}`,
            }))}
            lantai={lantai}
            terpilih={nomor}
          />
          <ul className={gaya.legenda}>
            {(["tersedia", "dipesan", "terisi"] as const).map((s) => (
              <li key={s}>
                <span className={`${gaya.contohWarna} ${gaya[s]}`} aria-hidden="true" />
                {NAMA_STATUS[s]}
              </li>
            ))}
          </ul>
        </section>

        <section className={gaya.keterangan}>
          <div>
            <h2>Fasilitas bersama</h2>
            <ul>
              {kos.fasilitas.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Aturan kos</h2>
            <ul>
              {kos.aturan.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Lokasi</h2>
            <p>{kos.alamat}</p>
            <ul>
              {kos.sekitar.map((s) => (
                <li key={s.tempat}>
                  {s.tempat}, {s.jarak}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      {nomor && <RincianKamar kamar={terpilih} nomor={nomor} />}
    </div>
  );
}

// Saat rincian terbuka, ganti lantai sekaligus menutup rincian.
function LantaiTombol({
  lantai,
  kosong,
  aktif,
  tertutup,
  pilih,
}: {
  lantai: number;
  kosong: number;
  aktif: boolean;
  tertutup: boolean;
  pilih: () => void;
}) {
  const pindah = useNavigate();
  return (
    <button
      aria-pressed={aktif}
      onClick={() => {
        pilih();
        if (tertutup) pindah("/");
      }}
    >
      Lantai {lantai} <small>{kosong} kosong</small>
    </button>
  );
}
