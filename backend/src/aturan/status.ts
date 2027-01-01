// Status kamar tidak disimpan, tetapi dihitung, supaya tidak pernah bertentangan
// dengan data hunian dan pesanan.
export type StatusKamar = "tersedia" | "dipesan" | "terisi";

export function statusKamar(kamar: {
  /** Hunian yang belum berakhir, bila ada. */
  hunian: { kontrakDisetujui: boolean } | null;
  pesananAktif: boolean;
}): StatusKamar {
  if (kamar.hunian?.kontrakDisetujui) return "terisi";
  // Kontrak yang belum disetujui masih dianggap dipesan.
  if (kamar.hunian || kamar.pesananAktif) return "dipesan";
  return "tersedia";
}
