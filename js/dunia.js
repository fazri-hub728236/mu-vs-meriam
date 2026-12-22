// Isi dunia yang dipakai semua adegan: 11 meriam, 6 pemain MU (+ kiper), Mas Fans, bola, efek.
import * as THREE from "three";
import { buatBola, createStadion, kursi, TAMU } from "./stadion.js";
import { createMeriam } from "./meriam.js";
import { createHP, createPemain } from "./pemain.js";
import { createMasFans } from "./masfans.js";
import { createBalon, createKartu, createSyal, rambutAcak } from "./properti.js";
import { createBayang } from "./bayang.js";
import { createHutan, createKantor, createPeluit, createPohon, createTangga } from "./latar.js";
import { createKembangApi } from "./langit.js";
import { createAsap, createKilat, createKonfeti, createPercik } from "./efek.js";

export const PEMAIN = {
  bruno: { nomor: 8, rambut: "jambul", warnaRambut: "#6a4a38", jenggot: 0.9, kapten: true, tinggi: 1.12 },
  bek: { nomor: 5, rambut: "cepak", kulit: "#7a5a4a", tinggi: 1.2 },
  sayap: { nomor: 10, rambut: "keriting", kulit: "#a8806a", warnaRambut: "#888888", tinggi: 1.06 },
  botak: { nomor: 3, rambut: "gundul", jenggot: 1, tinggi: 1.15 },
  kuncir: { nomor: 7, rambut: "kuncir", warnaRambut: "#ffcf8a", tinggi: 1.1 },
  wasit: { nomor: 0, wasit: true, rambut: "cepak", kulit: "#e8c0a4", tinggi: 1.14, lebar: 1.02 },
  kiper: { nomor: 1, kiper: true, rambut: "cepak", kulit: "#c9a08c", tinggi: 1.18 },
  biru: { nomor: 0, kaos: ["#1746c8"], rambut: "cepak", kulit: "#f0c8ac", tinggi: 1.13 },
  birumerah: { nomor: 0, kaos: ["#1746c8", "#c4101f"], rambut: "keriting", kulit: "#b08a70", warnaRambut: "#777777", tinggi: 1.1 },
};

