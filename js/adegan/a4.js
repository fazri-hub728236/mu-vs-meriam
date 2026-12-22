// Adegan 4, penalti nomor 8 lewat celah sempit, 45+4' 2-1, Mas Fans "COMEBACK", lalu duduk dulu.
import { ADEGAN, KATA } from "../data.js";
import { AKSI, ulang } from "../aksi.js";
import { mixPose, muka, pose } from "../masfans.js";
import { GERAK } from "../pemain.js";
import { tangan } from "../properti.js";
import { LAP } from "../stadion.js";
import { clamp, lerp, out3, outBack, seg, smooth } from "../util.js";
import { busur, diTribun, getar, jejak, papanSkor } from "./alat.js";

const w = (i) => KATA[i][1], GZ = -LAP.z;
export const T4 = { mulai: ADEGAN[3][0], taruh: 39.6, mundur: 40.75, wajah: w(63) - 0.08, lari: 41.72, tendang: w(64) - 0.02, gol: w(64) + 0.24, skor: w(65) - 0.1, fans: 44.42, lompat: w(69), duduk: w(72) - 0.12, turun: 49.0, akhir: ADEGAN[3][1] };
/** meriam kiper melintang, nyaris menutup seluruh mulut gawang; celahnya hanya sudut kiri atas */
export const KIPER = { pos: [0.25, 0, GZ + 1.3], ry: Math.PI / 2, laras: 0.05 };
export const CELAH = [-2.32, 1.86, GZ];
export const TITIK = [0, 0.17, GZ + 6.4];

/** Mas Fans dengan syal dan balon; dipakai lagi di adegan 5. naik 0..1 = syal terangkat */
export function fansBalon(D, t, p, { syal = true, pecah = -1, tempel = null, besar = 0.66 } = {}) {
  D.fans.visible = true;
  D.masFans.apply(p);
  const L = tangan(D.masFans, "L"), R = tangan(D.masFans, "R"), k = diTribun(D);
  const r = D.tempat.ry, bk = 0.42 * (p.ulur > 0.1 ? p.ulur / 0.5 : 0);
  if (syal) D.syal.set(t, R, L, { lebar: 0.2, lendut: 0.06 * (1 - bk * 2), dorong: [-Math.sin(r) * bk, 0.36 * bk, -Math.cos(r) * bk] });
  const g = [0.05 * Math.sin(t * 1.7), 0.03 * Math.sin(t * 2.3)], a = tempel ?? [-0.42, 1.5, 0.12], n = k([a[0] + g[0], a[1] + g[1], a[2]]);
  D.balon.set(t, R, n, { ry: D.tempat.ry + 0.2, besar, pecah });
}

