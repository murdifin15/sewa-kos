// Foto contoh. Sumbernya dicatat di SUMBER.md.
import type { Kamar } from "../data.ts";
import gedung from "./gedung.webp";
import nyaman2 from "./kamar-nyaman-2.webp";
import nyaman from "./kamar-nyaman.webp";
import standar from "./kamar-standar.webp";
import teras from "./teras.webp";

export const FOTO = { gedung, teras, utama: nyaman };

export function fotoKamar(kamar: Kamar): string {
  if (kamar.tipe.kode === "standar") return standar;
  return kamar.lantai === 1 ? nyaman : nyaman2;
}
