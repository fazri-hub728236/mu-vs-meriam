// Adegan 6: sundulan nomor 8, 53' 3-2, lima belas tembakan, kiper meriam yang tidak ngapa-ngapain, bola capek sendiri.
import { ADEGAN, KATA } from "../data.js";
import { GERAK } from "../pemain.js";
import { LAP } from "../stadion.js";
import { clamp, lerp, out3, seg, smooth } from "../util.js";
import { busur, getar, jejak, papanSkor } from "./alat.js";
import { CELAH, KIPER } from "./a4.js";

const w = (i) => KATA[i][1], GZ = -LAP.z;
export const T6 = { mulai: ADEGAN[5][0], sundul: w(93) + 0.1, gol: w(93) + 0.45, skor: w(95) - 0.12, serang: w(96) - 0.05, kiper: w(102) - 0.08, balik: w(105) - 0.14, kepala: w(106) + 0.3, diam: w(107) - 0.1, gelinding: w(109) - 0.06, berhenti: 72.55, kempes: 72.62, akhir: ADEGAN[5][1] };
const N = 15, T0 = 63.78;
export const TEMBAK = Array.from({ length: N }, (_, i) => T0 + ((w(101) - T0) * i) / (N - 1)); // berhenti di 15 tepat pada kata "tembakan"
const PENENDANG = [["bruno", 0, 0], ["sayap", -1.15, -0.5], ["kuncir", 1.15, -0.45], ["bek", -0.6, 1.0], ["botak", 0.65, 1.1]];
/** pantulan di depan kamera: [detik, sasaran di badan meriam, arah pantul, nama] */
export const PANTUL = [[67.72, [1.2, 1.72, 1.0], [2.2, 1.5, 4.5], "laras"], [68.18, [0.0, 0.85, 1.75], [-1.5, 1.2, 4.6], "roda"], [68.62, [-1.35, 0.72, 0.8], [-2.8, 1.3, 3.6], "kayu"]];

