// Adegan 7: pemain MU marah ke meriam yang diam, empat kartu kuning, nomor 8 meledak (kartun) lalu gosong.
import { ADEGAN, KATA } from "../data.js";
import { muka, pose, TURUN_L, TURUN_R } from "../masfans.js";
import { GERAK } from "../pemain.js";
import { clamp, lerp, outBack, rng, seg, smooth } from "../util.js";
import { getar } from "./alat.js";

const w = (i) => KATA[i][1];
export const T7 = { mulai: ADEGAN[6][0], wasit: w(115) - 0.12, kartu: [0, 0.42, 0.84, 1.26].map((d) => w(115) + 0.05 + d), hening: 77.6, dekat: w(120) - 0.1, bruno: w(122) - 0.16, puff: w(124) + 0.02, akhir: ADEGAN[6][1] };

export function buat(D) {
  const { stadion, stage, meriam, pemain } = D, M = meriam[6], C = { pos: [1.25, 0, 0.35], ry: -0.95, laras: 0.08 };
  return (t) => {
    if (t < T7.wasit) { // berteriak dan menunjuk-nunjuk; meriamnya diam
      const u = t - T7.mulai;
      stadion.set(t, { heboh: 0.3, reaksi: [{ jenis: "tawa", mulai: T7.mulai - 1, lama: 4, asal: [0, -30] }] });
      stadion.fokus([0, 0, 0], { rad: 5, arah: 0 });
      D.pasangMeriam(M, C);
      [["bruno", -0.72, 0.75, 0.75], ["bek", -1.35, -0.3, 0.95], ["botak", -0.45, -0.75, 0.55], ["sayap", -1.75, 0.95, 1.05]].forEach(([n, x, z, ry], i) => D.pasangPemain(pemain[n], GERAK.tunjuk(t, i * 1.7), { pos: [x, 0, z], ry }));
      stage.aim([0.35 - 0.25 * u, 0.65, 6.3 - 0.35 * u], [-0.1, 0.92, 0], { fov: 40, turun: 0.24 });
      return { focus: 6 - 0.35 * u, range: 2.8, lembut: 11, bloom: 0.42, whip: 0.8 * (1 - seg(t, T7.mulai, T7.mulai + 0.14)) };
    }
    if (t < T7.hening) { // wasit mengeluarkan kartu satu per satu
      const i = T7.kartu.filter((s) => s <= t + 0.2).length - 1, u = t - (T7.kartu[Math.max(0, i)] - 0.2), k = i < 0 ? 0 : i === 3 && u > 0.2 ? 1 : outBack(clamp(u / 0.2), 1.5) * (1 - 0.45 * seg(u, 0.28, 0.42, smooth));
      stadion.set(t, { heboh: 0.35 });
      stadion.fokus([0, 0, 0], { rad: 4, arah: 0 });
      D.pasangPemain(pemain.wasit, GERAK.kartu(t, k), { pos: [0, 0, 0.35], ry: 0.08 });
      const ada = i >= 0 && (t < T7.kartu[i] || i === 3);
      D.kartu.visible = ada;
      if (ada) D.kartu.hadap(0.1);
      D.pasangPemain(pemain.bruno, GERAK.kaget(t), { pos: [-1.15, 0, -0.75], ry: 0.55 });
      D.pasangPemain(pemain.botak, GERAK.kaget(t, 2), { pos: [1.15, 0, -0.75], ry: -0.55 });
      stage.aim([0.15, 0.7, 5.0 - 0.18 * (t - T7.wasit)], [0, 0.98, 0], { fov: 38, turun: 0.26 });
      return { focus: 4.6, range: 1.3, lembut: 6, bloom: 0.42, whip: 0.7 * (1 - seg(t, T7.wasit, T7.wasit + 0.12)) };
    }
    if (t < T7.bruno) { // "lawannya meriam...": hening
      const k = seg(t, T7.hening, T7.bruno), d = t >= T7.dekat, q = seg(t, T7.dekat, T7.bruno);
      stadion.set(t, { heboh: 0.03, tamu: 0.03 });
      stadion.fokus([0, 0, 0], { rad: 4, arah: 0.1 });
      D.pasangMeriam(M, { ry: 0.32, laras: 0.06 });
      d ? stage.aim([1.05, 0.95, 3.7 - 0.45 * q], [0.28, 0.9, 0.5], { fov: 38, turun: 0.12 }) : stage.aim([-2.3, 0.7, 5.6 - 0.5 * k], [0.05, 0.85, 0], { fov: 40, turun: 0.2 });
      return { focus: d ? 2.9 - 0.45 * q : 5.4, range: d ? 0.9 : 2, lembut: d ? 4.5 : 9, bloom: 0.42, dark: 0.08 };
    }
    // ---- merah, asap telinga, puff, gosong
    const u = t - T7.bruno, v = t - T7.puff, tekan = seg(t, T7.bruno, T7.puff - 0.1, smooth), g = getar(t, T7.puff, 0.07, 6), p = pemain.bruno;
    stadion.set(t, { heboh: 0.3, reaksi: [{ jenis: "tawa", mulai: T7.puff + 0.3, lama: 4, asal: [0, -30] }] });
    stadion.fokus([0, 0, 0], { rad: 3.5, arah: 0 });
    D.pasangMeriam(M, { pos: [1.7, 0, -2.6], ry: -0.4, laras: 0.08 });
    if (v < 0) {
      const q = GERAK.marah(t, tekan), kem = 0.07 * smooth(clamp((v + 0.16) / 0.16));
      q.skala = 1 + 0.05 * tekan * Math.sin(t * 24) * tekan - kem; // menggembung lalu memendek sebelum puff
      D.pasangPemain(p, q);
      for (const s of [-1, 1]) {
        const e = p.telinga(s);
        for (let i = 0; i < 14; i++) {
          const f = t * 5 + i / 14, a = f % 1, r = rng(Math.floor(f) * 31 + i * 7 + s * 100);
          if (f - Math.floor(f) >= 0 && u < 0.12 + a * 0.2) continue;
          D.asap.puff([e[0] + s * (0.05 + 0.75 * a), e[1] + 0.05 + 0.42 * a * a + (r() - 0.5) * 0.1, e[2] + (r() - 0.5) * 0.1], (0.05 + 0.17 * a) * (0.6 + tekan), "#f4f6fb", i + r() * 6, 0.85 * (1 - a) * clamp(tekan * 1.6));
        }
      }
    } else {
      v > 0.1 && D.gosongkan();
      const q = pose({ tL: TURUN_L, tR: TURUN_R, dada: [3, 0, 0], kepala: [0, 0, 0], skala: 1 + 0.05 * Math.sin(v * 13) * Math.exp(-v * 4), ...muka({ pasrah: 0.35, kedip: (v > 0.85 && v < 0.95) || (v > 1.08 && v < 1.18) ? 1 : 0 }) });
      D.pasangPemain(p, q);
      p.luar.visible = v < 0.1 || v > 0.46;
      const r = rng(4242), lebur = 1 - seg(v, 0.38, 0.9, smooth), mek = 1 - Math.exp(-v * 9);
      for (let i = 0; i < 46; i++) { // awan kartun
        const a = r() * 6.283, h = r() * 2 - 1, R = (0.25 + 0.62 * r()) * mek, c = Math.sqrt(1 - h * h);
        D.asap.puff([Math.cos(a) * c * R * 1.1, 0.78 + h * R * 1.15 + 0.5 * v * v, Math.sin(a) * c * R * 0.6 + 0.28], (0.24 + 0.2 * r()) * (0.35 + 0.65 * mek) + 0.12 * v, i % 5 ? "#eef1f7" : "#c9cfdb", a, 0.97 * lebur);
      }
      if (v > 0.5) for (let i = 0; i < 9; i++) { const f = t * 1.5 + i / 9, a = f % 1, k = p.atasKepala(); D.asap.puff([k[0] + 0.14 * Math.sin(i * 2.1 + a * 3), k[1] - 0.08 + 0.7 * a, k[2]], 0.05 + 0.13 * a, "#8d919c", i, 0.55 * (1 - a) * clamp((v - 0.5) * 3)); }
    }
    stage.aim([0.25 + g[0], 0.75 + g[1], lerp(4.3, 3.6, seg(t, T7.bruno, T7.akhir, smooth))], [0, 0.98, 0], { fov: 38, turun: 0.24 });
    return { focus: 3.7, range: 1.4, lembut: 7, bloom: 0.42 };
  };
}
