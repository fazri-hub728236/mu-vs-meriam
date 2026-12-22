// Adegan 8: peluit panjang, papan skor akhir, meriam menembak bergantian jadi kembang api, asapnya menulis JURU KUNCI.
import * as THREE from "three";
import { ADEGAN, KATA } from "../data.js";
import { cermin, muka, pose, TURUN_L, TURUN_R } from "../masfans.js";
import { tembak } from "../meriam.js";
import { GERAK } from "../pemain.js";
import { asapHuruf, titikHuruf } from "../langit.js";
import { lerp, seg, smooth } from "../util.js";
import { getar, papanSkor } from "./alat.js";

const w = (i) => KATA[i][1];
export const T8 = { mulai: ADEGAN[7][0], skor: w(128) - 0.1, barisan: 85.33, dor: 86.35, sorak: 88.25, kumpul: 89.1, juru: 91.41, kunci: 92.0, akhir: ADEGAN[7][1] };
const URUT = [5, 2, 7, 4, 9, 1, 6, 3, 8, 0, 10], LAMA = 0.62, WARNA = ["merah", "emas", "putih"];
/** semua tembakan: [detik, meriam ke-, titik ledak, warna] */
export const DOR = URUT.map((m, i) => [T8.dor + i * 0.24, m, [(m - 5) * 4.4 + (i % 2 ? 3 : -3), 27 + ((i * 7) % 5) * 3.2, -36 - (i % 3) * 4], WARNA[i % 3]]);

/** wajah mendongak, mulut terbuka */
export const dongak = (t, f = 0) => pose({ tL: TURUN_L, tR: TURUN_R, dada: [-10, 0, 0], kepala: [-24 + Math.sin(t * 1.3 + f), 5 * Math.sin(t * 0.7 + f), 0], mata: [0, 16], ...muka({ kaget: 1, kedip: (t * 0.37 + f) % 1 > 0.96 ? 1 : 0 }) });

