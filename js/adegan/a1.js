// Adegan 1, pembuka: fasad dan dua meriam pajangan, 11 meriam diam berjejer (kamera pelan dan megah), pemain MU pede, Mas Fans, sumbu berdesis.
import { ADEGAN, KATA } from "../data.js";
import { GERAK } from "../pemain.js";
import { AKSI, ulang } from "../aksi.js";
import { muka, pose } from "../masfans.js";
import { lerp, seg, smooth } from "../util.js";
import { jalur } from "./alat.js";

const w = (i) => KATA[i][1]; // awal kata ke-i
export const T1 = { barisan: 1.5, kaki: w(5) - 0.08, lari: w(9) - 0.1, mikir: w(12) - 0.08, gampang: w(15) - 0.15, fans: 9.36, tunggu: w(18) - 0.12, akhir: ADEGAN[0][1] };
export const JUDUL = [0.12, w(2), w(3), 3.55];
const X = (i) => (i - 5) * 1.85 + Math.sign(i - 5) * 0.5;

export function buat(D) {
  const { stage, stadion, meriam, pemain } = D;
  const K = {
    luar: jalur([[0, [0.6, 1.7, 121], [0, 6.2, 70], 50], [1.6, [0, 2.8, 107], [0, 4.6, 70], 50]]),
    baris: jalur([[1.45, [-14.4, 1.35, 4.2], [-4.6, 0.75, 0.4], 44], [3.7, [-15.8, 2.5, 5.2], [-4.5, 0.4, 0.4], 44]]),
  };
  // meriam selalu diam; hanya sumbu yang boleh menyala
  const barisan = (t, { menyala = false, laras = 0.08 } = {}) => meriam.forEach((m, i) => {
    D.pasangMeriam(m, { pos: [X(i), 0, 0], laras, skala: i === 5 ? 1.5 : 1 });
    if (!menyala) return;
    D.percik.sumbu(t, m.ujungSumbu(), i, i === 5 ? 1.5 : 1);
    D.asap.kepul(t, T1.tunggu - 1, 99, m.ujungSumbu(), [0, 0.6, -0.15], { k: 0.5, laju: 9, umur: 1.1, benih: i + 40 });
  });
  const H = 10, hx = X(H);
  return (t) => {
    if (t < T1.barisan) {
      stadion.set(t, { tempat: "luar", kabut: 0.0032 });
      stadion.fokus([0, 0, 86], { rad: 15, arah: 0 });
      D.pajangan.forEach((m, i) => D.pasangMeriam(m, { ry: i ? -0.35 : 0.35, laras: 0.22 }));
      const k = K.luar(t);
      stage.aim(k.p, k.at, { fov: k.fov });
      return { focus: 28, range: 40, bloom: 0.5, whip: seg(t, T1.barisan - 0.14, T1.barisan) };
    }
    if (t < T1.kaki) {
      stadion.set(t, { heboh: 0.35 });
      stadion.fokus([-3.5, 0, 0], { rad: 12, arah: -0.8, utama: 0.9 });
      barisan(t);
      const k = K.baris(t);
      stage.aim(k.p, k.at, { fov: k.fov, turun: 0.3 });
      return { focus: 14, range: 9, lembut: 22, bloom: 0.5, whip: 1 - seg(t, T1.barisan, T1.barisan + 0.16) };
    }
    if (t < T1.mikir) { // "nggak punya kaki, nggak bisa lari": kamera pelan menyusuri roda; pemain MU berlari melewati meriam yang diam
      const k = seg(t, T1.kaki, T1.mikir, smooth), v = t - T1.lari;
      stadion.set(t);
      stadion.fokus([hx, 0, 0], { rad: 5.5, arah: 0.7 });
      barisan(t);
      if (v > -0.1) D.pasangPemain(pemain.sayap, GERAK.pemanasan(t * 1.5, 0), { pos: [hx + 2.5 - 2 * v, 0, 1.75], ry: -1.45 });
      stage.aim([hx + lerp(2.4, 3.5, k), lerp(0.4, 0.8, k), lerp(2.7, 4.7, k)], [hx + lerp(0.35, 0.2, k), lerp(0.5, 0.62, k), lerp(0, 0.2, k)], { fov: 38, turun: lerp(0.26, 0.32, k) });
      return { focus: lerp(3.7, 6.2, k), range: 1.9, lembut: 8, bloom: 0.42 };
    }
    if (t < T1.gampang) { // "nggak bisa mikir": Bruno menatap moncong, meriam tetap dingin
      const u = t - T1.mikir;
      stadion.set(t);
      stadion.fokus([hx, 0, 1.3], { rad: 4, arah: 1 });
      barisan(t);
      D.pasangPemain(pemain.bruno, { ...GERAK.bengong(t, 2), kepala: [12, 0, 8 * Math.sin(u * 4)] }, { pos: [hx + 0.05, 0, 2.35], ry: Math.PI - 0.35 });
      stage.aim([hx + 4.5 - 0.3 * u, 0.85, 3.2], [hx + 0.05, 0.78, 1.45], { fov: 38, turun: 0.24 });
      return { focus: 4.6, range: 1.8, lembut: 7, bloom: 0.42 };
    }
    if (t < T1.fans) { // pemain MU, yakin menang
      const u = t - T1.gampang, P = [["bruno", 0, 1.25, 0], ["bek", -0.78, 0.25, 0.12], ["sayap", 0.8, 0.3, -0.12], ["botak", -1.42, -0.85, 0.16], ["kuncir", 1.45, -0.85, -0.16]];
      stadion.set(t, { heboh: 0.4 });
      stadion.fokus([0, 0, 0], { rad: 4.5, arah: 0 });
      P.forEach(([n, x, z, ry], i) => {
        const g = GERAK.pede(t, i * 1.3);
        if (i === 0) Object.assign(g, muka({ bangga: 1, kedip: seg(u, 0.78, 0.86) * (1 - seg(u, 1.0, 1.08)) }));
        D.pasangPemain(pemain[n], g, { pos: [x, 0, z], ry });
      });
      stage.aim([0.25 - 0.3 * u, 0.62, 6.1 - 0.4 * u], [0, 0.82, 0.2], { fov: 36, turun: 0.26 });
      return { focus: 5.1, range: 2.6, lembut: 12, bloom: 0.42 };
    }
    if (t < T1.tunggu) { // Mas Fans di blok tim tamu
      const u = t - T1.fans, [x, y, z] = D.tempat.pos, r = D.tempat.ry, d = 3.0 - 0.3 * u, sd = Math.sin(r + 0.12), cd = Math.cos(r + 0.12);
      stadion.set(t, { heboh: 0.4, tamu: 0.75, rumput: false });
      stadion.fokus([x, 0, z], { rad: 9, arah: r, utama: 0.5 });
      D.fans.visible = true;
      D.masFans.apply(ulang(AKSI.lompat({ ...muka({ gembira: 1 }) }), 0.12 + u * 0.95));
      stage.aim([x + sd * d, y + 1.15, z + cd * d], [x, y + 0.86, z], { fov: 40, turun: 0.12 });
      return { focus: d, range: 1.0, lembut: 4.5, bloom: 0.42 };
    }
    { // tunggu sampai akhir: sumbu menyala, laras naik pelan, kamera merayap ke moncong
      const u = t - T1.tunggu;
      stadion.set(t, { heboh: 0.2 });
      stadion.fokus([0, 0, 0.5], { rad: 6, arah: 0 });
      barisan(t, { menyala: true, laras: lerp(0, 0.06, seg(u, 0.2, 2, smooth)) });
      stage.aim([1.9 - 0.45 * u, 0.95 + 0.1 * u, 8.2 - 0.75 * u], [0, 1.0, 0], { fov: 38, turun: 0.22 });
      return { focus: 6.1 - 0.75 * u, range: 2.4, lembut: 12, bloom: 0.55 };
    }
  };
}
