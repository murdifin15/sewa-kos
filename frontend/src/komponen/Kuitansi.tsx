// Satu tagihan sebagai lembar kuitansi. Setelah dibayar diberi cap "Lunas".
import { useState } from "react";
import { kirim, type Tagihan } from "../data.ts";
import { bulan, NAMA_BAYAR, rupiah, tanggal, tanggalDari } from "../format.ts";
import akun from "../halaman/Akun.module.css";
import { Pelat } from "./Pelat.tsx";
import gaya from "./Tagihan.module.css";

type Cara = keyof typeof NAMA_BAYAR;

export function Kuitansi({ tagihan, dibayar }: { tagihan: Tagihan; dibayar: () => void }) {
  const [buka, setBuka] = useState(false);
  const [cara, setCara] = useState<Cara>("qris");
  const [baruLunas, setBaruLunas] = useState(false);
  const [gagal, setGagal] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const judul = `Tagihan ${bulan(tagihan.periode)}`;

  const bayar = async () => {
    setSibuk(true);
    setGagal("");
    const hasil = await kirim(`/api/penghuni/tagihan/${tagihan.id}/bayar`, { cara });
    setSibuk(false);
    if (!hasil.ok) return setGagal(hasil.pesan);
    setBuka(false);
    setBaruLunas(true);
    dibayar();
  };

  return (
    <article className={akun.lembar} aria-label={judul}>
      <div className={akun.judulLembar}>
        <Pelat nomor={tagihan.nomor} />
        <h3>{judul}</h3>
      </div>
      <p className={akun.angka}>{rupiah(tagihan.total)}</p>
      {tagihan.status === "lunas" ? (
        <p className={`${gaya.cap} ${baruLunas ? gaya.menempel : ""}`} role={baruLunas ? "status" : undefined}>
          Lunas
        </p>
      ) : (
        <p className={tagihan.status === "terlambat" ? gaya.terlambat : gaya.belum}>
          {tagihan.status === "terlambat" ? "Terlambat" : "Belum dibayar"}
        </p>
      )}
      <dl>
        <dt>Sewa</dt>
        <dd>{rupiah(tagihan.sewa)}</dd>
        <dt>Listrik {tagihan.kwh} kWh</dt>
        <dd>{rupiah(tagihan.listrik)}</dd>
        {tagihan.potonganUangMuka > 0 && (
          <>
            <dt>Potongan uang muka</dt>
            <dd>-{rupiah(tagihan.potonganUangMuka)}</dd>
          </>
        )}
        <dt>Jatuh tempo</dt>
        <dd>{tanggal(tagihan.jatuhTempo)}</dd>
        {tagihan.dibayarPada && tagihan.caraBayar && (
          <>
            <dt>Dibayar</dt>
            <dd>
              {tanggalDari(tagihan.dibayarPada)}, {NAMA_BAYAR[tagihan.caraBayar]}
            </dd>
          </>
        )}
      </dl>

      {tagihan.status !== "lunas" && (
        <div className={akun.sobek}>
          {!buka ? (
            <button className={akun.utama} onClick={() => setBuka(true)}>
              Bayar
            </button>
          ) : (
            <>
              <fieldset className={gaya.cara}>
                <legend>Cara bayar</legend>
                {(Object.keys(NAMA_BAYAR) as Cara[]).map((c) => (
                  <label key={c}>
                    <input type="radio" name={`cara-${tagihan.id}`} checked={cara === c} onChange={() => setCara(c)} />
                    {NAMA_BAYAR[c]}
                  </label>
                ))}
              </fieldset>
              <p className={akun.contohBayar}>CONTOH</p>
              <p className={akun.keterangan}>Tidak ada uang yang berpindah. Tidak ada kode atau nomor rekening.</p>
              {gagal && (
                <p className={akun.gagal} role="alert">
                  {gagal}
                </p>
              )}
              <div className={akun.tombol}>
                <button className={akun.utama} disabled={sibuk} onClick={bayar}>
                  Anggap sudah bayar
                </button>
                <button className={akun.biasa} disabled={sibuk} onClick={() => setBuka(false)}>
                  Batal
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </article>
  );
}
