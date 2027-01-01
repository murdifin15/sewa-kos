// Pantauan pemilik: pemasukan, yang perlu ditindak, dan denah berisi status tagihan.
import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router";
import { useData, type Keadaan, type Pantauan } from "../data.ts";
import { bulan, NAMA_JENIS, rupiah, tanggal } from "../format.ts";
import { Denah } from "../komponen/Denah.tsx";
import { Pelat } from "../komponen/Pelat.tsx";
import akun from "./Akun.module.css";
import gaya from "./Pemilik.module.css";

const NAMA: Record<Keadaan, string> = {
  lunas: "Lunas",
  belum: "Belum bayar",
  terlambat: "Terlambat",
  terisi: "Terisi",
  dipesan: "Dipesan",
  kosong: "Kosong",
};

export function PemilikPantauan() {
  const muatan = useData<Pantauan>("/api/pemilik/pantauan");
  const [pilihan] = useSearchParams();

  if (muatan.keadaan === "memuat") return <p>Memuat pantauan...</p>;
  if (muatan.keadaan === "gagal") {
    return (
      <>
        <p className={akun.gagal} role="alert">Pantauan gagal dimuat.</p>
        <button className={akun.biasa} onClick={muatan.ulangi}>Coba lagi</button>
      </>
    );
  }

  const { kamar, pemasukan, terisi, perlu } = muatan.data;
  const terpilih = kamar.find((k) => k.nomor === pilihan.get("kamar"));
  const namaBulan = bulan(muatan.data.bulan).split(" ")[0];

  const tindakan = [
    ...perlu.terlambat.map((t) => ({
      kunci: `telat-${t.nomor}-${t.periode}`,
      nomor: t.nomor,
      ke: "/pemilik/tagihan",
      teks: `${t.nama} terlambat membayar ${rupiah(t.total)}`,
      mendesak: true,
    })),
    ...perlu.keluhan.map((k, i) => ({
      kunci: `keluhan-${i}`,
      nomor: k.nomor,
      ke: "/pemilik/keluhan",
      teks: `Keluhan baru: ${NAMA_JENIS[k.jenis]}`,
      mendesak: true,
    })),
    ...perlu.pesanan.map((p) => ({
      kunci: `pesanan-${p.nomor}`,
      nomor: p.nomor,
      ke: "/pemilik/pesanan",
      teks: `Pesanan baru dari ${p.nama}`,
      mendesak: false,
    })),
    ...perlu.meteran.map((m) => ({
      kunci: `meteran-${m.nomor}`,
      nomor: m.nomor,
      ke: "/pemilik/tagihan",
      teks: `Meteran ${bulan(m.periode)} belum dicatat`,
      mendesak: false,
    })),
  ];

  return (
    <>
      <h1>Pantauan</h1>
      <dl className={gaya.ringkasan}>
        <div>
          <dt>Masuk di {namaBulan}</dt>
          <dd>{rupiah(pemasukan.tagihan + pemasukan.uangMuka)}</dd>
          <dd className={gaya.rinci}>
            Tagihan {rupiah(pemasukan.tagihan)}, uang muka {rupiah(pemasukan.uangMuka)}
          </dd>
        </div>
        <div>
          <dt>Kamar terisi</dt>
          <dd>
            {terisi} dari {kamar.length}
          </dd>
        </div>
        <div>
          <dt>Perlu ditindak</dt>
          <dd>{tindakan.length}</dd>
        </div>
      </dl>

      <div className={gaya.pantauan}>
        <section className={gaya.perlu} aria-labelledby="judul-perlu">
          <h2 id="judul-perlu">Perlu ditindak</h2>
          {tindakan.length === 0 && <p>Tidak ada yang perlu ditindak.</p>}
          <ul>
            {tindakan.map((x) => (
              <li key={x.kunci}>
                <Link to={x.ke}>
                  <Pelat nomor={x.nomor} />
                  <span className={x.mendesak ? gaya.mendesak : undefined}>{x.teks}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={gaya.denah} aria-labelledby="judul-denah">
          <h2 id="judul-denah">Denah kamar</h2>
          <ul className={gaya.legenda}>
            {(Object.keys(NAMA) as Keadaan[]).map((k) => (
              <li key={k}>
                <span className={`${gaya.warna} ${gaya[k]}`} aria-hidden="true" />
                {NAMA[k]}
              </li>
            ))}
            <li>
              <span className={gaya.seru} aria-hidden="true">!</span>
              Keluhan baru
            </li>
          </ul>
          {[...new Set(kamar.map((k) => k.lantai))].map((lantai) => (
            <div key={lantai}>
              <h3>Lantai {lantai}</h3>
              <Denah
                lantai={lantai}
                terpilih={terpilih?.nomor}
                ganti
                ruangan={kamar.map((k) => ({
                  nomor: k.nomor,
                  lantai: k.lantai,
                  ke: `/pemilik?kamar=${k.nomor}`,
                  keadaan: k.keadaan,
                  teks: NAMA[k.keadaan],
                  label: `Kamar ${k.nomor}, ${k.nama ?? "tanpa penghuni"}, ${NAMA[k.keadaan]}${k.keluhanBaru ? ", ada keluhan baru" : ""}`,
                  tanda: k.keluhanBaru,
                }))}
              />
              {/* Tepat di bawah lantainya, supaya terlihat setelah kamar diketuk. */}
              {terpilih?.lantai === lantai && <Rincian kamar={terpilih} />}
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

function Rincian({ kamar: k }: { kamar: Pantauan["kamar"][number] }) {
  const lembar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    lembar.current?.scrollIntoView({ block: "nearest" });
  }, [k.nomor]);

  const t = k.tagihan;
  return (
    <div ref={lembar} className={`${akun.lembar} ${gaya.rincian}`} role="region" aria-label={`Rincian kamar ${k.nomor}`}>
      <div className={gaya.kepalaRincian}>
        <h3>
          Kamar {k.nomor}
          {k.nama && `, ${k.nama}`}
        </h3>
        <Link to="/pemilik" replace>
          Tutup
        </Link>
      </div>
      {k.keadaan === "kosong" && <p>Kamar ini kosong.</p>}
      {k.keadaan === "dipesan" && (
        <p>
          Sudah dipesan. <Link to="/pemilik/pesanan">Buka pesanan</Link>
        </p>
      )}
      {k.keadaan === "terisi" && <p>Belum ada tagihan.</p>}
      {t && (
        <p>
          Tagihan {bulan(t.periode)} {rupiah(t.total)},{" "}
          {t.status === "lunas" ? "sudah lunas" : `${t.status === "terlambat" ? "terlambat" : "belum dibayar"}, jatuh tempo ${tanggal(t.jatuhTempo)}`}
          . <Link to="/pemilik/tagihan">Buka tagihan</Link>
        </p>
      )}
      {k.keluhan > 0 && (
        <p>
          {k.keluhan} keluhan belum selesai. <Link to="/pemilik/keluhan">Buka keluhan</Link>
        </p>
      )}
    </div>
  );
}
