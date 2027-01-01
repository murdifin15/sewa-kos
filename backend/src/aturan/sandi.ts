// Sandi tidak pernah disimpan apa adanya, hanya hasil acak satu arah beserta garamnya.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const acak = promisify(scrypt) as (sandi: string, garam: Buffer, panjang: number) => Promise<Buffer>;
const PANJANG = 32;

export async function acakSandi(sandi: string): Promise<string> {
  const garam = randomBytes(16);
  const hasil = await acak(sandi, garam, PANJANG);
  return `${garam.toString("hex")}:${hasil.toString("hex")}`;
}

export async function cocokSandi(sandi: string, tersimpan: string): Promise<boolean> {
  const [garam, hasil] = tersimpan.split(":");
  if (!garam || !hasil) return false;
  const harapan = Buffer.from(hasil, "hex");
  if (harapan.length !== PANJANG) return false;
  return timingSafeEqual(await acak(sandi, Buffer.from(garam, "hex"), PANJANG), harapan);
}
