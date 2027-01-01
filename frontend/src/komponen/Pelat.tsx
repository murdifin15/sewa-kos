// Pelat nomor kamar, seperti yang terpasang di pintu.
import gaya from "./Pelat.module.css";

export function Pelat({ nomor }: { nomor: string }) {
  return (
    <span className={gaya.pelat}>
      <span className={gaya.tersembunyi}>Kamar </span>
      {nomor}
    </span>
  );
}
