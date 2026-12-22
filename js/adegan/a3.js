// Adegan 3, sundulan moncong: umpan silang, bola membentur moncong meriam yang diam, ulangan lambat, 32' 2-0, tiga bek bengong.
import { ADEGAN, KATA } from "../data.js";
import { tembak } from "../meriam.js";
import { GERAK } from "../pemain.js";
import { LAP } from "../stadion.js";
import { clamp, lerp, outBack, seg, smooth } from "../util.js";
import { busur, getar, jejak, papanSkor, tulisan } from "./alat.js";

const w = (i) => KATA[i][1];
export const T3 = { mulai: ADEGAN[2][0], silang: 26.98, potong: 27.56, kena: w(44) + 0.08, gol: w(44) + 0.42, ulang: 29.6, ulangAkhir: 31, moncong: 31.02, skor: w(49) - 0.1, bek: 33.4, bengong: w(53), tanya: w(54) - 0.02, akhir: ADEGAN[2][1] };
const GZ = -LAP.z, C = { pos: [0.75, 0, GZ + 5.2], ry: Math.PI - 0.62, laras: 0.3 }, S = { pos: [13.5, 0, GZ + 6.5], ry: -Math.PI / 2 - 0.1, laras: 0.62 };
const reaksi = [{ jenis: "gol", mulai: T3.gol, lama: 4.2, asal: [0, GZ] }];

