// Adegan 2, kick-off: pemanasan, peregangan, selfie; meriam langsung menembak, kiper terseret bola ke jaring, 7' 1-0.
import { ADEGAN, KATA } from "../data.js";
import { tembak } from "../meriam.js";
import { GERAK } from "../pemain.js";
import { LAP } from "../stadion.js";
import { clamp, in2, lerp, out3, seg, smooth } from "../util.js";
import { getar } from "./alat.js";

const I0 = KATA.findIndex(([, a]) => Math.abs(a - ADEGAN[1][0]) < 0.01), w = (i) => KATA[I0 + i][1];
// kata: Peluit0 bunyi1 Pemain2 MU3 pemanasan4 peregangan5 foto6 Meriam7 Langsung8 nembak9 Menit10 tujuh11 satu-nol12 MU13 kebobolan14 ...
export const T2 = { mulai: ADEGAN[1][0], lari: w(2) - 0.08, regang: w(5) - 0.08, foto: w(6) - 0.1, jepret: w(6) + 0.42, meriam: w(7) - 0.08, dor: w(9) + 0.34, terbang: w(9) + 0.66, kena: w(9) + 1.04, skor: w(12) - 0.12, bengong: w(13) - 0.1, akhir: ADEGAN[1][1] };
export const SKOR = (t) => (t < T2.skor + 0.25 ? { menit: t < T2.dor ? "1'" : "7'", a: 0, b: 0 } : { menit: "7'", a: 1, b: 0, nyala: 0.5 + 0.5 * Math.cos((t - T2.skor - 0.25) * 14) * Math.exp(-(t - T2.skor) * 0.5) });

const reaksi = [{ jenis: "dentum", mulai: T2.dor, lama: 1.2, asal: [0, -14] }, { jenis: "gol", mulai: T2.kena, lama: 4.5, asal: [0, -LAP.z] }];

