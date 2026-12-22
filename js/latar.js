// Tempat dan benda khusus adegan 8-12: peluit, tangga klasemen, kantor malam, hutan berkabut, bus, papan arah, pohon.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvasTexture, clamp, mesh, rng, std } from "./util.js";

const rbox = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const label = (teks, w, h, { px = 150, latar = null, warna = "#fff", tepi = null } = {}) => canvasTexture(w, h, (g) => {
  if (latar) (g.fillStyle = latar), g.fillRect(0, 0, w, h);
  g.font = `${px}px 'Lilita One'`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  if (tepi) (g.lineWidth = px * 0.14), (g.strokeStyle = tepi), g.strokeText(teks, w / 2, h / 2 + px * 0.05);
  g.fillStyle = warna;
  g.fillText(teks, w / 2, h / 2 + px * 0.05);
});
const grup = (parent) => { const g = new THREE.Group(); g.visible = false; parent.add(g); return g; };

/** peluit perak di mulut wasit */
export function createPeluit(p) {
  const g = grup(p.bones.kepala), m = std("#d9dde6", 0.25, { metalness: 0.8 });
  mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 24).rotateZ(Math.PI / 2), m, g, { pos: [0, -0.07, -0.01] });
  mesh(rbox(0.045, 0.1, 0.034, 0.01), m, g, { pos: [0, -0.02, 0.018] });
  return g;
}

/** tiga anak tangga klasemen: 20 (bawah, kiri) sampai 18 (atas, kanan) */
export const ANAK = [[-0.98, 0.16], [0, 0.72], [0.98, 1.28]]; // [x, tinggi]
export function createTangga(parent) {
  const g = grup(parent);
  ANAK.forEach(([x, h], i) => {
    mesh(rbox(0.96, h, 1.1, 0.03), std(["#b3121f", "#d9dde6", "#f2f4f8"][i], 0.45), g, { pos: [x, h / 2, 0] });
    mesh(rbox(1.0, 0.07, 1.16, 0.03), std("#ffd21c", 0.35), g, { pos: [x, h - 0.01, 0] });
    const s = h * 0.62;
    if (i) mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: label(String(20 - i), 256, 256, { px: 200, warna: "#14161f" }), transparent: true }), g, { pos: [x, h - 0.03 - s * 0.46, 0.556], cast: false, receive: false });
  });
  return g;
}

