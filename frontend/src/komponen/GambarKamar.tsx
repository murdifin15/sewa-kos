// Gambar isi kamar dilihat dari atas, buatan sendiri, satu untuk tiap tipe.
import gaya from "./GambarKamar.module.css";

export function GambarKamar({ tipe }: { tipe: string }) {
  const nyaman = tipe === "nyaman";
  const lebar = nyaman ? 320 : 240;

  return (
    <svg
      className={gaya.gambar}
      viewBox={`0 0 ${lebar} 240`}
      role="img"
      aria-label={
        nyaman
          ? "Tata letak kamar: kasur, meja, lemari, AC, dan kamar mandi di dalam"
          : "Tata letak kamar: kasur, meja, lemari, dan kipas angin"
      }
    >
      <rect className={gaya.dinding} x="4" y="4" width={lebar - 8} height="232" />
      {/* Jendela di dinding atas, pintu di dinding bawah */}
      <line className={gaya.jendela} x1="80" y1="4" x2="160" y2="4" />
      <line className={gaya.bukaan} x1="96" y1="236" x2="146" y2="236" />
      <path className={gaya.pintu} d="M96 236 V188 A48 48 0 0 1 144 236" />

      <Benda x={12} y={20} w={84} h={132} nama="Kasur" />
      <rect className={gaya.bantal} x="26" y="28" width="56" height="24" rx="6" />
      <Benda x={170} y={14} w={60} h={40} nama="Meja" />
      <Benda x={12} y={176} w={56} h={52} nama="Lemari" />

      {nyaman ? (
        <>
          <rect className={gaya.alat} x="104" y="10" width="56" height="14" rx="4" />
          <text className={gaya.label} x="132" y="40">AC</text>
          <rect className={gaya.basah} x="212" y="120" width="104" height="112" />
          <ellipse className={gaya.benda} cx="288" cy="206" rx="14" ry="18" />
          <text className={gaya.label} x="264" y="150">Kamar</text>
          <text className={gaya.label} x="264" y="168">mandi</text>
        </>
      ) : (
        <>
          <circle className={gaya.alat} cx="200" cy="196" r="18" />
          <text className={gaya.label} x="200" y="229">Kipas</text>
        </>
      )}
    </svg>
  );
}

function Benda({ x, y, w, h, nama }: { x: number; y: number; w: number; h: number; nama: string }) {
  return (
    <g>
      <rect className={gaya.benda} x={x} y={y} width={w} height={h} rx="5" />
      <text className={gaya.label} x={x + w / 2} y={y + h / 2 + 9}>{nama}</text>
    </g>
  );
}