export function buat(D) {
  const { stadion, stage, meriam, pemain, bola } = D, M = meriam[5], Z = GZ + 7.6;
  const tawa = [{ jenis: "tawa", mulai: 64.6, lama: 9.5, asal: [0, GZ] }];
  const percik = (p, u, n = 12) => { if (u >= 0 && u < 0.3) for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.12 + u * (1.6 + (i % 3) * 0.6); D.percik.titik([p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2] + 0.1], 0.13 * (1 - u / 0.3)); } };
  return (t) => {
    if (t < T6.skor) { // sundulan lewat celah yang sama
      const S = [-1.5, 1.72, GZ + 4.6], u = t - T6.sundul, g = getar(t, T6.gol, 0.03, 8);
      const f = (q) => (q < T6.sundul ? busur([-7.5, 1.2, GZ + 7.5], S, 1.5, clamp((q - 60.2) / (T6.sundul - 60.2))) : q < T6.gol ? busur(S, CELAH, 0.1, (q - T6.sundul) / (T6.gol - T6.sundul)) : [CELAH[0] + 0.15, Math.max(0.17, CELAH[1] - 3 * Math.max(0, q - T6.gol - 0.12) ** 2), GZ - 1.35 * Math.sin(Math.min(1, (q - T6.gol) / 0.14) * 1.57)]);
      stadion.set(t, { heboh: 0.3, reaksi: [{ jenis: "golMU", mulai: T6.gol, lama: 4, asal: [0, GZ] }] });
      stadion.fokus([-0.6, 0, GZ + 3], { rad: 6, arah: 0 });
      D.pasangMeriam(M, KIPER);
      stadion.gawang.jauh.jaring(t - T6.gol, [CELAH[0] + 0.15, CELAH[1]], 0.9);
      const p = u < 0.75 ? GERAK.sundul(u) : GERAK.sorak(t);
      D.pasangPemain(pemain.bruno, p, { pos: [S[0] + 0.05, 0, S[2] + 0.42], ry: Math.PI - 0.25 });
      D.pasangPemain(pemain.sayap, u < 0.6 ? GERAK.siaga(t) : GERAK.sorak(t, 0.4), { pos: [0.9, 0, GZ + 5.4], ry: Math.PI });
      bola.visible = true;
      bola.position.set(...f(t));
      bola.rotation.set(t * 11, t * 3, 0);
      if (t < T6.gol) jejak(D, f, t, 8);
      percik(S, u, 10);
      const k = seg(t, T6.mulai, T6.skor, smooth);
      stage.aim([-3.7 + 0.2 * k + g[0], 0.8 + g[1], GZ + 9.6 - 0.6 * k], [-1.75 - 0.2 * k, 1.25, GZ + 4.2], { fov: 41, turun: 0.06 });
      return { focus: lerp(5, 6, k), range: 3.6, lembut: 13, bloom: 0.42, whip: 0.8 * (1 - seg(t, T6.mulai, T6.mulai + 0.14)) };
    }
    if (t < T6.serang) {
      D.pasangPemain(pemain.bruno, GERAK.sorak(t), { pos: [0, 0, 0.1] });
      D.pasangPemain(pemain.bek, GERAK.sorak(t, 0.4), { pos: [-1.05, 0, -0.75], ry: 0.3 });
      D.pasangPemain(pemain.botak, GERAK.sorak(t, 0.75), { pos: [1.05, 0, -0.75], ry: -0.3 });
      return papanSkor(D, t, T6.skor, { sisi: 1, reaksi: [{ jenis: "golMU", mulai: T6.gol, lama: 4, asal: [0, GZ] }] });
    }
    if (t < T6.kiper) { // hujan tembakan, dilihat dari depan meriam kiper
      const g = [0, 0, 0];
      stadion.set(t, { heboh: 0.35, reaksi: tawa });
      stadion.fokus([0, 0, Z], { rad: 6, arah: Math.PI });
      D.pasangMeriam(M, KIPER);
      PENENDANG.forEach(([n, x, z], i) => {
        let u = 9;
        TEMBAK.forEach((s, j) => j % 5 === i && Math.abs(t - s) < Math.abs(u) && (u = t - s));
        const cap = t > TEMBAK[N - 1] + 0.35;
        const p = Math.abs(u) < 0.62 ? GERAK.tendang(u) : cap ? GERAK.bengong(t, i) : GERAK.siaga(t, i);
        if (cap && Math.abs(u) >= 0.4) Object.assign(p, { cogr: [22 + 2 * Math.sin(t * 7 + i), 0, 0], kepala: [-22, 0, 0] });
        D.pasangPemain(pemain[n], p, { pos: [x, 0, Z + z], ry: Math.PI });
      });
      TEMBAK.forEach((s, j) => {
        const u = t - s, i = j % 5, [, x, z] = PENENDANG[i], a = [x - 0.08, 0.2, Z + z - 0.45], sb = [((j * 37) % 10) * 0.4 - 1.7, 0.7 + ((j * 53) % 7) * 0.17, KIPER.pos[2] + 1.2], ln = 0.3;
        if (u < 0 || u > 0.95) return;
        const pt = (v) => (v < ln ? busur(a, sb, 0.35, v / ln) : busur(sb, [sb[0] * 2.4, 0.3, sb[2] + 5.2], 2.1, (v - ln) / 0.65));
        D.pasangBola(j % 10, pt(u), [t * 14 + j, t * 9, 0]);
        if (u < ln) for (let q = 1; q < 6; q++) u - q * 0.018 > 0 && D.asap.puff(pt(u - q * 0.018), 0.09, "#dfe6f4", q, 0.35);
        percik(sb, u - ln, 8);
        const e = getar(t, s + ln, 0.018, 12);
        g[0] += e[0];
        g[1] += e[1];
      });
      const k = seg(t, T6.serang, T6.kiper);
      stage.aim([1.5 - 0.7 * k + g[0], 0.6 + g[1], GZ + 2.7], [0.05, 0.98, Z], { fov: 44, turun: 0.24 });
      return { focus: 5.2, range: 3.2, lembut: 12, bloom: 0.42, whip: 0.7 * (1 - seg(t, T6.serang, T6.serang + 0.12)) };
    }
    if (t >= T6.balik && t < T6.diam) { // satu bola kembali ke kepala penendangnya
      const u = t - T6.kepala, tk = 69.16, s = [0.05, 1.42, Z - 0.28], a = [0.1, 0.2, Z - 0.42], m = [0.3, 1.2, GZ + 2.4], ln = 0.17;
      stadion.set(t, { heboh: 0.3, reaksi: tawa });
      stadion.fokus([0, 0, Z], { rad: 4.5, arah: Math.PI });
      D.pasangMeriam(M, KIPER);
      D.pasangPemain(pemain.sayap, u < 0 ? GERAK.tendang(t - tk) : GERAK.terjengkang(u), { pos: [0, u > 0 ? 0.1 * Math.sin(clamp(u / 0.4) * 3.14) : 0, Z + (u > 0 ? 0.35 * out3(clamp(u / 0.4)) : 0)], ry: Math.PI, jungkir: [u > 0 ? -0.32 * smooth(clamp(u / 0.45)) : 0, 0, 0] });
      const f = (q) => (q < tk ? a : q < tk + ln ? busur(a, m, 0.2, (q - tk) / ln) : q < T6.kepala ? busur(m, s, 0.3, (q - tk - ln) / (T6.kepala - tk - ln)) : busur(s, [-1.5, 0.17, Z - 2], 1.4, clamp((q - T6.kepala) / 0.8)));
      bola.visible = true;
      bola.position.set(...f(t));
      bola.rotation.set(t * 17, 0, 0);
      if (u < 0 && t > tk) jejak(D, f, t, 8);
      percik(s, u, 12);
      if (u > 0.1) for (let i = 0; i < 5; i++) { const h = pemain.sayap.atasKepala(), q = t * 5 + i * 1.257; D.percik.titik([h[0] + 0.42 * Math.cos(q), h[1] + 0.12, h[2] + 0.42 * Math.sin(q)], 0.2 * clamp((u - 0.1) * 5)); } // bintang pusing
      const g = getar(t, T6.kepala, 0.04, 8);
      stage.aim([0.75 + g[0], 0.7 + g[1], Z - 3.9], [0.0, 0.98, Z], { fov: 40, turun: 0.2 });
      return { focus: 3.9, range: 1.5, lembut: 7, bloom: 0.45 };
    }
    // ---- meriam kiper diam total
    stadion.set(t, { heboh: 0.3, reaksi: tawa });
    stadion.fokus([0, 0, GZ + 2], { rad: 5.5, arah: 0.1 });
    D.pasangMeriam(M, KIPER);
    if (t < T6.gelinding) {
      const g = [0, 0, 0], O = KIPER.pos;
      PANTUL.forEach(([s, h, d], i) => {
        const u = t - s, H = [O[0] + h[0], h[1], O[2] + h[2]], A = [h[0] * 0.4 + 0.6 - i * 0.7, 0.6, O[2] + 7.5];
        if (u < -0.34 || u > 0.8) return;
        D.pasangBola(i, u < 0 ? busur(A, H, 0.25, 1 + u / 0.34) : [H[0] + d[0] * u, Math.max(0.17, H[1] + d[1] * 2.2 * u - 4.4 * u * u), H[2] + d[2] * u], [t * 13, t * 7, 0], u >= 0 && u < 0.07 ? [1.18, 1.18, 0.7] : 1);
        percik(H, u);
        const e = getar(t, s, 0.03, 9);
        g[0] += e[0];
        g[1] += e[1];
      });
      const sunyi = t >= T6.diam, k = sunyi ? seg(t, T6.diam, T6.gelinding) : seg(t, T6.kiper, T6.balik, smooth);
      sunyi ? stage.aim([1.9, 0.95, GZ + 8.6 - 0.6 * k], [0.35, 1.12, GZ + 1.3], { fov: 40, turun: 0.16 }) : stage.aim([-1.0 + 0.6 * k + g[0], 0.8 + g[1], GZ + 8.9 - 0.4 * k], [0.1, 1.1, GZ + 1.3], { fov: 42, turun: 0.18 });
      return { focus: 7, range: 3, lembut: 13, bloom: 0.45 };
    }
    { // bola menggelinding pelan, berhenti di depan roda, lalu kempes
      const R = [KIPER.pos[0], 0, KIPER.pos[2] + 1.35], k = 1 - Math.pow(1 - clamp((t - T6.gelinding + 0.25) / (T6.berhenti - T6.gelinding + 0.25)), 1.9), z = R[2] + 0.52 + 2.7 * (1 - k), e = seg(t, T6.kempes, T6.kempes + 0.75, smooth), h = e > 0 && e < 1 ? 0.03 * Math.sin(t * 45) : 0;
      const sy = lerp(1, 0.26, e) + h, sx = lerp(1, 1.2, e) - h;
      const x = R[0] - 0.75 * (1 - k);
      D.pasangBola(0, [x, 0.17 * sy, z], [0, 0, 0], [sx, sy, sx]);
      D.bolas[0].children.length || (D.bolas[0].rotation.x = e > 0 ? 0 : -(2.7 * k) / 0.17);
      D.bolas[0].rotation.y = 0;
      if (e > 0 && e < 1) for (let i = 0; i < 5; i++) { const u = (t * 3 + i / 5) % 1; D.asap.puff([x + 0.16 + 0.45 * u, 0.12 + 0.12 * u, z + 0.05], 0.03 + 0.08 * u, "#e8edf6", i, 0.5 * (1 - u) * (1 - e)); }
      stage.aim([R[0] - 0.75, 0.55, R[2] + 2.75 - 0.3 * seg(t, T6.gelinding, T6.akhir)], [R[0] - 0.05, 0.3, R[2] + 0.3], { fov: 42, turun: -0.04 });
      return { focus: 2.7, range: 1.2, lembut: 5, bloom: 0.42 };
    }
  };
}