// ------------------------------------------------------------------ kantor kecil malam hari
export const MEJA = { t: 0.62, teman: [[-0.82, -1.15, 0.25], [0.86, -1.3, -0.25], [-1.35, -2.35, 0.35], [1.3, -2.45, -0.35]] };
export function createKantor(parent) {
  const g = grup(parent), kayu = std("#7a4f32", 0.55), gelap = std("#20242f", 0.6), kertas = std("#f1ede2", 0.8);
  mesh(new THREE.PlaneGeometry(9, 12), std("#4a4552", 0.85), g, { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.01, 0], cast: false });
  const dinding = std("#59688a", 0.9);
  mesh(new THREE.PlaneGeometry(9, 4.6), dinding, g, { pos: [0, 2.3, -3.4], cast: false });
  for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(12, 4.6), dinding, g, { pos: [s * 2.9, 2.3, 0], rot: [0, -s * Math.PI / 2, 0], cast: false });
  mesh(new THREE.BoxGeometry(9, 0.5, 0.05), std("#39425a", 0.8), g, { pos: [0, 0.25, -3.37], cast: false });
  // jendela malam
  const malam = canvasTexture(512, 512, (c, w) => {
    const q = c.createLinearGradient(0, 0, 0, w), r = rng(9);
    q.addColorStop(0, "#0a1230"); q.addColorStop(1, "#27386e");
    c.fillStyle = q; c.fillRect(0, 0, w, w);
    c.fillStyle = "#fff6d8"; c.beginPath(); c.arc(370, 130, 46, 0, 7); c.fill();
    for (let i = 0; i < 40; i++) (c.fillStyle = "rgba(255,255,255,.7)"), c.fillRect(r() * w, r() * 260, 3, 3);
    for (let i = 0; i < 9; i++) { const h = 90 + r() * 170; c.fillStyle = "#0b1020"; c.fillRect(i * 58, w - h, 54, h); for (let k = 0; k < 9; k++) if (r() < 0.5) (c.fillStyle = "#ffcf7a"), c.fillRect(i * 58 + 8 + (k % 3) * 15, w - h + 14 + Math.floor(k / 3) * 26, 8, 12); }
  });
  mesh(new THREE.PlaneGeometry(1.25, 1.35), new THREE.MeshBasicMaterial({ map: malam }), g, { pos: [0.95, 2.25, -3.37], cast: false });
  for (const [x, y, w, h] of [[0.95, 2.95, 1.4, 0.08], [0.95, 1.55, 1.4, 0.08], [0.3, 2.25, 0.08, 1.45], [1.6, 2.25, 0.08, 1.45], [0.95, 2.25, 0.05, 1.4]]) mesh(new THREE.BoxGeometry(w, h, 0.08), std("#e4e7ee", 0.5), g, { pos: [x, y, -3.33] });
  const tumpuk = (parentG, n, benih, w = 0.34) => {
    const r = rng(benih), q = new THREE.Group();
    for (let i = 0; i < n; i++) mesh(rbox(w, 0.035, w * 0.74, 0.008), i % 3 === 1 ? std(["#d8b36a", "#c94a44", "#5b86c9"][i % 9 % 3], 0.7) : kertas, q, { pos: [(r() - 0.5) * 0.05, 0.018 + i * 0.037, (r() - 0.5) * 0.04], rot: [0, (r() - 0.5) * 0.4, 0] });
    parentG.add(q);
    return q;
  };
  const meja = (x, z, ry, w = 1.15) => {
    const m = new THREE.Group();
    m.position.set(x, 0, z); m.rotation.y = ry; g.add(m);
    mesh(rbox(w, 0.06, 0.56, 0.02), kayu, m, { pos: [0, MEJA.t - 0.03, 0.42] });
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.05, MEJA.t - 0.06, 0.5), gelap, m, { pos: [s * (w / 2 - 0.05), (MEJA.t - 0.06) / 2, 0.42] });
    mesh(rbox(0.46, 0.62, 0.07, 0.03), std("#2a3a63", 0.7), m, { pos: [0, 0.6, -0.27] });
    mesh(rbox(0.42, 0.06, 0.4, 0.02), std("#2a3a63", 0.7), m, { pos: [0, 0.28, -0.06] });
    return m;
  };
  MEJA.teman.forEach(([x, z, ry], i) => { const m = meja(x, z, ry); tumpuk(m, 4 + i, 30 + i, 0.26).position.set(i % 2 ? -0.4 : 0.42, MEJA.t, 0.36); });
  const utama = meja(0, 0.25, 0, 1.5);
  // laptop menyala: layarnya menghadap nomor 8
  mesh(rbox(0.4, 0.02, 0.26, 0.008), std("#aab0bd", 0.35, { metalness: 0.6 }), utama, { pos: [-0.06, MEJA.t + 0.012, 0.36] });
  mesh(rbox(0.4, 0.16, 0.014, 0.008), std("#c3c9d6", 0.3, { metalness: 0.6 }), utama, { pos: [-0.06, MEJA.t + 0.085, 0.52], rot: [0.3, 0, 0] });
  tumpuk(utama, 9, 3).position.set(-0.55, MEJA.t, 0.42);
  mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 20), std("#d5182a", 0.35), utama, { pos: [0.6, MEJA.t + 0.055, 0.55] });
  // lampu gantung
  const kap = new THREE.Group();
  g.add(kap);
  kap.position.set(-0.35, 2.72, -0.6);
  mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.4, 6), gelap, kap, { pos: [0, 0.8, 0] });
  mesh(new THREE.CylinderGeometry(0.08, 0.34, 0.22, 28, 1, true), std("#1f6b4a", 0.4, { side: THREE.DoubleSide }), kap, { cast: false });
  const bohlam = new THREE.MeshBasicMaterial({ color: "#fff" });
  mesh(new THREE.SphereGeometry(0.1, 18, 12), bohlam, kap, { pos: [0, -0.08, 0], cast: false });
  // papan BANGKRUT: tergantung pada satu paku setelah jatuh
  const papan = new THREE.Group();
  g.add(papan);
  const isi = new THREE.Group();
  papan.add(isi);
  mesh(rbox(1.75, 0.56, 0.06, 0.03), std("#f4f1ea", 0.6), isi, { pos: [0.78, -0.2, 0] });
  mesh(new THREE.PlaneGeometry(1.66, 0.48), new THREE.MeshStandardMaterial({ map: label("BANGKRUT", 1024, 296, { px: 205, latar: "#c4101f", warna: "#ffffff" }), roughness: 0.6 }), isi, { pos: [0.78, -0.2, 0.034], cast: false });
  mesh(new THREE.SphereGeometry(0.03, 12, 8), std("#d9dde6", 0.3, { metalness: 0.8 }), isi, { pos: [0, 0, 0.05] });
  // berkas yang diangkat dan gagang telepon
  const berkas = tumpuk(g, 14, 12, 0.36), telepon = new THREE.Group();
  g.add(telepon);
  telepon.scale.setScalar(1.25);
  mesh(rbox(0.05, 0.27, 0.05, 0.02), std("#e0182b", 0.35), telepon);
  for (const s of [-1, 1]) mesh(rbox(0.075, 0.07, 0.09, 0.025), std("#e0182b", 0.35), telepon, { pos: [0.02, s * 0.12, 0] });
  return {
    g, berkas, telepon, papan,
    /** terang 0..1 lampu; u = detik sejak papan jatuh (<0 = belum ada) */
    set(terang, u) {
      g.visible = true;
      bohlam.color.setRGB(0.25 + 3.4 * terang, 0.2 + 2.7 * terang, 0.12 + 1.5 * terang);
      papan.visible = u >= 0;
      const j = clamp(u / 0.26), a = u < 0.26 ? 0 : 1 - Math.exp(-(u - 0.26) * 4) * Math.cos((u - 0.26) * 9);
      papan.position.set(-1.62, 2.75 + 2.2 * (1 - j * j), -3.3);
      isi.rotation.z = -0.3 * a + 0.03 * Math.sin(u * 4) * (u > 0.26 ? Math.exp(-(u - 0.26) * 0.6) : 0);
    },
  };
}