export function buat(D) {
  const { stadion, stage, meriam, pemain, bola } = D, M = meriam[2], P = meriam[7];
  const tanda = ["?", "?", "?"].map(() => { const m = tulisan(stage.scene, "?", 0.62, { warna: "#ffd91a", tepi: "#10131f" }); m.visible = false; return m; });
  let B = null, A = null;
  const jalan = (t) => { // seluruh lintasan bola sebagai fungsi waktu adegan
    if (t < T3.kena) return busur(A, B, 2.6, clamp((t - T3.silang) / (T3.kena - T3.silang)));
    const k = (t - T3.kena) / (T3.gol - T3.kena);
    if (k < 1) return busur(B, [-1.15, 1.25, GZ - 0.2], 0.25, k);
    const v = t - T3.gol, j = clamp(v / 0.35);
    return [-1.15 + 0.1 * j, Math.max(0.17, lerp(1.25, 0.9, j) - 3.2 * Math.max(0, v - 0.25) ** 2), GZ - 0.2 - 1.35 * Math.sin(Math.min(1, v / 0.16) * 1.57) + 0.4 * smooth(clamp((v - 0.25) / 0.6))];
  };
  const pasang = (t, q) => { // q = waktu lintasan (dipakai juga oleh ulangan)
    bola.visible = true;
    bola.position.set(...jalan(q));
    bola.rotation.set(q * 9, q * 4, 0);
    const u = q - T3.kena;
    if (u >= 0 && u < 0.35) for (let i = 0; i < 16; i++) { // percikan kecil
      const a = i * 2.4, r = 0.18 + u * (1.4 + (i % 4) * 0.5);
      D.percik.titik([B[0] + Math.cos(a) * r, B[1] + Math.sin(a) * r - 1.6 * u * u, B[2] + Math.sin(a * 1.7) * r * 0.5], 0.12 * (1 - u / 0.35));
    }
    if (u >= 0) D.asap.puff(B, 0.12 + 0.5 * Math.min(1, u * 4), "#d8dee9", 1, 0.45 * clamp(1 - u * 3));
    stadion.gawang.jauh.jaring(q - T3.gol, [-1.15, 1.2], 1.1);
  };
  return (t) => {
    for (const m of tanda) m.visible = false;
    D.pasangMeriam(P, S);
    A ??= P.moncong();
    D.pasangMeriam(M, C);
    B ??= M.moncong().map((v, i) => v + M.arah()[i] * 0.16);
    const dor = P.arah();
    if (t < T3.potong) { // meriam di sisi lapangan mengirim umpan silang
      const u = t - T3.silang, g = getar(t, T3.silang, 0.05, 7);
      stadion.set(t, { heboh: 0.35 });
      stadion.fokus([S.pos[0], 0, S.pos[2]], { rad: 5, arah: 0.4 });
      P.apply({ ...S, ...tembak(u) });
      if (u < 0) D.percik.sumbu(t, P.ujungSumbu(), 3);
      D.asap.tembak(u, A, dor, { benih: 11, k: 0.55 });
      D.kilat(u, A, 0.8, dor);
      if (u >= 0) (bola.visible = true), bola.position.set(...jalan(t)), jejak(D, jalan, t, 8);
      const k = seg(t, T3.mulai, T3.potong, smooth);
      stage.aim([S.pos[0] + 2.2 + g[0], 0.75 + 0.35 * k + g[1], S.pos[2] + 5.4], [S.pos[0] - 1.0 - 0.8 * k, 1.05 + 0.5 * k, S.pos[2] - 0.6], { fov: 42, turun: 0.26 });
      return { focus: 5.7, range: 3, lembut: 12, bloom: 0.45, whip: 0.8 * (1 - seg(t, T3.mulai, T3.mulai + 0.14)) };
    }
    if (t < T3.ulang) { // bola melayang masuk, dung, gol
      const u = t - T3.kena, g = getar(t, T3.kena, 0.035, 8);
      stadion.set(t, { heboh: 0.35, reaksi });
      stadion.fokus([0, 0, GZ + 3], { rad: 6.5, arah: 0.45 });
      pasang(t, t);
      if (t < T3.gol) jejak(D, jalan, t, 9);
      D.pasangPemain(pemain.kiper, t < T3.gol + 0.15 ? GERAK.siaga(t) : GERAK.bengong(t), { pos: [0.55, 0, GZ + 0.5], ry: 0 });
      D.pasangPemain(pemain.bek, t < T3.kena + 0.2 ? GERAK.siaga(t, 2) : GERAK.kaget(t), { pos: [-0.75, 0, GZ + 2.7], ry: 0.7 });
      const k = seg(t, T3.potong, T3.ulang, smooth);
      stage.aim([4.5 - 0.3 * k + g[0], 0.95 + g[1], GZ + 10.4 - 0.6 * k], [1.25 - 0.35 * k, 1.2, GZ + 3.6 - 0.4 * k], { fov: 44, turun: 0.04 });
      return { focus: 6, range: 4.5, lembut: 14, bloom: 0.45 };
    }
    if (t < T3.ulangAkhir) { // ulangan gerak lambat dari dekat
      const k = (t - T3.ulang) / (T3.ulangAkhir - T3.ulang), q = lerp(T3.kena - 0.085, T3.kena + 0.075, k), z = smooth(k);
      stadion.set(t, { heboh: 0.35, reaksi });
      stadion.fokus(C.pos, { rad: 4, arah: 0.9 });
      pasang(t, q);
      const m = M.moncong();
      stage.aim([m[0] + 2.5 - 0.5 * z, m[1] - 0.2, m[2] - 3.4 + 0.3 * z], [m[0] - 0.05, m[1] - 0.22, m[2] + 0.25], { fov: 40, turun: 0 });
      return { focus: 3.9, range: 1.5, lembut: 5, bloom: 0.5, whip: 0.7 * (1 - seg(t, T3.ulang, T3.ulang + 0.12)) };
    }
    if (t < T3.skor) { // "pakai moncong": meriam dingin, bola sudah di jaring
      const u = t - T3.moncong;
      stadion.set(t, { heboh: 0.35 });
      stadion.fokus(C.pos, { rad: 4, arah: Math.PI - 0.5 });
      pasang(t, T3.gol + 3);
      const m = M.moncong();
      stage.aim([m[0] - 1.0 + 0.2 * u, m[1] + 0.02, m[2] - 2.7 + 0.45 * u], [m[0] - 0.05, m[1] - 0.12, m[2]], { fov: 40, turun: 0.1 });
      return { focus: 2.7 - 0.4 * u, range: 1.1, lembut: 4.5, bloom: 0.42 };
    }
    if (t < T3.bek) { // papan skor utuh, meriam diam di depannya
      D.pasangMeriam(M, { ry: 0.5, laras: 0.12, pos: [0, 0, -0.4] });
      return papanSkor(D, t, T3.skor, { sisi: -1, reaksi: [{ jenis: "gol", mulai: T3.gol, lama: 6, asal: [0, GZ] }] });
    }
    { // tiga bek: kepala miring bersamaan, lalu tanda tanya
      const u = t - T3.bek, mi = t < T3.bengong ? 0 : 17 * outBack(clamp((t - T3.bengong) / 0.4), 1.6), balas = 17 * 2 * smooth(seg(t, 36.95, 37.3)), diam = clamp(u / 0.25);
      stadion.set(t, { heboh: 0.4 });
      stadion.fokus([0, 0, 0], { rad: 4, arah: 0 });
      [["bek", -0.74], ["botak", 0, 0.12], ["kuncir", 0.74]].forEach(([n, x, z = 0], i) => {
        const p = GERAK.bengong(t, i * 0.4), sq = 0.035 * Math.sin(clamp((t - T3.bengong + 0.14) / 0.3) * Math.PI);
        p.kepala = [-3, mi - balas + 1.2 * Math.sin(t * 1.3 + i), 0];
        p.skala = 1 - sq;
        p.kaget = 0.9 * diam;
        const kd = (t * 0.55 + 0.1) % 1;
        p.kedip = kd > 0.94 ? 1 : 0;
        D.pasangPemain(pemain[n], p, { pos: [x, 0, z], ry: -x * 0.12 });
        const v = t - T3.tanya - i * 0.09, h = pemain[n].atasKepala();
        tanda[i].visible = v > 0;
        tanda[i].position.set(h[0] * 0.92, h[1] + 0.42 + 0.035 * Math.sin(t * 3.4 + i), h[2] + 0.1);
        tanda[i].rotation.set(0, 0, 0.16 * Math.sin(t * 2.6 + i * 1.3));
        tanda[i].scale.setScalar(1.2 * outBack(clamp(v / 0.32), 2.4) + 0.001);
      });
      const k = seg(t, T3.bek, T3.akhir, smooth);
      stage.aim([lerp(-0.25, 0.08, k), 0.72, lerp(5.8, 5.15, k)], [lerp(-0.2, 0.06, k), 0.98, 0], { fov: 38, turun: 0.24 });
      return { focus: lerp(5.6, 4.8, k), range: 1.8, lembut: 9, bloom: 0.42, whip: 0.7 * (1 - seg(t, T3.bek, T3.bek + 0.12)) };
    }
  };
}