export function buat(D) {
  const { stage, stadion, meriam, pemain, bola } = D, M = meriam[4], MZ = -12, GZ = -LAP.z;
  const isiMeriam = (t, u) => {
    const letak = { pos: [0, 0, MZ], ry: Math.PI, laras: 0.06 };
    D.pasangMeriam(M, letak);
    const p = M.moncong(), d = M.arah(); // asap keluar dari tempat moncong saat meledak
    M.apply({ ...letak, ...tembak(u) });
    if (u < 0) (D.percik.sumbu(t, M.ujungSumbu(), 5), D.asap.kepul(t, T2.meriam - 1, 99, M.ujungSumbu(), [0, 0.6, 0.15], { k: 0.5, laju: 9, umur: 1.1, benih: 5 }));
    D.asap.tembak(u, p, d, { benih: 7, k: 0.8 });
    D.kilat(u, p, 1.2, d);
  };
  const jalurBola = (t) => {
    const k = clamp((t - T2.dor) / (T2.kena - T2.dor));
    return [0.15 * Math.sin(k * 2), 0.85 + 0.75 * Math.sin(Math.PI * k * 0.62), lerp(MZ - 1.4, GZ + 1.3, k)];
  };
  return (t) => {
    const s = SKOR(t);
    stadion.skor.set(s);
    if (t < T2.lari) { // peluit: bola di titik tengah
      const u = t - T2.mulai;
      stadion.set(t, { heboh: 0.7 });
      stadion.fokus([0, 0, 0], { rad: 5, arah: 0 });
      bola.visible = true;
      bola.position.set(0, 0.17, 0);
      bola.rotation.set(0.4, 0.5, 0);
      ["bek", "bruno", "sayap", "botak", "kuncir"].forEach((n, i) => D.pasangPemain(pemain[n], GERAK.pemanasan(t, i * 1.25), { pos: [(i - 2) * 0.82, 0, -3.2 - (i % 2) * 1.1], ry: 0 }));
      stage.aim([0.4 - 0.3 * u, 0.24 + 0.08 * u, 1.75 - 0.2 * u], [0, 0.6, -3], { fov: 40, turun: 0.2 });
      return { focus: lerp(1.75, 4.7, seg(u, 0.35, 0.8, smooth)), range: 0.9, lembut: 5, bloom: 0.45 };
    }
    if (t < T2.foto) { // lari di tempat, lalu peregangan
      const rg = t >= T2.regang, u = t - (rg ? T2.regang : T2.lari), P = [["bruno", 0, 0.9, 0.05], ["bek", -0.95, -0.1, 0.15], ["sayap", 0.98, -0.05, -0.12], ["botak", -1.75, -1.5, 0.1], ["kuncir", 1.7, -1.45, -0.1]];
      stadion.set(t, { heboh: 0.4 });
      stadion.fokus([0, 0, 0], { rad: 4.5, arah: 0 });
      P.forEach(([n, x, z, ry], i) => D.pasangPemain(pemain[n], rg ? GERAK.regang(t, i % 2 ? 0 : Math.PI * 0.9) : GERAK.pemanasan(t, i * 1.1), { pos: [x, 0, z], ry }));
      rg ? stage.aim([-0.9 + 0.3 * u, 0.8, 6.1], [0, 0.82, 0], { fov: 36, turun: 0.24 }) : stage.aim([1.1 - 0.5 * u, 0.5, 6.1 - 0.3 * u], [0, 0.82, 0], { fov: 36, turun: 0.26 });
      return { focus: 5.3, range: 2.6, lembut: 11, bloom: 0.42 };
    }
    if (t < T2.meriam) { // selfie ramai-ramai
      const u = t - T2.foto, f = t - T2.jepret;
      stadion.set(t, { heboh: 0.4 });
      stadion.fokus([0, 0, 0], { rad: 3.5, arah: 0 });
      D.hp.visible = true;
      D.pasangPemain(pemain.kuncir, GERAK.selfie(t), { pos: [0.12, 0, 0.75], ry: -0.05 });
      D.hp.hadap(0.25, -0.12, f > 0 && f < 0.2 ? 1 - f / 0.2 : 0);
      [["bruno", 0.78, 0.25, -0.25], ["sayap", -0.72, 0.05, 0.3], ["bek", 0.3, -0.75, 0]].forEach(([n, x, z, ry], i) => D.pasangPemain(pemain[n], { ...GERAK.pede(t, i), gembira: 1, bangga: 0, kepala: [-4, i % 2 ? -10 : 9, 0] }, { pos: [x, 0, z], ry }));
      stage.aim([-0.35 + 0.15 * u, 1.05, 4.5 - 0.15 * u], [-0.05, 0.95, 0.2], { fov: 36, turun: 0.2 });
      return { focus: 3.8, range: 1.5, lembut: 7, bloom: 0.42 + (f > 0 && f < 0.25 ? 2.6 * (1 - f / 0.25) : 0) };
    }
    if (t < T2.terbang) { // meriam diam, sumbu habis, lalu DOR
      const u = t - T2.dor, g = getar(t, T2.dor, 0.09, 6), a = seg(t, T2.meriam, T2.dor - 0.2, smooth);
      stadion.set(t, { heboh: 0.25, reaksi });
      stadion.fokus([0, 0, MZ - 1], { rad: 5, arah: Math.PI });
      isiMeriam(t, u);
      stage.aim([lerp(-3.3, -4.7, a) + g[0], lerp(0.7, 0.95, a) + g[1], MZ - lerp(3.6, 4.2, a)], [0, 0.82, MZ - lerp(0.35, 0.7, a)], { fov: lerp(36, 42, a), turun: 0.2 });
      return { focus: 5.9, range: 2.8, lembut: 9, bloom: 0.5 };
    }
    if (t < T2.skor) { // bola menyeret kiper ke jaring
      const u = t - T2.kena, b = jalurBola(t), k = pemain.kiper, g = getar(t, T2.kena + 0.12, 0.07, 6);
      stadion.set(t, { heboh: 0.35, reaksi });
      stadion.fokus([0, 0, GZ + 1], { rad: 5, arah: 0 });
      let zb = b[2], yb = b[1];
      if (u > 0) {
        const q = out3(clamp(u / 0.16)), z = GZ + 1.05 - 2.55 * q + 0.55 * smooth(clamp((u - 0.25) / 0.5)), jatuh = in2(clamp((u - 0.35) / 0.4));
        zb = z + 0.42;
        yb = lerp(1.0, 0.5, jatuh);
        D.pasangPemain(k, GERAK.terpental(t), { pos: [0, lerp(0.42, 0.02, jatuh), z], jungkir: [-0.32 * q - 0.12 * jatuh, 0, 0] });
      } else D.pasangPemain(k, GERAK.siaga(t), { pos: [0, 0, GZ + 1.05] });
      stadion.gawang.jauh.jaring(u - 0.08, [0, 1.0], 1.25);
      bola.visible = true;
      bola.position.set(b[0] * (u > 0 ? 0 : 1), yb, zb);
      bola.rotation.set(-t * 22, 0, 0);
      if (u < 0) for (let i = 1; i < 12; i++) { const c = jalurBola(t - i * 0.014); D.asap.puff(c, 0.1 + 0.012 * i, "#dfe6f4", i, 0.5 * (1 - i / 12)); }
      const a = seg(t, T2.terbang, T2.kena, out3);
      stage.aim([1.5 + g[0], 0.75 + g[1], GZ + lerp(8.5, 5.9, a) - 0.35 * Math.max(0, u)], [0, 1.0, GZ], { fov: 40, turun: 0.2 });
      return { focus: 6.4, range: 2.6, lembut: 12, bloom: 0.45, whip: 0.8 * (1 - seg(t, T2.terbang, T2.terbang + 0.12)) };
    }
    if (t < T2.bengong) { // papan skor
      const u = t - T2.skor, z = seg(u, 0, 1.5, smooth);
      stadion.set(t, { heboh: 0.6, reaksi });
      stadion.fokus([0, 0, -20], { rad: 8 });
      stage.aim([lerp(-3, 0, z), 4.2, lerp(3, -2.5, z)], [0, 13.9, -45], { fov: 42, roll: lerp(-0.05, 0, z) });
      return { focus: 45, range: 30, bloom: 0.6 };
    }
    { // pemain MU membeku di tengah pemanasan
      const u = t - T2.bengong, beku = T2.bengong, P = [["bruno", 0, 1.0, 0.08, "kaget"], ["bek", -0.95, 0.0, 0.2, "bengong"], ["sayap", 0.98, 0.05, -0.2, "kaget"], ["botak", -1.6, -1.35, 0.15, "bengong"], ["kuncir", 1.55, -1.3, -0.15, "bengong"]];
      stadion.set(t, { heboh: 0.45, reaksi });
      stadion.fokus([0, 0, 0], { rad: 4.5, arah: 0 });
      P.forEach(([n, x, z, ry, g], i) => D.pasangPemain(pemain[n], u < 0.3 + i * 0.07 ? GERAK.pemanasan(beku + Math.min(u, 0.2), i) : GERAK[g](t, i), { pos: [x, 0, z], ry }));
      const k = smooth(clamp(u / 3.6));
      stage.aim([lerp(0.9, -0.1, k), lerp(0.7, 0.95, k), lerp(6.4, 4.8, k)], [0, lerp(0.82, 0.95, k), 0.1], { fov: 36, turun: 0.24 });
      return { focus: lerp(5.5, 3.9, k), range: 2.8, lembut: 11, bloom: 0.42 };
    }
  };
}
