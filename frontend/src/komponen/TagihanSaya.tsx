// Bagian tagihan di halaman penghuni.
import { useData, type Tagihan } from "../data.ts";
import { bulan, tanggal } from "../format.ts";
import akun from "../halaman/Akun.module.css";
import { Kuitansi } from "./Kuitansi.tsx";
import gaya from "./Tagihan.module.css";

type Jawaban = {
  tagihan: Tagihan[];
  menunggu: { periode: string; terbit: string; menungguMeteran: boolean } | null;
};

export function TagihanSaya() {
  const muatan = useData<Jawaban>("/api/penghuni/tagihan");

  if (muatan.keadaan === "memuat") return <p className={akun.bagian}>Memuat tagihan...</p>;
  if (muatan.keadaan === "gagal") {
    return (
      <div className={akun.bagian}>
        <p className={akun.gagal} role="alert">Tagihan gagal dimuat.</p>
        <button className={akun.biasa} onClick={muatan.ulangi}>Coba lagi</button>
      </div>
    );
  }

  const { tagihan, menunggu } = muatan.data;
  return (
    <section aria-label="Tagihan">
      {tagihan.map(
        (t) =>
          t.pengingat && (
            <p key={t.id} className={gaya.pengingat}>
              {t.pengingat}
            </p>
          ),
      )}
      {tagihan.map((t) => (
        <Kuitansi key={t.id} tagihan={t} dibayar={muatan.segarkan} />
      ))}
      {menunggu && (
        <p className={gaya.menunggu}>
          {menunggu.menungguMeteran
            ? `Tagihan ${bulan(menunggu.periode)} menunggu pemilik mencatat meteran.`
            : `Tagihan ${bulan(menunggu.periode)} terbit ${tanggal(menunggu.terbit)}.`}
        </p>
      )}
    </section>
  );
}
