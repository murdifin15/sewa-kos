// Pesanan masuk: terima, tolak, atau buat PIN baru.
import { useEffect, useRef, useState } from "react";
import { kirim, useData } from "../data.ts";
import { rupiah, tanggal } from "../format.ts";
import { Pelat } from "../komponen/Pelat.tsx";
import tabel from "../komponen/Tabel.module.css";
import gaya from "./Akun.module.css";

type Pesanan = {
  id: number;
  nomor: string;
  nama: string;
  telepon: string;
  tanggalMasuk: string;
  uangMuka: number;
  status: "baru" | "diterima" | "ditolak";
};
type AkunBaru = { namaPengguna: string; pin: string };

export function PemilikPesanan() {
  const pesanan = useData<Pesanan[]>("/api/pemilik/pesanan");
  const [akun, setAkun] = useState<(AkunBaru & { nomor: string }) | null>(null);
  const [gagal, setGagal] = useState("");
  const [sibuk, setSibuk] = useState(false);

  // Hasilnya muncul di atas daftar, jadi digeser ke layar supaya PIN tidak terlewat.
  const hasilTindakan = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (akun || gagal) hasilTindakan.current?.scrollIntoView({ block: "nearest" });
  }, [akun, gagal]);

  if (pesanan.keadaan === "memuat") return <p>Memuat pesanan...</p>;
  if (pesanan.keadaan === "gagal") {
    return (
      <>
        <p className={gaya.gagal} role="alert">Data gagal dimuat.</p>
        <button className={gaya.biasa} onClick={() => window.location.reload()}>Coba lagi</button>
      </>
    );
  }

  const tindak = async (p: Pesanan, tindakan: "terima" | "tolak" | "pin") => {
    setSibuk(true);
    setGagal("");
    setAkun(null);
    const hasil = await kirim<AkunBaru | null>(`/api/pemilik/pesanan/${p.id}/${tindakan}`);
    setSibuk(false);
    if (!hasil.ok) setGagal(hasil.pesan);
    else if (hasil.data) setAkun({ ...hasil.data, nomor: p.nomor });
    pesanan.segarkan();
  };

  return (
    <section aria-labelledby="judul-pesanan">
      <h1 id="judul-pesanan">Pesanan</h1>
      <div ref={hasilTindakan} className={gaya.hasil}>
        {gagal && (
          <p className={gaya.gagal} role="alert">
            {gagal}
          </p>
        )}
        {akun && (
          <div className={gaya.akunBaru} role="status">
            <p>Akun penghuni kamar {akun.nomor}. Catat sekarang, PIN hanya ditampilkan sekali.</p>
            <dl>
              <dt>Nama pengguna</dt>
              <dd>{akun.namaPengguna}</dd>
              <dt>PIN</dt>
              <dd>{akun.pin}</dd>
            </dl>
            <p>Untuk mencoba sisi penghuni: tekan Keluar, lalu masuk dengan akun ini.</p>
          </div>
        )}
      </div>
      {pesanan.data.length === 0 && <p>Belum ada pesanan. Pesanan dari pencari kos muncul di sini.</p>}
      {pesanan.data.length > 0 && (
        <table className={tabel.tabel}>
          <thead>
            <tr>
              <th scope="col">Kamar</th>
              <th scope="col">Pemesan</th>
              <th scope="col">Tanggal masuk</th>
              <th scope="col">Uang muka</th>
              <th scope="col">Tindakan</th>
            </tr>
          </thead>
          <tbody>
            {pesanan.data.map((p) => (
              <tr key={p.id}>
                <td data-label="Kamar">
                  <Pelat nomor={p.nomor} />
                </td>
                <td data-label="Pemesan">
                  <div>
                    <strong>{p.nama}</strong>
                    <small>{p.telepon}</small>
                  </div>
                </td>
                <td data-label="Tanggal masuk">
                  <span>{tanggal(p.tanggalMasuk)}</span>
                </td>
                <td data-label="Uang muka">
                  <span>{rupiah(p.uangMuka)}</span>
                </td>
                <td data-label="Tindakan">
                  <div>
                    {p.status === "baru" && (
                      <div className={gaya.tombol}>
                        <button className={gaya.utama} disabled={sibuk} onClick={() => tindak(p, "terima")}>
                          Terima pesanan
                        </button>
                        <button className={gaya.biasa} disabled={sibuk} onClick={() => tindak(p, "tolak")}>
                          Tolak
                        </button>
                      </div>
                    )}
                    {p.status === "diterima" && (
                      <>
                        <p>Diterima. Menunggu penghuni menyetujui kontrak.</p>
                        <button className={gaya.biasa} disabled={sibuk} onClick={() => tindak(p, "pin")}>
                          Buat PIN baru
                        </button>
                      </>
                    )}
                    {p.status === "ditolak" && <p>Ditolak. Uang muka dikembalikan (simulasi).</p>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