// ------------------------------------------------------------------ hutan berkabut, bus merah polos, papan arah
export function createHutan(parent) {
  const g = grup(parent), r = rng(808), o = new THREE.Object3D();
  mesh(new THREE.PlaneGeometry(160, 160), std("#18301f", 1), g, { rot: [-Math.PI / 2, 0, 0], cast: false });
  const tanah = canvasTexture(256, 256, (c, w) => {
    c.fillStyle = "#6b5a48"; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 900; i++) (c.fillStyle = `rgba(${r() < 0.5 ? "30,24,20" : "170,150,125"},${r() * 0.25})`), c.fillRect(r() * w, r() * w, 2 + r() * 6, 2 + r() * 4);
  }, { repeat: [2, 30] });
  mesh(new THREE.PlaneGeometry(4.2, 90), std("#ffffff", 1, { map: tanah }), g, { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.012, -20], cast: false });
  mesh(new THREE.CircleGeometry(6.2, 48), std("#ffffff", 1, { map: tanah }), g, { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.016, 0], cast: false });
  // cemara: enam susun ranting bergerigi yang menjuntai; batang terlihat sampai tanah
  const gabung = (G) => { const g2 = new THREE.BufferGeometry(); for (const k of ["position", "normal"]) g2.setAttribute(k, new THREE.Float32BufferAttribute(G.flatMap((q) => Array.from((q.index ? q.toNonIndexed() : q).attributes[k].array)), 3)); return g2; };
  const susun = Array.from({ length: 6 }, (_, k) => {
    const q = new THREE.ConeGeometry(0.98 - k * 0.145, 0.95 - k * 0.05, 18, 1, true).toNonIndexed(), v = q.attributes.position;
    for (let i = 0; i < v.count; i++) if (v.getY(i) < 0) { const n = Math.round((Math.atan2(v.getZ(i), v.getX(i)) / 6.2832) * 18 + 18), f = n % 2 ? 1.1 : 0.74; v.setXYZ(i, v.getX(i) * f, v.getY(i) - (n % 2 ? 0.14 : -0.04), v.getZ(i) * f); }
    q.computeVertexNormals();
    return q.translate(0, 1.25 + k * 0.52, 0);
  });
  const hijau = std("#ffffff", 0.95, { side: THREE.DoubleSide }), kulit = std("#6a5444", 1), w = new THREE.Color();
  const tebar = (geo, bahan, L, warna) => { // L: [x, z, skala, putar, y?]
    const m = new THREE.InstancedMesh(geo, bahan, L.length);
    L.forEach(([x, z, k, a, y = 0], i) => { o.position.set(x, y, z); o.rotation.set(0, a, 0); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (warna) m.setColorAt(i, w.set(warna[i % warna.length])); });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m);
  };
  const jauhKamera = (x, z) => Math.hypot(x, z) > 6.9 && !(z > -8 && Math.abs(x) < 6.5); // lapang di depan kamera, tidak ada ranting menggantung di lensa
  const cemara = [], gundul = [], semak = [];
  for (let i = 0; i < 26; i++) for (const sisi of [-1, 1]) { // deretan rapi di kiri dan kanan jalan
    const z = -8.5 - i * 1.75 + r() * 0.8, k = 1.25 + r() * 0.75;
    (i % 4 === (sisi > 0 ? 1 : 3) ? gundul : cemara).push([sisi * (3.5 + r() * 0.8), z, k, r() * 6]);
  }
  for (let i = 0; i < 150; i++) { const x = (r() < 0.5 ? -1 : 1) * (5.4 + r() * 17), z = 4 - r() * 54; if (jauhKamera(x, z)) (r() < 0.2 ? gundul : cemara).push([x, z, 1.3 + r() * 1.2, r() * 6]); }
  for (let i = 0; i < 90; i++) { const dekat = i < 60, x = (r() < 0.5 ? -1 : 1) * (dekat ? 2.45 + r() * 0.8 : 6.6 + r() * 5), z = dekat ? -6.6 - r() * 32 : 1 - r() * 14; if (dekat || jauhKamera(x, z)) semak.push([x, z, 0.5 + r() * 0.5, r() * 6]); }
  for (let i = 0; i < 26; i++) { const a = Math.PI * (0.98 + 1.04 * (i / 25)); semak.push([Math.cos(a) * 6.5, Math.sin(a) * 6.5, 0.55 + r() * 0.5, r() * 6]); if (Math.abs(Math.cos(a) * 6.5) < 2.5) semak.pop(); }
  tebar(gabung(susun), hijau, cemara, ["#2f6b4a", "#275c44", "#387552", "#23523d"]);
  tebar(new THREE.CylinderGeometry(0.1, 0.17, 1.5, 9).translate(0, 0.7, 0), kulit, cemara);
  // pohon gundul: batang bengkok dan ranting bercabang
  const ranting = [], tabung = (P, a, n = 6) => { const q = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), n, a, 6), v = q.attributes.position, uv = q.attributes.uv, c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), t = new THREE.Vector3(), e = new THREE.Vector3(); for (let i = 0; i < v.count; i++) { c.getPointAt(clamp(uv.getX(i)), t); e.fromBufferAttribute(v, i).sub(t).multiplyScalar(1 - 0.72 * uv.getX(i)).add(t); v.setXYZ(i, e.x, e.y, e.z); } q.computeVertexNormals(); ranting.push(q); };
  tabung([[0, 0, 0], [0.08, 0.9, 0.03], [-0.07, 1.9, 0], [0.1, 2.9, 0.05]], 0.16, 12);
  for (let i = 0; i < 9; i++) { const y = 1.15 + i * 0.19, a = i * 2.3, L = 1.15 - i * 0.07, c = Math.cos(a), q = Math.sin(a); tabung([[0, y, 0], [c * L * 0.45, y + 0.22, q * L * 0.45], [c * L, y + 0.75, q * L]], 0.055); for (const e of [-0.6, 0.6]) tabung([[c * L * 0.55, y + 0.3, q * L * 0.55], [Math.cos(a + e) * L * 0.85, y + 0.42, Math.sin(a + e) * L * 0.85], [Math.cos(a + e) * L * 1.1, y + 0.85, Math.sin(a + e) * L * 1.1]], 0.028, 4); }
  tebar(gabung(ranting), std("#8a7a70", 1), gundul);
  // semak: gumpalan daun runcing
  const rumpun = Array.from({ length: 70 }, (_, i) => { const a = i * 2.4, h = r(), R = 0.62 * Math.sqrt(1 - h * h * 0.8); return new THREE.ConeGeometry(0.13, 0.42, 4).rotateX(1.1 - h).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * R, 0.12 + h * 0.62, Math.sin(a) * R); });
  tebar(gabung([new THREE.IcosahedronGeometry(0.6, 1).scale(1, 0.95, 1).translate(0, 0.2, 0), ...rumpun]), hijau, semak, ["#2c5f3c", "#356b41", "#24503a"]);
  mesh(new THREE.CircleGeometry(3.4, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.2, 1.45), fog: false }), g, { pos: [-9, 22.5, -70], cast: false });
  // mata hewan mengintip dari semak: pasangan titik menyala yang berkedip
  const iris = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.35, 0.25), fog: false }), pupil = new THREE.MeshBasicMaterial({ color: "#0b0d08", fog: false });
  const intip = [[-2.3, 0.72, -12.6], [2.45, 0.85, -13.6], [-2.85, 1.35, -15.6], [3.0, 0.8, -17], [2.2, 0.42, -11.7], [-3.0, 0.85, -5.7], [2.65, 0.95, -5.9], [3.35, 1.75, -6.2]].map((p, i) => {
    const q = new THREE.Group(), u = 0.085 + (i % 3) * 0.02;
    q.position.set(...p); g.add(q);
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(u, 14, 10).scale(1, 1.1, 0.4), iris, q, { pos: [s * u * 1.35, 0, 0], cast: false }); mesh(new THREE.SphereGeometry(u * 0.45, 10, 8).scale(0.6, 1.4, 0.4), pupil, q, { pos: [s * u * 1.35, 0, u * 0.32], cast: false }); }
    return q;
  });
  const mata = (t) => intip.forEach((q, i) => { const f = (t * 0.45 + i * 0.37) % 1; q.scale.set(1, f > 0.93 ? 0.08 : 1, 1); q.rotation.z = 0.08 * Math.sin(t * 1.3 + i * 2); });

  // papan arah
  const tanda = new THREE.Group();
  g.add(tanda);
  mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.1, 12), std("#6b4a30", 0.9), tanda, { pos: [0, 2.05, 0] });
  [["KE SANA", 1, 3.75, 0.1], ["KE SINI", -1, 3.3, -0.12], ["KIRI?", 1, 2.85, -0.08], ["KANAN?", -1, 2.4, 0.12]].forEach(([s, d, y, m]) => {
    const f = new THREE.Shape();
    f.moveTo(-0.62, -0.18); f.lineTo(0.55, -0.18); f.lineTo(0.85, 0); f.lineTo(0.55, 0.18); f.lineTo(-0.62, 0.18); f.closePath();
    const q = new THREE.Group();
    q.position.set(d * 0.3, y, 0.09); q.rotation.z = m; tanda.add(q);
    const b = mesh(new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: false }), std("#c99a5e", 0.8), q);
    b.scale.x = d;
    if (d < 0) b.material.side = THREE.DoubleSide;
    mesh(new THREE.PlaneGeometry(1.08, 0.3), new THREE.MeshStandardMaterial({ map: label(s, 512, 142, { px: 118, warna: "#241509" }), transparent: true, roughness: 0.8 }), q, { pos: [d * -0.02, 0, 0.056], cast: false });
  });

  // bus: maju ke +z, jendela terbuka di sisi +x
  const bus = new THREE.Group(), cat = new THREE.MeshPhysicalMaterial({ color: "#c90f1e", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 }), hitam = std("#14161c", 0.6);
  g.add(bus);
  mesh(rbox(1.7, 0.75, 4.7, 0.12), cat, bus, { pos: [0, 0.68, 0] });
  mesh(rbox(1.7, 0.3, 4.7, 0.12), cat, bus, { pos: [0, 1.98, 0] });
  mesh(rbox(1.66, 1.05, 0.12, 0.03), cat, bus, { pos: [0, 1.45, -2.26] });
  for (const s of [-1, 1]) for (const z of [-2.2, -1.32, -0.44, 0.44, 1.32, 2.2]) mesh(rbox(0.07, 1, 0.12, 0.02), cat, bus, { pos: [s * 0.8, 1.45, z] });
  mesh(new THREE.PlaneGeometry(3.1, 0.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.17, 0.07), side: THREE.DoubleSide }), bus, { pos: [-0.2, 1.45, -0.65], rot: [0, Math.PI / 2, 0], cast: false });
  mesh(new THREE.PlaneGeometry(1.56, 0.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.34, 0.2, 0.09), side: THREE.DoubleSide }), bus, { pos: [0, 1.45, 0.92], cast: false });
  // bagian depan: kaca bening berbingkai, wiper, bemper krom, gril, dan plat
  mesh(new THREE.PlaneGeometry(1.5, 0.84), new THREE.MeshBasicMaterial({ color: "#a9c4e8", transparent: true, opacity: 0.1, depthWrite: false }), bus, { pos: [0, 1.45, 2.29], cast: false, receive: false });
  for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(0.07, 0.95), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.05, depthWrite: false }), bus, { pos: [0.42 + s * 0.07, 1.45, 2.295], rot: [0, 0, -0.5], cast: false, receive: false });
  for (const [x, y, a, b] of [[0, 1.04, 1.6, 0.06], [0, 1.86, 1.6, 0.06], [-0.77, 1.45, 0.06, 0.86], [0.77, 1.45, 0.06, 0.86]]) mesh(rbox(a, b, 0.07, 0.02), hitam, bus, { pos: [x, y, 2.29] });
  for (const x of [-0.62, 0.06]) { const q = new THREE.Group(); q.position.set(x, 1.09, 2.35); q.rotation.z = -1.08; bus.add(q); mesh(rbox(0.024, 0.34, 0.022, 0.008), hitam, q, { pos: [0, 0.17, 0] }); mesh(rbox(0.036, 0.42, 0.02, 0.008), hitam, q, { pos: [0, 0.38, 0] }); }
  const krom = std("#c9ced9", 0.28, { metalness: 0.75 });
  mesh(rbox(1.8, 0.2, 0.2, 0.08), krom, bus, { pos: [0, 0.4, 2.42] });
  for (let i = 0; i < 4; i++) mesh(rbox(0.62, 0.03, 0.03, 0.01), krom, bus, { pos: [0, 0.68 + i * 0.075, 2.36] });
  mesh(rbox(0.56, 0.2, 0.03, 0.02), hitam, bus, { pos: [0, 0.42, 2.53] });
  mesh(new THREE.PlaneGeometry(0.52, 0.165), new THREE.MeshBasicMaterial({ map: label("MU 20", 512, 162, { px: 140, latar: "#e9e6da", warna: "#14161f" }) }), bus, { pos: [0, 0.42, 2.548], cast: false });
  const roda = [];
  for (const s of [-1, 1]) for (const z of [-1.45, 1.45]) { const w = new THREE.Group(); w.position.set(s * 0.78, 0.36, z); bus.add(w); mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 28).rotateZ(Math.PI / 2), hitam, w); mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 8).rotateZ(Math.PI / 2), std("#c6cad4", 0.35, { metalness: 0.6 }), w); roda.push(w); }
  const lampu = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6, 4) });
  const sorot = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying float v; varying vec3 n, e; void main(){ v = uv.y; vec4 q = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; e = -q.xyz; gl_Position = projectionMatrix * q; }`, fragmentShader: `varying float v; varying vec3 n, e; void main(){ float a = pow(clamp(v, 0.0, 1.0), 1.8) * pow(abs(dot(normalize(n), normalize(e))), 1.5); gl_FragColor = vec4(vec3(1.0, 0.86, 0.55) * a * 0.55, 1.0); }` });
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.13, 18, 12).scale(1, 1, 0.4), lampu, bus, { pos: [s * 0.58, 0.72, 2.36], cast: false });
    const k = mesh(new THREE.ConeGeometry(1.15, 5.5, 32, 1, true).translate(0, -2.75, 0).rotateX(-Math.PI / 2), sorot, bus, { pos: [s * 0.58, 0.72, 2.4], rot: [0.05, 0, 0], cast: false, receive: false });
    k.renderOrder = 4;
  }
  // peta terbalik
  const peta = mesh(new THREE.PlaneGeometry(0.56, 0.4), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, map: canvasTexture(512, 366, (c, w, h) => {
    c.translate(w, h); c.rotate(Math.PI); // sengaja terbalik
    c.fillStyle = "#f3e6bd"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#8fc27a"; c.beginPath(); c.ellipse(150, 230, 120, 80, 0.4, 0, 7); c.fill();
    c.strokeStyle = "#3f7fc4"; c.lineWidth = 14; c.beginPath(); c.moveTo(0, 130); c.bezierCurveTo(160, 60, 300, 260, 512, 170); c.stroke();
    c.strokeStyle = "#c4101f"; c.lineWidth = 9; c.setLineDash([22, 14]); c.beginPath(); c.moveTo(70, 320); c.lineTo(250, 210); c.lineTo(430, 290); c.stroke();
    c.fillStyle = "#241509"; c.font = "104px 'Lilita One'"; c.textAlign = "center"; c.fillText("PETA", w / 2, 104);
  }) }), g);
  return { g, bus, peta, tanda, mata, /** letak bus dan jarak gelinding roda */ jalan(pos, ry, jarak) { bus.position.set(...pos); bus.rotation.y = ry; for (const w of roda) w.rotation.x = jarak / 0.36; } };
}

// ------------------------------------------------------------------ pohon biasa, tanpa wajah
export function createPohon(parent) {
  const g = grup(parent), kulit = canvasTexture(256, 512, (c, w, h) => {
    const r = rng(6);
    c.fillStyle = "#6d4b32"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) (c.fillStyle = `rgba(${r() < 0.6 ? "35,22,14" : "170,130,95"},${0.15 + r() * 0.3})`), c.fillRect(r() * w, r() * h, 2 + r() * 5, 30 + r() * 120);
  });
  const bt = std("#ffffff", 0.95, { map: kulit });
  const cabang = (P, r0, r1) => {
    const kurva = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), geo = new THREE.TubeGeometry(kurva, 24, 1, 14), q = geo.attributes.position, uv = geo.attributes.uv, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < q.count; i++) { const u = uv.getX(i); kurva.getPointAt(clamp(u), c); v.fromBufferAttribute(q, i).sub(c).multiplyScalar(r0 + (r1 - r0) * u + 0.1 * Math.exp(-u * 14) * (r0 > 0.12 ? 1 : 0)).add(c); q.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals();
    mesh(geo, bt, g);
  };
  cabang([[0, 0, 0], [0.03, 0.7, 0], [-0.04, 1.5, 0.02], [0, 2.3, 0]], 0.17, 0.08);
  cabang([[0, 1.15, 0], [0.35, 1.5, 0.05], [0.7, 1.95, 0.1]], 0.075, 0.03);
  cabang([[-0.02, 1.3, 0], [-0.4, 1.65, 0.02], [-0.72, 2.1, -0.05]], 0.07, 0.03);
  const r = rng(515), pusat = [[0, 2.65, 0, 0.72], [0.72, 2.2, 0.1, 0.56], [-0.74, 2.3, -0.05, 0.58], [0.3, 2.15, 0.45, 0.5], [-0.3, 2.1, 0.42, 0.5], [0.1, 2.2, -0.5, 0.55]];
  const inti = pusat.map(([x, y, z, s]) => mesh(new THREE.IcosahedronGeometry(s * 0.9, 3), std("#1f5a22", 1), g, { pos: [x, y, z] }));
  const n = 2600, geo = new THREE.PlaneGeometry(0.1, 0.17, 1, 2), daun = new THREE.InstancedMesh(geo, std("#ffffff", 0.75, { side: THREE.DoubleSide }), n), W = ["#3f9a35", "#57b447", "#2f7d2c", "#76c454"], w = new THREE.Color(), o = new THREE.Object3D();
  const D = Array.from({ length: n }, (_, i) => {
    const [x, y, z, s] = pusat[i % pusat.length], h = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - h * h), R = s * (0.88 + 0.2 * r());
    daun.setColorAt(i, w.set(W[Math.floor(r() * 4)]));
    return [x + Math.cos(a) * q * R, y + h * R, z + Math.sin(a) * q * R, r() * 6, r() * 6, r()];
  });
  daun.castShadow = daun.receiveShadow = true;
  daun.frustumCulled = false;
  g.add(daun);
  const gugur = new THREE.InstancedMesh(geo, daun.material, 26);
  gugur.frustumCulled = false;
  for (let i = 0; i < 26; i++) gugur.setColorAt(i, w.set(W[i % 4]));
  g.add(gugur);
  return {
    g,
    /** t = detik; angin = kekuatan 0..1 */
    set(t, angin = 1) {
      g.visible = true;
      const e = angin * (0.05 + 0.035 * Math.sin(t * 2.3) + 0.02 * Math.sin(t * 5.1));
      D.forEach(([x, y, z, a, b, c], i) => {
        const k = clamp((y - 1.2) / 1.8), f = angin * 0.02 * Math.sin(t * 9 + a * 3);
        o.position.set(x + e * k * 1.6 + f, y + f * 0.5, z + 0.4 * f);
        o.rotation.set(a + 0.5 * angin * Math.sin(t * 7 + b), b, c * 3 + 0.4 * angin * Math.sin(t * 6 + a));
        o.scale.setScalar(0.8 + 0.6 * c);
        o.updateMatrix();
        daun.setMatrixAt(i, o.matrix);
      });
      daun.instanceMatrix.needsUpdate = true;
      inti.forEach((m, i) => m.position.set(pusat[i][0] + e * clamp((pusat[i][1] - 1.2) / 1.8) * 1.6, pusat[i][1], pusat[i][2]));
      for (let i = 0; i < 26; i++) { // daun gugur terbawa angin
        const f = t * 0.34 + i / 26, u = f % 1, q = rng(Math.floor(f) * 41 + i * 13), a = q() * 6.28;
        o.position.set(Math.cos(a) * 0.8 + 2.6 * u * angin + 0.2 * Math.sin(u * 14 + a), Math.max(0.05, 2.5 - 2.6 * u + 0.15 * Math.sin(u * 17)), Math.sin(a) * 0.7 + 0.3 * q());
        o.rotation.set(u * 14 + a, u * 9, a);
        o.scale.setScalar(clamp(u * 10) * 1.1);
        o.updateMatrix();
        gugur.setMatrixAt(i, o.matrix);
      }
      gugur.instanceMatrix.needsUpdate = true;
    },
  };
}
