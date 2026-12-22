// Adegan 12, penutup: 11 meriam megah, NGGAK., tebakan di komentar, sebatang pohon, kartu FOLLOW, konfeti dari satu meriam.
import { ADEGAN, KATA } from "../data.js";
import { tembak } from "../meriam.js";
import { lerp, seg, smooth } from "../util.js";
import { getar, jalur } from "./alat.js";

const K = (re, a) => KATA.find(([s, d]) => d >= a && re.test(s))[1];
const mg = K(/^minggu/i, 131);
export const T12 = { mulai: ADEGAN[11][0], nggak: K(/^Nggak/, 129), tanya: K(/^Sekarang/, 130), kata: [mg - 0.05, K(/^MU/, 133) - 0.05, K(/^MU/, 133) + 0.55], gelembung: [131.4, 132.0, 132.75, 134.0, 134.8], pohon: K(/^Pohon/, 136) - 0.12, follow: K(/^Follow/i, 137) + 0.02, dadah: K(/^Dadah/i, 140), akhir: ADEGAN[11][1] };

export function buat(D) {
  const { stadion, stage, meriam } = D;
  const kran = jalur([[T12.mulai, [-5.6, 0.6, 3.4], [-0.6, 1.0, -1.6], 48], [T12.mulai + 2, [-3.6, 1.7, 8.6], [-0.2, 1.0, -1.2], 48], [T12.nggak, [0, 3.3, 13.2], [0, 1.2, -1.5], 54]]);
  const barisan = (o = {}) => meriam.forEach((m, i) => D.pasangMeriam(m, { pos: [(i - 5) * 1.08, 0, -Math.abs(i - 5) * 1.3], laras: 0.1, skala: i === 5 ? 1.5 : 1, ...o }));
  return (t) => {
    if (t < T12.pohon) { // 11 meriam berjejer, diam dan megah; tetap jadi latar NGGAK. dan komentar
      const k = kran(Math.min(t, T12.nggak)), u = Math.max(0, t - T12.nggak), g = getar(t, T12.nggak + 0.1, 0.06, 7);
      stadion.set(t, { heboh: t < T12.nggak ? 0.15 : 0.3, reaksi: [{ jenis: "tawa", mulai: T12.nggak + 0.2, lama: 4, asal: [0, -30] }] });
      stadion.fokus([0, 0, 0], { rad: 12, arah: 0 });
      barisan();
      stage.aim([k.p[0] + g[0] + 0.12 * u, k.p[1] + g[1], k.p[2] - 0.12 * u], k.at, { fov: k.fov, turun: 0.04 });
      return { focus: 12, range: 14, lembut: 40, bloom: 0.48, dark: 0.18 * seg(t, T12.nggak, T12.nggak + 0.3), whip: 0.6 * (1 - seg(t, T12.mulai, T12.mulai + 0.12)) };
    }
    if (t < T12.follow + 0.35) { // sebatang pohon biasa di titik tengah
      const u = t - T12.pohon;
      stadion.set(t, { heboh: 0.03, tamu: 0.03 });
      stadion.fokus([0, 0, 0], { rad: 5, arah: 0 });
      D.pohon.set(t, 1);
      stage.aim([0.7 - 0.1 * u, 1.0, 9.2 - 0.45 * u], [0, 1.65, 0], { fov: 38, turun: 0.12 });
      return { focus: 9.1 - 0.45 * u, range: 2.5, lembut: 14, bloom: 0.42, whip: 0.6 * (1 - seg(t, T12.pohon, T12.pohon + 0.12)) };
    }
    // ---- latar kartu FOLLOW: satu meriam, lalu konfeti
    const u = t - T12.dadah, k = seg(t, T12.follow, T12.akhir, smooth), g = getar(t, T12.dadah, 0.05, 6), M = meriam[5], letak = { pos: [0, 0, 0], ry: 0.42, laras: 0.55, skala: 1.35 };
    stadion.set(t, { heboh: u > 0 ? 0.8 : 0.3, reaksi: [{ jenis: "gol", mulai: T12.dadah + 0.2, lama: 5, asal: [0, 0] }] });
    stadion.fokus([0, 0, 0], { rad: 8, arah: 0 });
    D.pasangMeriam(M, letak);
    const p = M.moncong(), d = M.arah();
    M.apply({ ...letak, ...tembak(u, 0.7) });
    if (u < 0 && u > -1.6) D.percik.sumbu(t, M.ujungSumbu(), 3, 1.3);
    D.asap.tembak(u, p, d, { benih: 91, k: 0.9, umur: 2.4 });
    D.kilat(u, p, 1.1, d);
    D.konfeti(u, [p, [p[0] - 0.7, p[1] + 0.8, p[2] - 0.4], [p[0] + 0.7, p[1] + 1.2, p[2] + 0.3]]);
    stage.aim([-0.4 + g[0], 0.9 + g[1], lerp(8.6, 7.9, k)], [0.1, 1.7, 0], { fov: 44, turun: 0.42 });
    return { focus: 7.8, range: 3, lembut: 18, bloom: 0.5, whip: 0.5 * (1 - seg(t, T12.follow + 0.35, T12.follow + 0.45)) };
  };
}