export function createDunia(stage) {
  const { scene } = stage, stadion = createStadion(stage);
  const meriam = Array.from({ length: 11 }, (_, i) => createMeriam(scene, { benih: i + 1, besar: i === 5 ? 1.85 : 1, warna: i % 2 ? "perunggu" : "besi" }));
  const pajangan = stadion.alas.map((a, i) => {
    const m = createMeriam(a, { benih: 20 + i, besar: 1.35, warna: i ? "perunggu" : "besi" });
    return m;
  });
  const pemain = Object.fromEntries(Object.entries(PEMAIN).map(([k, o]) => [k, createPemain(scene, o)]));
  const hp = createHP(pemain.kuncir);
  const fans = new THREE.Group(), masFans = createMasFans(fans);
  const tempat = kursi(TAMU.kursi.tk, TAMU.kursi.baris, TAMU.kursi.th);
  fans.position.set(...tempat.pos);
  fans.rotation.y = tempat.ry;
  scene.add(fans);
  for (const j of [0, 0.9, 1.8]) stadion.kosongkan(tempat.pos[0] + Math.sin(tempat.ry) * j, tempat.pos[2] + Math.cos(tempat.ry) * j, j ? 0.5 : 0.42);
  const bola = buatBola(scene);
  const bolas = Array.from({ length: 10 }, () => { const b = bola.clone(); scene.add(b); return b; });
  const syal = createSyal(scene), balon = createBalon(scene), kartu = createKartu(pemain.wasit), acakFans = rambutAcak(masFans, 5), acakBruno = rambutAcak(pemain.bruno, 8), rambutBruno = pemain.bruno.part["rambut"];
  const peluit = createPeluit(pemain.wasit), tangga = createTangga(scene), kantor = createKantor(scene), hutan = createHutan(scene), pohon = createPohon(scene), kembang = createKembangApi(scene);
  const asapTulis = createAsap(scene, 2600), { kunci, tepi, isi } = stadion.cahaya;
  const cahaya = (o = {}) => { // tanpa isi = lampu sorot stadion
    const c = { kunci: 3.3, tepi: 2.7, isi: 0.7, env: 0.62, wKunci: "#fdf8f0", wTepi: "#c4d6ff", wLangit: "#8397cf", wTanah: "#233a26", ...o };
    kunci.intensity = c.kunci; tepi.intensity = c.tepi; isi.intensity = c.isi; scene.environmentIntensity = c.env;
    kunci.color.set(c.wKunci); tepi.color.set(c.wTepi); isi.color.set(c.wLangit); isi.groundColor.set(c.wTanah);
  };
  const asap = createAsap(scene, 1100), kilat = createKilat(scene), percik = createPercik(scene), konfeti = createKonfeti(scene), bayang = createBayang(scene), tempelan = [];
  stage.sebelum.push((cam) => (bayang.selesai(), stadion.penonton.susun(cam)));
  return {
    tempelan, stage, stadion, meriam, pajangan, pemain, hp, bolas, syal, balon, kartu, acakFans, fans, masFans, tempat, bola, asap, kilat, percik, konfeti, bayang, peluit, tangga, kantor, hutan, pohon, kembang, asapTulis, cahaya,
    /** tempat selain stadion: stadion disembunyikan, kabut diganti */
    tempatLain(warna, kabut) {
      stadion.grup.visible = false;
      scene.fog.color.set(warna);
      scene.fog.density = kabut;
      scene.background.set(warna);
    },
    /** sembunyikan semua tokoh dan kosongkan efek; adegan menampilkan yang dipakai saja */
    bersih() {
      for (const m of tempelan) m.visible = false; // benda milik satu adegan (mis. tanda tanya) tidak ikut ke adegan lain
      for (const m of [...meriam, ...pajangan]) m.root.visible = false;
      for (const p of Object.values(pemain)) p.luar.visible = false;
      fans.visible = hp.visible = bola.visible = false;
      for (const b of bolas) (b.visible = false), b.scale.setScalar(1);
      bola.scale.setScalar(1);
      syal.m.visible = balon.g.visible = kartu.visible = acakFans.visible = acakBruno.visible = false;
      rambutBruno.visible = true;
      for (const g of [peluit, tangga, kantor.g, hutan.g, pohon.g]) g.visible = false;
      stadion.grup.visible = true;
      scene.fog.color.set("#0a1024");
      scene.background.set("#0a1430");
      cahaya();
      kembang.mulai();
      asapTulis.mulai();
      pemain.bruno.u.gosong.value = 0;
      stadion.gawang.jauh.jaring(-1);
      stadion.gawang.dekat.jaring(-1);
      kilat(-1, [0, 0, 0]);
      konfeti(-1, []);
      asap.mulai();
      percik.mulai();
      bayang.mulai();
    },
    /** bola cadangan ke-i di titik p; skala boleh [x, y, z] */
    pasangBola(i, p, putar = [0, 0, 0], s = 1) {
      const b = bolas[i];
      b.visible = true;
      b.position.set(...p);
      b.rotation.set(...putar);
      Array.isArray(s) ? b.scale.set(...s) : b.scale.setScalar(s);
      bayang.orang([p[0], 0, p[2]], Math.max(0.4, p[1]));
    },
    /** wajah dan rambut Bruno gosong */
    gosongkan() {
      pemain.bruno.u.gosong.value = 1;
      acakBruno.visible = true;
      rambutBruno.visible = false;
    },
    pasangMeriam: (m, p = {}) => {
      m.root.visible = true;
      m.apply(p);
      if (!pajangan.includes(m)) bayang.meriam(p.pos ?? [0, 0, 0], p.ry ?? 0, p.skala ?? m.besar);
    },
    pasangPemain: (p, q, letak = {}) => {
      p.luar.visible = true;
      p.apply(q, letak);
      bayang.orang(letak.pos ?? [0, 0, 0], q.cog?.[2] ?? 0);
    },
  };
}