export function buat(D) {
  const { stadion, stage, meriam, pemain, bola } = D, M = meriam[5], K = diTribun(D);
  const terbang = (t) => {
    const k = (t - T4.tendang) / (T4.gol - T4.tendang);
    if (k < 1) return busur(TITIK, CELAH, 0.25, clamp(k));
    const v = t - T4.gol;
    return [CELAH[0] + 0.2 * clamp(v * 3), Math.max(0.17, CELAH[1] - 3 * Math.max(0, v - 0.12) ** 2), GZ - 1.35 * Math.sin(Math.min(1, v / 0.14) * 1.57) + 0.3 * smooth(clamp((v - 0.2) / 0.5))];
  };
  const reaksi = [{ jenis: "golMU", mulai: T4.gol, lama: 8, asal: [0, GZ] }];
  const siap = pose({ ulur: 0.06, tL: [0.3, -0.2, 0.74, 0.4, -0.4, 0.8, 0.4, 0.7, 0, 0.85, 0], tR: [-0.3, -0.2, 0.74, -0.4, -0.4, 0.8, -0.4, 0.7, 0, 0.85, 0], dada: [-3, 0, 0], ...muka({ gembira: 0.9 }) });
  const pegang = { tL: [0.17, -0.3, 0.56, -0.3, -0.8, 0.3, 0.3, 0.2, 1, 0.75, 0], tR: [-0.24, -0.24, 0.7, 0, -0.4, 0.9, -0.5, 0.8, 0, 0.85, 0] };
  return (t) => {
    if (t < T4.taruh) { // nomor 8 berlari kecil membawa bola, papan skor 45+4'
      const u = t - T4.mulai, p = GERAK.pemanasan(t * 1.15, 0);
      Object.assign(p, { tL: [0.13, -0.3, 0.62, -0.5, -0.8, 0.1, 0.8, -0.4, 0, 0.25, 0], tR: [-0.13, -0.3, 0.62, 0.5, -0.8, 0.1, -0.8, -0.4, 0, 0.25, 0] }, muka({ bangga: 0.7, tegang: 0.4 }));
      D.pasangPemain(pemain.bruno, p, { pos: [0, 0, 0.7 * u] });
      const L = tangan(pemain.bruno, "L"), R = tangan(pemain.bruno, "R");
      bola.visible = true;
      bola.position.set((L[0] + R[0]) / 2, (L[1] + R[1]) / 2 + 0.02, (L[2] + R[2]) / 2 + 0.05);
      bola.rotation.set(0.3, 0.6, 0);
      const fx = papanSkor(D, t, T4.mulai, { sisi: 1 });
      return { ...fx, focus: 6.1 - 1.0 * u, whip: 0.8 * (1 - seg(t, T4.mulai, T4.mulai + 0.14)) };
    }
    if (t < T4.wajah || (t >= T4.lari && t < T4.skor)) { // kamera rendah dari belakang bola
      const g = getar(t, T4.gol, 0.03, 8), tb = t < T4.wajah, u = t - T4.tendang;
      stadion.set(t, { heboh: 0.3, reaksi });
      stadion.fokus([0, 0, GZ + 5], { rad: 7.5, arah: 0.1 });
      D.pasangMeriam(M, KIPER);
      stadion.gawang.jauh.jaring(t - T4.gol, [CELAH[0] + 0.15, CELAH[1]], 0.9);
      if (tb) { // menaruh bola, lalu mundur
        const k = seg(t, 39.65, 40.18, smooth) * (1 - seg(t, 40.45, 40.85, smooth)), m = seg(t, T4.mundur, T4.wajah, smooth), jl = m > 0 && m < 1 ? 0.05 * Math.sin(t * 17) : 0;
        const p = GERAK.taruh(t, k);
        p.kL = [0.02, jl * 2, Math.max(0, jl), 0];
        p.kR = [-0.02, -jl * 2, Math.max(0, -jl), 0];
        const letak = { pos: [0.02 + 0.55 * m, 0, TITIK[2] + 0.55 + 0.7 * m], ry: Math.PI - 0.1 };
        D.pasangPemain(pemain.bruno, p, letak);
        const L = tangan(pemain.bruno, "L"), R = tangan(pemain.bruno, "R"), h = seg(t, 40.1, 40.22);
        bola.visible = true;
        bola.position.set(lerp((L[0] + R[0]) / 2, TITIK[0], h), lerp((L[1] + R[1]) / 2 - 0.05, TITIK[1], h), lerp((L[2] + R[2]) / 2, TITIK[2], h));
        const c = t - T4.taruh;
        stage.aim([-1.0 + 0.12 * c, 0.42, TITIK[2] + 3.3 - 0.15 * c], [0.15, 0.95, TITIK[2] - 2], { fov: 42, turun: 0.2 });
        return { focus: 3.1, range: 2.4, lembut: 16, bloom: 0.42 };
      }
      const maju = seg(t, T4.lari, T4.tendang - 0.05);
      D.pasangPemain(pemain.bruno, u < 0.75 ? GERAK.tendang(u) : GERAK.sorak(t), { pos: [0.57 - 0.4 * maju, 0, TITIK[2] + 1.25 - 0.78 * maju], ry: Math.PI - 0.1 });
      const b = u < 0 ? TITIK : terbang(t);
      bola.visible = true;
      bola.position.set(...b);
      bola.rotation.set(-t * 20 * (u > 0), 0, 0);
      if (u > 0 && t < T4.gol) jejak(D, (q) => (q < T4.tendang ? TITIK : terbang(q)), t, 9);
      const z = seg(t, T4.tendang, T4.skor, out3);
      stage.aim([-1.0 - 0.5 * z + g[0], 0.42 + 0.3 * z + g[1], TITIK[2] + 3.0 - 1.5 * z], [lerp(0.05, -0.9, z), lerp(0.95, 1.05, z), GZ + lerp(5, 2, z)], { fov: 42, turun: lerp(0.16, 0, z) });
      return { focus: lerp(3.2, 8, z), range: 3, lembut: 16, bloom: 0.42 };
    }
    if (t < T4.lari) { // wajah nomor 8, tegang
      const u = t - T4.wajah;
      stadion.set(t, { heboh: 0.25 });
      stadion.fokus([0.5, 0, TITIK[2] + 1.2], { rad: 3.5, arah: Math.PI });
      const p = GERAK.taruh(t, 0);
      p.dada = [8 + 1.5 * Math.sin(t * 11), 0, 0];
      p.kepala = [-2, 0, 0];
      D.pasangPemain(pemain.bruno, p, { pos: [0.57, 0, TITIK[2] + 1.25], ry: Math.PI - 0.1 });
      stage.aim([0.85, 0.95, TITIK[2] - 1.35 + 0.25 * u], [0.55, 1.02, TITIK[2] + 1.2], { fov: 38, turun: 0.14 });
      return { focus: 2.4, range: 0.9, lembut: 4.5, bloom: 0.42 };
    }
    if (t < T4.fans) { // papan skor utuh, nomor 8 selebrasi di depannya
      D.pasangPemain(pemain.bruno, GERAK.sorak(t), { pos: [0, 0, 0.1], ry: 0.15 * Math.sin(t * 5) });
      D.pasangPemain(pemain.sayap, GERAK.sorak(t, 0.35), { pos: [-1.05, 0, -0.75], ry: 0.3 });
      D.pasangPemain(pemain.kuncir, GERAK.sorak(t, 0.7), { pos: [1.05, 0, -0.75], ry: -0.3 });
      return papanSkor(D, t, T4.skor, { sisi: 1, reaksi });
    }
    // ---- Mas Fans di tribun
    const [x, , z] = D.tempat.pos, r = D.tempat.ry, tenang = seg(t, T4.duduk, T4.duduk + 0.5, smooth);
    stadion.fokus([x, 0, z], { rad: 9, arah: r, utama: 0.5 });
    stadion.set(t, { heboh: 0.3, tamu: 0.3, rumput: false, lirik: t >= T4.duduk - 0.2 ? { x, z, rad: 5.5, kuat: seg(t, T4.duduk - 0.2, T4.duduk + 0.35, smooth) } : { x, z, rad: 4, kuat: 0.9 } });
    let p, naik = 0, cam;
    if (t < T4.duduk) { // melompat sambil mengangkat syal, "COMEBACK!"
      const u = t - T4.lompat, a = seg(t, T4.lompat - 0.35, T4.lompat, smooth);
      const lompat = ulang(AKSI.lompat({ ...muka({ gembira: 1 }) }), 0.1 + Math.max(0, u));
      p = mixPose({ ...siap, skala: 1 + 0.012 * Math.sin(t * 12) }, lompat, a);
      naik = a;
      const angkat = (h, s) => [h[0] + s * 0.02, h[1], h[2] + 0.34 * a, ...h.slice(3)];
      p = { ...p, ulur: 0.5 * a, tL: angkat(p.tL, 1), tR: angkat(p.tR, -1) }; // syal di atas kepala
      const c = t - T4.fans;
      cam = [[0.35 - 0.1 * c, 1.0, 4.5 - 0.28 * c], [-0.1, 0.98, 0], 0];
    } else { // "pelan-pelan, Mas... duduk dulu"
      const s = seg(t, T4.turun, T4.turun + 1.15, smooth), diri = pose({ ...pegang, kepala: [-2, 18 * Math.sin(clamp((t - T4.duduk - 0.25) / 0.7) * 6.28) * 0, 26 * Math.sin(clamp((t - T4.duduk - 0.15) / 0.95) * 6.28)], dada: [2, 0, 0], ...muka({ kaget: 0.35, pasrah: 0.5 }) });
      const duduk = pose({ ...pegang, cog: [0, 0, -0.15], cogr: [-4, 0, 0], perut: [5, 0, 0], dada: [9, 0, 0], kepala: [7, 0, 0], kL: [0.015, -0.205, 0, 0], kR: [-0.015, -0.205, 0, 0], lututL: [0.05, -0.2, 0.1], lututR: [-0.05, -0.2, 0.1], ...muka({ pasrah: 0.9, sedih: 0.25 }) });
      p = mixPose(diri, duduk, s);
      cam = [[0.25 + 0.05 * (t - T4.duduk), 1.0, 4.35 - 0.12 * (t - T4.duduk)], [-0.06, 0.88, 0], 0];
    }
    p.pos = [0, 0, 0];
    const lm = p.cog[2] > 0 ? p.cog[2] : 0;
    fansBalon(D, t, p, { syal: t < T4.duduk + 0.25, tempel: [-0.42, 1.5 + lm * 0.8 - 0.1 * tenang, 0.12] });
    void naik; void outBack;
    stage.aim(K(cam[0]), K(cam[1]), { fov: 42, turun: cam[2] });
    return { focus: 4.2, range: 1.4, lembut: 6, bloom: 0.42, whip: 0.7 * (1 - seg(t, T4.fans, T4.fans + 0.12)) };
  };
}
