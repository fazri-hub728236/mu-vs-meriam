// Adegan 11: jadwal lawan Forest, potongan meriam diam, bus masuk hutan berkabut, Mas Fans berdoa, bus tersesat.
import { ADEGAN, KATA } from "../data.js";
import { muka, pose } from "../masfans.js";
import { createCard } from "../evidence.js";
import { tangan } from "../properti.js";
import { lerp, rng, seg } from "../util.js";
import { diTribun } from "./alat.js";

const K = (re, a) => KATA.find(([s, d]) => d >= a && re.test(s))[1];
export const T11 = { mulai: ADEGAN[10][0], panel: 116.15, ke20: K(/^lawan/i, 116), tanggal: K(/^Forest/, 117) + 0.1, meriam: 118.7, hutan: K(/^sekarang/i, 120) - 0.06, doa: K(/^Fans/i, 121) - 0.06, sesat: K(/^semoga/i, 124) - 0.06, dekat: K(/^tersesat/i, 124) - 0.05, akhir: ADEGAN[10][1] };

export function buat(D, { panel, gbr }) {
  const { stadion, stage, meriam, pemain } = D, T = diTribun(D), H = D.hutan, kartu = createCard(panel, "01_jadwal", gbr["01_jadwal"]);
  D.panel.push((t) => kartu.set(t, { a: T11.panel, b: T11.meriam, zoom: [T11.panel + 0.4, T11.panel + 1.6], tilt: -1, marks: { ke20: [T11.ke20 + 0.02, T11.tanggal - 0.03], waktu: [T11.tanggal, T11.meriam] } }));
  const suasana = () => {
    D.tempatLain("#24365a", 0.03);
    D.cahaya({ kunci: 2.3, tepi: 2.6, isi: 1.1, env: 0.4, wKunci: "#a9c0ff", wTepi: "#bcd2ff", wLangit: "#6d86c4", wTanah: "#1c2a20" });
  };
  const kabut = (t, n, z0, z1, kuat) => { for (let i = 0; i < n; i++) { const r = rng(i * 31 + 5), x = (r() - 0.5) * 16 + 1.4 * Math.sin(t * 0.3 + i), z = lerp(z0, z1, r()); D.asap.puff([x, 0.05 + r() * 0.35, z], 0.75 + r() * 0.75, "#8fa4cc", i, kuat * (0.5 + 0.5 * r())); } };
  /** nomor 8 di jendela memegang peta terbalik; bus di pos, ry */
  const penumpang = (t, pos, ry) => {
    const c = Math.cos(ry), s = Math.sin(ry), a = [0.42, 0.34, 0], p = [pos[0] + a[0] * c + a[2] * s, pos[1] + a[1], pos[2] - a[0] * s + a[2] * c];
    D.pasangPemain(pemain.bruno, pose({ tL: [0.25, -0.5, 0.72, -0.5, -0.5, 0.6, 0.3, -0.6, 0, 0.8, 0], tR: [-0.25, -0.5, 0.72, 0.5, -0.5, 0.6, -0.3, -0.6, 0, 0.8, 0], ulur: 0.12, kepala: [9, 9 * Math.sin(t * 3.4), 7 * Math.sin(t * 1.9)], mata: [9 * Math.sin(t * 3.4), -9], ...muka({ tegang: 0.9, kaget: 0.25 }) }), { pos: p, ry: ry + Math.PI / 2 });
    const L = tangan(pemain.bruno, "L"), R = tangan(pemain.bruno, "R");
    H.peta.visible = true;
    H.peta.position.set((L[0] + R[0]) / 2 + 0.05 * c, (L[1] + R[1]) / 2 + 0.03, (L[2] + R[2]) / 2 - 0.05 * s);
    H.peta.rotation.set(-0.28, ry + Math.PI / 2, 0.05 * Math.sin(t * 6), "YXZ");
  };
  /** pemain MU cemas di balik kaca depan bus */
  const rombongan = (t, pos, ry) => [["botak", -0.36], ["bek", 0.36]].forEach(([n, x], i) => {
    const c = Math.cos(ry), s = Math.sin(ry), z = 1.72;
    D.pasangPemain(pemain[n], pose({ kepala: [4, 10 * Math.sin(t * 3.1 + i * 2), 3 * Math.sin(t * 2.3 + i)], mata: [11 * Math.sin(t * 3.1 + i * 2), -3], ...muka({ tegang: 0.95, kaget: 0.35, sedih: 0.3 }) }), { pos: [pos[0] + x * c + z * s, pos[1] + 0.36, pos[2] - x * s + z * c], ry });
  });
  return (t) => {
    if (t < T11.meriam) { // bus rombongan di depan stadion, lalu panel jadwal
      const u = t - T11.mulai;
      stadion.set(t, { tempat: "luar", kabut: 0.0032 });
      stadion.fokus([0, 0, 96], { rad: 9, arah: 0 });
      H.g.visible = true;
      for (const c of H.g.children) c.visible = c === H.bus;
      H.jalan([1.6 - 0.75 * u, 0, 97], -Math.PI / 2 + 0.25, u);
      stage.aim([0.3, 1.5, 108 - 0.25 * u], [0, 2.6, 90], { fov: 46, turun: 0.16 });
      return { focus: 11, range: 14, lembut: 40, bloom: 0.5, dark: 0.45 * seg(t, T11.panel, T11.panel + 0.4), whip: 0.6 * (1 - seg(t, T11.mulai, T11.mulai + 0.12)) };
    }
    if (t < T11.hutan) { // potongan singkat: meriam yang diam
      const u = t - T11.meriam;
      stadion.set(t, { heboh: 0.04, tamu: 0.04 });
      stadion.fokus([0, 0, 0], { rad: 4, arah: 0.1 });
      D.pasangMeriam(meriam[2], { ry: -0.5, laras: 0.08 });
      stage.aim([0.7 - 0.1 * u, 0.7, 4.9 - 0.3 * u], [-0.12, 0.85, 0], { fov: 40, turun: 0.16 });
      return { focus: 4.6 - 0.3 * u, range: 1.8, lembut: 8, bloom: 0.42, whip: 0.6 * (1 - seg(t, T11.meriam, T11.meriam + 0.1)) };
    }
    if (t < T11.doa) { // bus merah masuk hutan gelap berkabut
      const u = t - T11.hutan, k = seg(t, T11.hutan, T11.doa);
      suasana();
      H.g.visible = true;
      for (const c of H.g.children) c.visible = c !== H.peta && c !== H.tanda;
      const pos = [0.3 * Math.sin(u * 1.5), 0.02 * Math.abs(Math.sin(u * 9)), lerp(-17.5, -10.5, k)], ry = 0.05 * Math.cos(u * 1.5);
      H.jalan(pos, ry, u * 5);
      rombongan(t, pos, ry);
      H.mata(t);
      stadion.fokus([0, 0, -12], { rad: 11, arah: 0.4 });
      kabut(t, 34, -26, -2, 0.2);
      stage.aim([0.9 - 0.3 * k, 1.35, -0.6], [0, 1.5, -14], { fov: 44, turun: -0.16 });
      return { focus: lerp(14, 8, k), range: 30, bloom: 0.8, whip: 0.6 * (1 - seg(t, T11.hutan, T11.hutan + 0.12)) };
    }
    if (t < T11.sesat) { // Mas Fans berdoa
      const u = t - T11.doa, [x, , z] = D.tempat.pos;
      stadion.set(t, { heboh: 0.02, tamu: 0.02, rumput: false });
      stadion.fokus([x, 0, z], { rad: 9, arah: D.tempat.ry, utama: 0.5 });
      D.fans.visible = true;
      const g = 0.006 * Math.sin(t * 34), h = (s) => [s * 0.03, -0.35 + g, 0.72 + g, -s * 0.08, -0.2, 1, s * 1, 0, 0, 0.02, 0];
      D.masFans.apply(pose({ tL: h(1), tR: h(-1), sikuL: [0.3, 0, -0.05], sikuR: [-0.3, 0, -0.05], bahu: 7, dada: [7, 0, 0], kepala: [-7 + g * 80, 4 * Math.sin(t * 2.2), 0], mata: [0, u > 1 ? 14 : 4], ...muka({ sedih: 0.75, tegang: 0.75, kedip: u > 0.35 && u < 0.95 ? 1 : 0 }) }));
      stage.aim(T([0.25, 0.95, 3.2 - 0.2 * u]), T([0, 0.86, 0]), { fov: 40, turun: 0.04 });
      return { focus: 3.1 - 0.2 * u, range: 1, lembut: 5, bloom: 0.42, dark: 0.12, whip: 0.6 * (1 - seg(t, T11.doa, T11.doa + 0.12)) };
    }
    suasana();
    H.g.visible = true;
    for (const c of H.g.children) c.visible = true;
    stadion.fokus([0, 0, 0], { rad: 8, arah: 0.3 });
    H.mata(t);
    if (t < T11.dekat) { // berputar-putar di depan papan arah
      const u = t - T11.sesat, a = -2.3 + u * 2.7, R = 2.5;
      H.jalan([Math.sin(a) * R, 0, Math.cos(a) * R * 0.95], a + Math.PI / 2, u * 7);
      rombongan(t, [Math.sin(a) * R, 0, Math.cos(a) * R * 0.95], a + Math.PI / 2);
      penumpang(t, [Math.sin(a) * R, 0, Math.cos(a) * R * 0.95], a + Math.PI / 2);
      kabut(t, 26, -16, 3, 0.16);
      stage.aim([0.6, 2.6, 14.2], [0, 1.9, 0], { fov: 36, turun: -0.12 });
      return { focus: 14, range: 30, bloom: 0.8, whip: 0.6 * (1 - seg(t, T11.sesat, T11.sesat + 0.12)) };
    }
    const u = t - T11.dekat, pos = [0.75 - 0.5 * u, 0.012 * Math.abs(Math.sin(u * 11)), 1.7];
    H.jalan(pos, -Math.PI / 2, u * 0.9);
    penumpang(t, pos, -Math.PI / 2);
    kabut(t, 18, -14, -2, 0.18);
    stage.aim([0.35, 1.5, 7.5 - 0.25 * u], [0.25, 1.72, 1.7], { fov: 42, turun: -0.1, roll: 0.01 * Math.sin(u * 3) });
    return { focus: 5.2, range: 3.5, lembut: 16, bloom: 0.7, whip: 0.6 * (1 - seg(t, T11.dekat, T11.dekat + 0.1)) };
  };
}
