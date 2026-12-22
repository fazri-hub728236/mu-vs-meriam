// Adegan 10: nomor 8 dengan dua bola yang kempes, lalu lembur sendirian di kantor yang mau bangkrut.
import { ADEGAN, KATA } from "../data.js";
import { mixPose, muka, pose } from "../masfans.js";
import { tangan } from "../properti.js";
import { GERAK } from "../pemain.js";
import { MEJA } from "../latar.js";
import { clamp, lerp, seg, smooth } from "../util.js";
import { pegas } from "./alat.js";

const K = (re, a) => KATA.find(([s, d]) => d >= a && re.test(s))[1];
export const T10 = { mulai: ADEGAN[9][0], kempes: K(/^tapi/i, 107), kantor: K(/^Bruno/, 109) - 0.12, bangkrut: K(/^kantor/i, 113), jatuh: K(/^bangkrut/i, 113) - 0.3, toleh: 113.95, akhir: ADEGAN[9][1] };

export function buat(D) {
  const { stadion, stage, pemain } = D, B = pemain.bruno;
  const angkat = (h) => ({ tL: [0.42, -0.16, 0.98 + h, 0, -0.1, 1, 0, -1, 0.1, 0.25, 0.3], tR: [-0.42, -0.16, 0.98 + h, 0, -0.1, 1, 0, -1, 0.1, 0.25, 0.3], sikuL: [0.35, 0, -0.1], sikuR: [-0.35, 0, -0.1] });
  return (t) => {
    if (t < T10.kantor) { // dua gol, tapi tetap kalah
      const u = t - T10.mulai, v = t - T10.kempes, k = seg(v, 0, 0.85, smooth), h = 0.03 * Math.abs(Math.sin(t * 5)) * (1 - k);
      stadion.set(t, { heboh: 0.05, tamu: 0.05 });
      stadion.fokus([0, 0, 0], { rad: 4, arah: 0 });
      const bangga = pose({ ...angkat(h), dada: [-7, 0, 0], kepala: [-7, 4 * Math.sin(t * 2), 0], skala: 1 + 0.02 * Math.sin(t * 5), ...muka({ bangga: 1, gembira: 0.6 }) });
      const lesu = pose({ ...angkat(-0.16), bahu: -6, dada: [9, 0, 0], kepala: [10, -14 * Math.sin(clamp(v - 0.7) * 2.2), 0], skala: 0.985, mata: [-6, 2], ...muka({ pasrah: 0.8, sedih: 0.4, kedip: v > 1.25 && v < 1.36 ? 1 : 0 }) });
      D.pasangPemain(B, mixPose(bangga, lesu, k), { pos: [0, 0, 0], ry: 0 });
      for (const [i, s] of [[0, "L"], [1, "R"]]) {
        const p = tangan(B, s), q = clamp(k * 1.15 - i * 0.1), gembos = 1 - q, sy = lerp(0.26, 1, gembos), goyang = 0.05 * pegas(v, 0.05, 32, 4);
        D.pasangBola(i, [p[0], p[1] + 0.05 + 0.155 * sy, p[2] + 0.02], [0.4, i * 1.3, 0.25 * q * (i ? 1 : -1)], [1 + 0.22 * q + goyang, sy, 1 + 0.22 * q]);
        if (v > 0 && v < 1.1) for (let j = 0; j < 6; j++) { const f = (v * 3 + j / 6) % 1; D.asap.puff([p[0] + (i ? -1 : 1) * (0.2 + 0.4 * f), p[1] + 0.25 + 0.1 * f, p[2]], 0.03 + 0.08 * f, "#eef2fa", j, 0.6 * (1 - f) * (1 - v / 1.1)); }
      }
      stage.aim([0.2 - 0.05 * u, 0.85, 4.25 - 0.2 * u], [0, 1.0, 0], { fov: 38, turun: 0.12 });
      return { focus: 4.1 - 0.2 * u, range: 1.2, lembut: 7, bloom: 0.42, dark: 0.12 * k, whip: 0.6 * (1 - seg(t, T10.mulai, T10.mulai + 0.12)) };
    }
    // ---- kantor malam
    const u = t - T10.kantor, r = t - T10.bangkrut, L = 1 - 0.72 * seg(r, 0, 0.16, smooth) + 0.5 * seg(r, 0.42, 0.8, smooth), j = t - T10.jatuh, henti = seg(t, T10.toleh - 0.25, T10.toleh, smooth), toleh = seg(t, T10.toleh, T10.toleh + 0.75, smooth);
    D.tempatLain("#0d1428", 0.03);
    D.cahaya({ kunci: 1.75 * L, tepi: 1.1, isi: 0.38 + 0.2 * L, env: 0.14 + 0.12 * L, wKunci: "#ffd9a0", wTepi: "#6f8fe0", wLangit: "#6f86c8", wTanah: "#3a2c22" });
    stadion.fokus([0, 0, -0.8], { rad: 4, arah: -0.35, utama: 0.4 });
    D.kantor.set(L, j);
    [["bek", 0], ["kuncir", 1], ["botak", 2], ["sayap", 3]].forEach(([n, i]) => {
      const [x, z, ry] = MEJA.teman[i];
      D.pasangPemain(pemain[n], GERAK.tidur(t, i * 1.7), { pos: [x, 0, z], ry });
      for (let q = 0; q < 2; q++) { const f = (t * 0.45 + i * 0.27 + q * 0.5) % 1; D.asap.puff([x + 0.25 + 0.12 * Math.sin(f * 6), 0.95 + 0.55 * f, z + 0.35], 0.03 + 0.05 * f, "#cfdcf6", i, 0.4 * Math.sin(f * Math.PI)); } // napas tidur
    });
    const kt = GERAK.ketik(t), sibuk = pose({ ...kt, tL: [0.4, -0.2, 0.9 + 0.012 * Math.sin(t * 13), 0, -0.1, 1, 0, -1, 0.1, 0.25, 0.3], sikuL: [0.35, 0, -0.1], kepala: [8 + Math.sin(t * 15), 8, -15] });
    const diam = pose({ ...sibuk, tR: [-0.085, -0.31, 0.59, 0.15, -1, -0.25, 0, -0.25, 1, 0.35, 0], tL: [0.4, -0.2, 0.86, 0, -0.1, 1, 0, -1, 0.1, 0.25, 0.3], dada: [5, 0, 0], kepala: [lerp(8, -3, toleh), lerp(20, 0, toleh), lerp(-15, -9, toleh)], mata: [0, lerp(-6, 0, toleh)], ...muka({ pasrah: 0.75 * toleh, tegang: 0.6 * (1 - toleh), kedip: u > 5.2 && u < 5.32 ? 1 : 0 }) });
    const p = mixPose(sibuk, diam, henti);
    D.pasangPemain(B, p, { pos: [0, 0, 0.25], ry: 0.12 * (1 - toleh) });
    const h = tangan(B, "L");
    D.kantor.berkas.position.set(h[0] + 0.02, h[1] + 0.06, h[2] + 0.02);
    D.kantor.berkas.rotation.set(0.05 * Math.sin(t * 9) * (1 - henti), 0.3, 0.07 * Math.sin(t * 7.3) * (1 - henti));
    const e = B.telinga(-1);
    D.kantor.telepon.position.set(e[0] - 0.045, e[1] - 0.08, e[2] + 0.05);
    D.kantor.telepon.rotation.set(-0.25, 0.3, lerp(0.28, 0.16, toleh));
    const dekat = seg(t, T10.toleh, T10.akhir, smooth);
    stage.aim([lerp(0.75, 0.3, seg(u, 0, 4, smooth)), 1.25, lerp(5.6, 4.9, seg(u, 0, 4, smooth)) - 0.35 * dekat], [0, 1.3, -0.6], { fov: 41, turun: -0.27 });
    return { focus: 4.7, range: 4.5, lembut: 12, bloom: 0.45, whip: 0.6 * (1 - seg(t, T10.kantor, T10.kantor + 0.12)) };
  };
}
