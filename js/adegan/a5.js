// Adegan 5: sunyi, sumbu terbakar, BOOM, bola menembus jaring, 49' 3-1, balon COMEBACK meletus.
import { ADEGAN, KATA } from "../data.js";
import { mixPose, muka, pose } from "../masfans.js";
import { tembak } from "../meriam.js";
import { GERAK } from "../pemain.js";
import { LAP } from "../stadion.js";
import { clamp, lerp, seg, smooth } from "../util.js";
import { busur, diTribun, getar, jejak, papanSkor } from "./alat.js";
import { fansBalon } from "./a4.js";

const w = (i) => KATA[i][1], GZ = -LAP.z;
export const T5 = { mulai: ADEGAN[4][0], boom: w(81) + 0.04, jaring: w(81) + 0.42, tembus: w(81) + 0.54, skor: w(82) - 0.1, fans: 55.5, pecah: w(88), akhir: ADEGAN[4][1] };
const reaksi = [{ jenis: "dentum", mulai: T5.boom, lama: 1.1, asal: [0, GZ - 8] }, { jenis: "gol", mulai: T5.tembus + 0.25, lama: 4, asal: [0, GZ] }];

export function buat(D) {
  const { stadion, stage, meriam, pemain, bola } = D, M = meriam[4], K = diTribun(D), L = { pos: [-0.35, 0, -10], ry: 0.95, laras: 0.09 };
  const A = [2.6, 0.9, GZ + 9], G = [0.35, 1.25, GZ];
  const lintas = (t) => (t < T5.tembus ? busur(A, G, 0.2, clamp((t - T5.jaring) / (T5.tembus - T5.jaring))) : [G[0] - (t - T5.tembus) * 3.2, G[1] - 1.2 * (t - T5.tembus), G[2] - (t - T5.tembus) * 13]);
  const pegang = { tR: [-0.24, -0.24, 0.74, 0, -0.4, 0.9, -0.5, 0.8, 0, 0.85, 0] };
  return (t) => {
    if (t < T5.jaring) { // kamera mendekat pelan; hanya sumbu yang hidup
      const u = t - T5.boom, k = seg(t, T5.mulai, T5.boom, smooth), g = getar(t, T5.boom, 0.13, 5), gelap = 0.2 * seg(t, T5.mulai, T5.mulai + 0.5) * (u < 0 ? 1 : 0);
      stadion.set(t, { heboh: 0.02, tamu: 0.02, reaksi });
      stadion.fokus(L.pos, { rad: 5, arah: 0.35 });
      D.pasangMeriam(M, L);
      const p = M.moncong(), d = M.arah();
      M.apply({ ...L, ...tembak(u, 1.15) });
      if (u < 0) (D.percik.sumbu(t, M.ujungSumbu(), 5), D.asap.kepul(t, T5.mulai - 1, 99, M.ujungSumbu(), [0, 0.6, 0.1], { k: 0.5, laju: 9, umur: 1.1, benih: 5 }));
      D.asap.tembak(u, p, d, { benih: 21, k: 1.35 });
      D.kilat(u, p, 1.5, d);
      stage.aim([lerp(3.0, 2.1, k) + g[0], lerp(0.62, 0.86, k) + g[1], L.pos[2] + lerp(6.8, 4.1, k)], [lerp(0.1, 0.3, k), lerp(0.85, 0.92, k), L.pos[2] + 0.1], { fov: 38, turun: 0.2, roll: g[0] * 0.3 });
      return { focus: lerp(7.2, 4.4, k), range: 1.8, lembut: 7, bloom: 0.5 + (u >= 0 ? 1.6 * Math.exp(-u * 16) : 0), dark: gelap };
    }
    if (t < T5.skor) { // bola menembus jaring
      const u = t - T5.tembus, g = getar(t, T5.tembus, 0.08, 6);
      stadion.set(t, { heboh: 0.2, reaksi });
      stadion.fokus([0, 0, GZ + 1], { rad: 6, arah: 0 });
      stadion.gawang.jauh.jaring(u - 0.02, [G[0] - 0.1, G[1]], 1.5, u > 0.04 ? 0.46 : 0);
      if (u < 0.7) {
        bola.visible = true;
        bola.position.set(...lintas(t));
        bola.rotation.set(-t * 30, 0, 0);
        jejak(D, lintas, t, 10, 0.7);
      }
      if (u > 0) for (let i = 0; i < 7; i++) D.asap.puff([G[0] - 0.2 + 0.5 * Math.cos(i * 0.9), G[1] - 0.1 + 0.5 * Math.sin(i * 0.9), GZ - 1.7], 0.12 + 0.35 * clamp(u * 2), "#cfd6e4", i, 0.55 * clamp(1 - u * 1.6));
      D.pasangPemain(pemain.kiper, u < 0.02 ? GERAK.siaga(t) : GERAK.kaget(t), { pos: [-0.85, 0, GZ + 0.7], ry: 0 });
      stage.aim([-1.2 + g[0], 0.7 + g[1], GZ + 6.6 - 0.9 * Math.max(0, u)], [-0.05, 1.12, GZ], { fov: 41, turun: 0.2 });
      return { focus: 6.6 - 0.9 * Math.max(0, u), range: 2.8, lembut: 11, bloom: 0.45, whip: 0.8 * (1 - seg(t, T5.jaring, T5.jaring + 0.1)) };
    }
    if (t < T5.fans) {
      const dor = { pos: [0, 0, -0.4], ry: -0.5, laras: 0.12, sumbu: false };
      D.pasangMeriam(M, dor);
      D.asap.kepul(t, T5.boom, 99, M.moncong(), [0, 0.55, 0.05], { k: 0.8, laju: 7, umur: 1.8, benih: 31 });
      return papanSkor(D, t, T5.skor, { sisi: -1, reaksi });
    }
    // ---- harapan fans MU
    const u = t - T5.pecah, [x, , z] = D.tempat.pos, r = D.tempat.ry, k = seg(t, T5.fans, T5.pecah, smooth);
    stadion.fokus([x, 0, z], { rad: 9, arah: r, utama: 0.5 });
    stadion.set(t, { heboh: 0.12, tamu: 0.05, rumput: false, lirik: { x, z, rad: 5, kuat: 0.95 } });
    const harap = pose({ ...pegang, tL: [0.16, -0.24, 0.66, -0.6, -0.4, 0.7, 0.4, -0.6, 0.2, 0.9, 0], dada: [-3 + Math.sin(t * 2), 0, 0], kepala: [-14, -13, 6], mata: [-7, 7], ...muka({ gembira: 0.65, lega: 0.35, kedip: (t * 0.5) % 1 > 0.95 ? 1 : 0 }) });
    const kaget = pose({ ...pegang, skala: 0.94, cog: [0, 0.02, -0.02], tL: [0.3, -0.16, 0.9, 0.2, 0, 1, 1, 0, 0.2, 0, 0], dada: [-8, 0, 0], kepala: [-6, 6, 0], bahu: 8, ...muka({ kaget: 0.6, kedip: 1 }) });
    const datar = pose({ tR: [-0.23, -0.3, 0.66, 0, -0.5, 0.85, -0.5, 0.8, 0, 0.85, 0], dada: [4, 0, 0], kepala: [9, -5, -17], mata: [-9, -7], skala: 1 + 0.004 * Math.sin(t * 2), ...muka({ pasrah: 0.75, kedip: u > 1.55 && u < 1.68 ? 1 : 0 }) });
    const p = u < 0 ? harap : mixPose(mixPose(harap, kaget, clamp(u / 0.07)), datar, seg(u, 0.32, 0.75, smooth));
    p.pos = [0, 0, 0];
    const n = [-0.4, 1.3, 0.12];
    if (u >= 0 && u < 0.5) for (let i = 0; i < 8; i++) D.asap.puff(K([n[0] + (0.25 + u) * Math.cos(i * 0.8), n[1] + 0.33 + (0.25 + u) * Math.sin(i * 0.8), n[2]]), 0.16 + 0.3 * u, "#fff3c4", i, 0.7 * (1 - u / 0.5));
    D.acakFans.visible = u >= 0.03;
    fansBalon(D, t, p, { syal: false, pecah: u, tempel: n });
    const g = getar(t, T5.pecah, 0.03, 9), q = seg(u, 0.6, 2.4, smooth);
    stage.aim(K([0.2 + g[0], 1.0 + g[1], lerp(4.2, 3.6, k) - 0.75 * q]), K([lerp(-0.14, -0.06, q), lerp(1.0, 0.92, q), 0]), { fov: 41, turun: 0 });
    return { focus: lerp(4.2, 3.6, k) - 0.75 * q - 0.1, range: 1.2, lembut: 5, bloom: 0.42, whip: 0.7 * (1 - seg(t, T5.fans, T5.fans + 0.12)) };
  };
}
