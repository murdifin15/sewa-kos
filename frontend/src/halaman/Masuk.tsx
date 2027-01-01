import { useState, type FormEvent } from "react";
import { Navigate } from "react-router";
import { kirim } from "../data.ts";
import { Halaman } from "../komponen/Halaman.tsx";
import { halamanSaya, useSesi, type Pengguna } from "../sesi.tsx";
import gaya from "./Akun.module.css";

export function Masuk() {
  const { pengguna, setPengguna } = useSesi();
  // Pesan gagal muncul di dekat tombol yang ditekan.
  const [gagal, setGagal] = useState<{ dari: "coba" | "form"; pesan: string } | null>(null);
  const [sibuk, setSibuk] = useState(false);

  // Yang sudah masuk langsung ke halamannya, termasuk setelah berhasil di sini.
  if (pengguna) return <Navigate to={halamanSaya(pengguna)} replace />;

  const proses = async (dari: "coba" | "form", alamat: string, isi: unknown) => {
    setSibuk(true);
    setGagal(null);
    const hasil = await kirim<Pengguna>(alamat, isi);
    setSibuk(false);
    if (hasil.ok) setPengguna(hasil.data);
    else setGagal({ dari, pesan: hasil.pesan });
  };

  const pesanGagal = (dari: "coba" | "form") =>
    gagal?.dari === dari && (
      <p className={gaya.gagal} role="alert">
        {gagal.pesan}
      </p>
    );

  const masuk = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void proses("form", "/api/masuk", Object.fromEntries(new FormData(e.currentTarget)));
  };

  return (
    <Halaman>
      <h1>Masuk</h1>

      <section className={gaya.bagian}>
        <h2>Coba tanpa sandi</h2>
        {pesanGagal("coba")}
        <button className={gaya.utama} disabled={sibuk} onClick={() => proses("coba", "/api/coba", { peran: "pemilik" })}>
          Coba sebagai pemilik
        </button>
        <p className={gaya.keterangan}>Melihat ringkasan seluruh kamar.</p>
        <button className={gaya.utama} disabled={sibuk} onClick={() => proses("coba", "/api/coba", { peran: "penghuni" })}>
          Coba sebagai penghuni
        </button>
        <p className={gaya.keterangan}>Melihat kamar milik Dimas, penghuni karangan.</p>
      </section>

      <form className={gaya.bagian} onSubmit={masuk}>
        <h2>Punya akun</h2>
        <p className={gaya.keterangan}>Ini contoh. Jangan isi data asli.</p>
        <label>
          Nama pengguna
          <input name="namaPengguna" autoComplete="username" autoCapitalize="none" maxLength={40} required />
        </label>
        <label>
          PIN
          <input name="sandi" type="password" autoComplete="current-password" maxLength={100} required />
        </label>
        {pesanGagal("form")}
        <button className={gaya.biasa} disabled={sibuk}>
          Masuk
        </button>
      </form>
    </Halaman>
  );
}