export function buat(D) {
  const { stadion, stage, meriam, pemain } = D, J = titikHuruf("JURU", 12), Q = titikHuruf("KUNCI", 12), v = new THREE.Vector3();
  const reaksi = [{ jenis: "gol", mulai: T8.dor + 0.5, lama: 5, asal: [0, -40] }];
  const X = (i) => (i - 5) * 1.95;
  const langit = (t) => DOR.forEach(([s, m, p, c], i) => {
    D.kembang.ekor(t - s, LAMA, [X(m), 2, -1.5], p, c);
    D.kembang.ledak(t - s - LAMA, p, 9.5, c, i + 3);
  });
  return (t) => {
    if (t < T8.skor) { // wasit meniup peluit panjang
      const u = t - T8.mulai, k = smooth(seg(u, 0, 0.18)), g = 0.006 * Math.sin(t * 70) * k;
      stadion.set(t, { heboh: 0.3 });
      stadion.fokus([0, 0, 0], { rad: 4, arah: 0 });
      const p = pose({ ulur: 0.12, dada: [lerp(-8, 9, k), 0, 0], kepala: [lerp(-8, 3, k) + g * 90, 0, 0], bahu: 6 * k, skala: 1 + 0.05 * Math.sin(Math.min(1, u * 1.4) * 3.14), tR: [-0.09, -0.45, 0.86 + g, 0.35, -0.2, 0.9, -0.9, 0.3, 0.2, 0.85, 0], tL: cermin([-0.185, -0.03, 0.535, 0.75, -0.35, -0.5, -0.6, -0.6, 0.4, 0.75, 0]), sikuR: [-0.35, 0, -0.1], sikuL: [0.25, 0, 0], ...muka({ tegang: 1, kedip: 0.75 }) });
      D.pasangPemain(pemain.wasit, p, { pos: [0, 0, 0], ry: 0.22 });
      D.peluit.visible = true;
      D.peluit.position.set(0, -0.375, 0.125);
      for (const [n, x, z, r] of [["bruno", -1.0, -1.5, 0.3], ["botak", 1.05, -1.6, -0.3]]) D.pasangPemain(pemain[n], GERAK.kaget(t, x), { pos: [x, 0, z], ry: r });
      stage.aim([0.5 - 0.15 * u, 0.85, 3.9 - 0.35 * u], [0, 0.93, 0], { fov: 38, turun: 0.17, roll: g });
      return { focus: 3.7 - 0.35 * u, range: 1.1, lembut: 5, bloom: 0.42, whip: 0.7 * (1 - seg(t, T8.mulai, T8.mulai + 0.13)) };
    }
    if (t < T8.barisan) { // 3-2, SELESAI
      [["sayap", -1.05, -0.2, 0.2], ["bruno", 0, 0.1, 0], ["bek", 1.05, -0.2, -0.2]].forEach(([n, x, z, ry], i) => D.pasangPemain(pemain[n], { ...GERAK.bengong(t, i), ...muka({ sedih: 0.9, pasrah: 0.3 }), kepala: [12, 4 * Math.sin(t + i), 0], bahu: -8 }, { pos: [x, 0, z], ry }));
      return papanSkor(D, t, T8.skor, { sisi: 1 });
    }
    if (t < T8.sorak) { // laras naik pelan, lalu menembak bergantian
      const naik = lerp(0.08, 0.62, seg(t, T8.barisan + 0.08, T8.dor - 0.1, smooth)), k = seg(t, T8.barisan, T8.sorak), last = DOR.filter(([s]) => s <= t).at(-1), g = getar(t, last?.[0] ?? 0, 0.025, 8);
      stadion.set(t, { heboh: 0.45, reaksi });
      stadion.fokus([0, 0, 0], { rad: 9, arah: 0 });
      DOR.forEach(([s, m], i) => {
        const M = meriam[m], letak = { pos: [X(m), 0, 0], ry: Math.PI, laras: naik, skala: m === 5 ? 1.35 : 1 };
        D.pasangMeriam(M, letak);
        const u = t - s, p = M.moncong(), d = M.arah();
        M.apply({ ...letak, ...tembak(u, 0.55) });
        if (u >= 0) D.asap.tembak(u, p, d, { benih: 60 + i, k: 0.8, umur: 2.2 });
        else if (u > -0.7) D.percik.sumbu(t, M.ujungSumbu(), i, 1);
        if (s === last?.[0]) D.kilat(u, p, 1.0, d);
      });
      langit(t);
      stage.aim([-2.6 + 1.2 * k + g[0], 0.75 + g[1], 8.2 + 0.4 * k], [-0.6, lerp(1.7, 3.1, smooth(k)), 0], { fov: 56, turun: -0.06 });
      return { focus: 8.4, range: 60, lembut: 60, bloom: 0.55, whip: 0.6 * (1 - seg(t, T8.barisan, T8.barisan + 0.12)) };
    }
    if (t < T8.kumpul) { // penonton merah-putih bersorak; Mas Fans tidak ikut
      const [x, y, z] = D.tempat.pos, r = D.tempat.ry, u = t - T8.sorak, d = 5.6 - 0.4 * u;
      stadion.set(t, { heboh: 0.95, tamu: 0.9, rumput: false, reaksi: [{ jenis: "gol", mulai: T8.sorak - 0.7, lama: 4, asal: [x, z] }] });
      stadion.fokus([x, 0, z], { rad: 9, arah: r, utama: 0.5 });
      D.fans.visible = true;
      D.masFans.apply(pose({ tL: TURUN_L, tR: TURUN_R, dada: [10, 0, 0], kepala: [8, 0, 0], bahu: -6, skala: 1 + 0.004 * Math.sin(t * 2), ...muka({ pasrah: 0.9, sedih: 0.4 }) }));
      stage.aim([x + Math.sin(r + 0.08) * d, y + 1.15, z + Math.cos(r + 0.08) * d], [x, y + 0.95, z], { fov: 44, turun: 0.02 });
      return { focus: d, range: 3, lembut: 12, bloom: 0.42, whip: 0.6 * (1 - seg(t, T8.sorak, T8.sorak + 0.1)) };
    }
    // ---- JURU KUNCI
    const u = t - T8.kumpul, k = seg(t, T8.kumpul, T8.akhir);
    stadion.set(t, { heboh: 0.25 });
    stadion.fokus([0, 0, 0], { rad: 4, arah: 0 });
    [["bruno", 0, 0.05, 0], ["bek", -0.74, -0.35, 0.15], ["botak", 0.76, -0.4, -0.15]].forEach(([n, x, z, ry], i) => D.pasangPemain(pemain[n], dongak(t, i * 1.9), { pos: [x, 0, z], ry }));
    stage.aim([0, 0.3, 2.75 - 0.1 * k], [0, 1.24, 0], { fov: 58, turun: 0 });
    const c = stage.camera, S = 24, tan = Math.tan((29 * Math.PI) / 180);
    const layar = (px, py) => v.set(((px - 540) / 960) * tan * S, ((960 - py) / 960) * tan * S, -S).applyMatrix4(c.matrixWorld).toArray(); // titik layar -> dunia
    const jauh = 1 + 0.03 * k, m = (cy, l) => (x, y) => layar(540 + x * l * jauh, cy - y * l * jauh);
    asapHuruf(D.asapTulis, J, t, seg(t, T8.kumpul - 0.9, T8.juru + 0.12), m(330, 560), 0.135, { warna: "#ffffff" });
    asapHuruf(D.asapTulis, Q, t, seg(t, T8.kumpul - 0.5, T8.kunci + 0.12), m(640, 510), 0.125, { warna: "#ffffff" });
    void u;
    return { focus: 2.7, range: 200, bloom: 0.4, whip: 0.6 * (1 - seg(t, T8.kumpul, T8.kumpul + 0.1)) };
  };
}
