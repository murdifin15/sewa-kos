import { useState } from "react";
import { kirim, useData, type Kos } from "../data.ts";
import { rupiah, tanggal } from "../format.ts";
import { Halaman } from "../komponen/Halaman.tsx";
import { Pelat } from "../komponen/Pelat.tsx";
import { TagihanSaya } from "../komponen/TagihanSaya.tsx";
import { Wajib } from "../komponen/Wajib.tsx";
import { useSesi } from "../sesi.tsx";
import gaya from "./Akun.module.css";

type KamarSaya = {
  nomor: string;
  tipe: string;
  harga: number;
  ukuran: string;
  tanggalMasuk: string;
  uangMuka: number;
  kontrakDisetujuiPada: string | null;
};

export function Penghuni() {
  return (
    <Halaman>
      <Wajib peran="penghuni">
        <Isi />
      </Wajib>
    </Halaman>
  );
}

function Isi() {
  const { pengguna } = useSesi();
  const muatan = useData<{ kamar: KamarSaya | null }>("/api/penghuni/kamar");

  if (muatan.keadaan === "memuat") return <p>Memuat kamarmu...</p>;
  if (muatan.keadaan === "gagal") {
    return (
      <>
        <p className={gaya.gagal} role="alert">Data kamarmu gagal dimuat.</p>
        <button className={gaya.biasa} onClick={muatan.ulangi}>Coba lagi</button>
      </>
    );
  }

  const { kamar } = muatan.data;
  if (kamar && !kamar.kontrakDisetujuiPada) return <Kontrak kamar={kamar} selesai={muatan.segarkan} />;
  return (
    <>
      <h1>Halo, {pengguna?.nama}</h1>
      {kamar ? (
        <>
          <TagihanSaya />
          <section className={gaya.bagian} aria-labelledby="judul-kamar">
            <h2 id="judul-kamar">Kamar saya</h2>
            <div className={`${gaya.lembar} ${gaya.penuh}`}>
              <div className={gaya.judulLembar}>
                <Pelat nomor={kamar.nomor} />
                <h3>Tipe {kamar.tipe}</h3>
              </div>
              <dl>
                <dt>Sewa sebulan</dt>
                <dd>{rupiah(kamar.harga)}</dd>
                <dt>Ukuran</dt>
                <dd>{kamar.ukuran}</dd>
                <dt>Tanggal masuk</dt>
                <dd>{tanggal(kamar.tanggalMasuk)}</dd>
              </dl>
            </div>
          </section>
        </>
      ) : (
        <p className={gaya.bagian}>Kamu belum menempati kamar.</p>
      )}
      <p className={gaya.nanti}>Lapor kerusakan belum dibuat. Itu tahap berikutnya.</p>
    </>
  );
}

// Persetujuan di layar. Bukan tanda tangan elektronik yang mengikat hukum.
function Kontrak({ kamar, selesai }: { kamar: KamarSaya; selesai: () => void }) {
  const { pengguna } = useSesi();
  const kos = useData<Kos>("/api/kos");
  const [sudahBaca, setSudahBaca] = useState(false);
  const [gagal, setGagal] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const setujui = async () => {
    setSibuk(true);
    setGagal("");
    const hasil = await kirim("/api/penghuni/kontrak");
    setSibuk(false);
    if (hasil.ok) selesai();
    else setGagal(hasil.pesan);
  };

  return (
    <>
      <h1>Kontrak sewa</h1>
      <div className={gaya.lembar}>
        <div className={gaya.judulLembar}>
          <Pelat nomor={kamar.nomor} />
          <h2>Tipe {kamar.tipe}</h2>
        </div>
        <dl>
          <dt>Penghuni</dt>
          <dd>{pengguna?.nama}</dd>
          <dt>Tanggal masuk</dt>
          <dd>{tanggal(kamar.tanggalMasuk)}</dd>
          <dt>Sewa sebulan</dt>
          <dd>{rupiah(kamar.harga)}</dd>
          <dt>Uang muka dibayar</dt>
          <dd>{rupiah(kamar.uangMuka)}</dd>
        </dl>
        <div className={gaya.sobek}>
          <p>Uang muka memotong tagihan pertama. Listrik dibayar sesuai meteran.</p>
          {kos.keadaan === "siap" && (
            <ul>
              {kos.data.aturan.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          )}
          <p className={gaya.keterangan}>
            Ini contoh. Persetujuan di layar, bukan tanda tangan elektronik yang mengikat hukum.
          </p>
        </div>
      </div>
      <div className={gaya.bagian}>
        <label className={gaya.centang}>
          <input type="checkbox" checked={sudahBaca} onChange={(e) => setSudahBaca(e.target.checked)} />
          Saya sudah membaca kontrak ini
        </label>
        {gagal && (
          <p className={gaya.gagal} role="alert">
            {gagal}
          </p>
        )}
        <button className={gaya.utama} disabled={!sudahBaca || sibuk} onClick={setujui}>
          Setujui kontrak
        </button>
      </div>
    </>
  );
}

