// Denah satu lantai. Tiap kamar adalah tautan, jadi bisa dipilih dengan keyboard.
import { Link } from "react-router";
import type { Kamar } from "../data.ts";
import { NAMA_STATUS, rupiah } from "../format.ts";
import gaya from "./Denah.module.css";

const LEBAR = 94;
const TINGGI = 112;

/** Tiga kamar di atas lorong, tiga di bawahnya. */
function posisi(urutan: number) {
  return { x: 8 + (urutan % 3) * 97, y: urutan < 3 ? 8 : 180 };
}

export function Denah({ kamar, lantai, terpilih }: { kamar: Kamar[]; lantai: number; terpilih?: string }) {
  const diLantai = kamar.filter((k) => k.lantai === lantai);

  return (
    <svg className={gaya.denah} viewBox="0 0 400 300" role="group" aria-label={`Denah lantai ${lantai}`}>
      <defs>
        <pattern id="arsir" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="var(--semen)" />
          <rect width="2.5" height="8" fill="#465756" />
        </pattern>
      </defs>

      <rect className={gaya.lantai} x="4" y="4" width="296" height="292" />
      <text className={gaya.label} x="118" y="155">Lorong</text>
      {/* Tangga di ujung lorong */}
      <g className={gaya.tangga} aria-hidden="true">
        {[232, 242, 252, 262, 272, 282].map((x) => (
          <line key={x} x1={x} y1="128" x2={x} y2="172" />
        ))}
      </g>

      {lantai === 1 ? (
        <>
          <Ruang x={308} y={4} tinggi={142} nama="Dapur" />
          <Ruang x={308} y={154} tinggi={142} nama="Parkir" putus />
        </>
      ) : (
        <Ruang x={308} y={4} tinggi={292} nama="Jemuran" putus />
      )}

      {diLantai.map((k, i) => {
        const { x, y } = posisi(i);
        const pintuY = i < 3 ? y + TINGGI : y;
        return (
          <Link
            key={k.nomor}
            to={`/kamar/${k.nomor}`}
            className={`${gaya.kamar} ${gaya[k.status]}`}
            aria-current={terpilih === k.nomor ? "true" : undefined}
            aria-label={`Kamar ${k.nomor}, ${k.tipe.nama}, ${rupiah(k.tipe.harga)} sebulan, ${NAMA_STATUS[k.status]}`}
          >
            <rect className={gaya.bidang} x={x} y={y} width={LEBAR} height={TINGGI} />
            <line className={gaya.pintu} x1={x + 32} y1={pintuY} x2={x + 62} y2={pintuY} />
            <rect className={gaya.pelat} x={x + 22} y={y + 27} width="50" height="34" rx="6" />
            <circle className={gaya.sekrup} cx={x + 28} cy={y + 44} r="1.8" />
            <circle className={gaya.sekrup} cx={x + 66} cy={y + 44} r="1.8" />
            <text className={gaya.nomor} x={x + 47} y={y + 51}>{k.nomor}</text>
            <text className={gaya.status} x={x + 47} y={y + 84}>{NAMA_STATUS[k.status]}</text>
            <rect className={gaya.bingkai} x={x + 3} y={y + 3} width={LEBAR - 6} height={TINGGI - 6} />
          </Link>
        );
      })}
    </svg>
  );
}

function Ruang({ x, y, tinggi, nama, putus }: { x: number; y: number; tinggi: number; nama: string; putus?: boolean }) {
  return (
    <g aria-hidden="true">
      <rect className={putus ? gaya.terbuka : gaya.lantai} x={x} y={y} width="88" height={tinggi} />
      <text className={gaya.label} x={x + 44} y={y + tinggi / 2 + 5}>{nama}</text>
    </g>
  );
}
