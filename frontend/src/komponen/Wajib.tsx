// Mengarahkan pengunjung ke tempat yang benar. Penjaga sebenarnya ada di server.
import type { ReactNode } from "react";
import { Link, Navigate } from "react-router";
import { halamanSaya, useSesi, type Pengguna } from "../sesi.tsx";

export function Wajib({ peran, children }: { peran: Pengguna["peran"]; children: ReactNode }) {
  const { pengguna } = useSesi();

  if (pengguna === undefined) return <p>Memuat...</p>;
  if (pengguna === null) return <Navigate to="/masuk" replace />;
  if (pengguna.peran !== peran) {
    return (
      <p>
        Halaman ini hanya untuk {peran === "pemilik" ? "pemilik kos" : "penghuni"}.{" "}
        <Link to={halamanSaya(pengguna)}>Buka halamanmu</Link>
      </p>
    );
  }
  return children;
}
