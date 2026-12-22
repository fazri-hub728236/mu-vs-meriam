// Meriam lapangan kuno yang realistis: laras besi/perunggu tua, kereta kayu, dua roda berjari-jari. Tanpa wajah, cat, atau tulisan.
// Meriam selalu diam dan dingin; geraknya hanya laras naik-turun, roda berputar, dan hentakan mundur.
// Ruang model: +z arah moncong, +y atas, titik nol di tanah tepat di bawah poros roda.
import * as THREE from "three";
import { canvasTexture, clamp, mesh, rng, smooth } from "./util.js";

const Z0 = -1.0, Z1 = 1.3; // ujung pangkal dan ujung moncong
const RODA = 0.62, POROS = 0.97, EKOR = -2.05;
let B = null; // geometri dan material bersama

/** gabungkan beberapa geometri menjadi satu supaya hemat panggilan gambar */
function gabung(daftar) {
  const g = daftar.map((x) => (x.index ? x.toNonIndexed() : x)), hasil = new THREE.BufferGeometry();
  for (const [nama, n] of [["position", 3], ["normal", 3], ["uv", 2]]) {
    const a = new Float32Array(g.reduce((s, x) => s + x.attributes.position.count * n, 0));
    let i = 0;
    for (const x of g) (a.set(x.attributes[nama].array, i), (i += x.attributes[nama].array.length));
    hasil.setAttribute(nama, new THREE.BufferAttribute(a, n));
  }
  return hasil;
}

/** kulit laras: x = keliling, y = pangkal (bawah kanvas) ke moncong (atas kanvas) */
function kulitLaras(dasar, noda, benih, kasar) {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const r = rng(benih);
    g.fillStyle = dasar;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) { // bercak karat dan patina
      const x = r() * w, y = r() * h, R = 8 + r() * r() * 90, q = g.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, `rgba(${noda[i % noda.length]},${0.05 + r() * 0.2})`);
      q.addColorStop(1, `rgba(${noda[i % noda.length]},0)`);
      g.fillStyle = q;
      g.fillRect(x - R, y - R, R * 2, R * 2);
    }
    for (let i = 0; i < 9000; i++) { // bintik cor
      g.fillStyle = `rgba(${r() < 0.6 ? "0,0,0" : "255,240,215"},${r() * 0.16})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
    }
    for (let i = 0; i < 230; i++) { // goresan
      const x = r() * w, y = r() * h, a = (r() - 0.5) * 1.6 + (r() < 0.6 ? 1.57 : 0), l = 10 + r() * r() * 130;
      g.strokeStyle = r() < 0.65 ? `rgba(${kasar ? "70,70,70" : "215,200,175"},${0.12 + r() * 0.4})` : `rgba(0,0,0,${0.2 + r() * 0.35})`;
      g.lineWidth = 0.6 + r() * 1.5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    const jelaga = kasar ? "245,245,245" : "20,18,17", s = g.createLinearGradient(0, 0, 0, h * 0.23);
    s.addColorStop(0, `rgba(${jelaga},0.66)`);
    s.addColorStop(0.35, `rgba(${jelaga},0.42)`);
    s.addColorStop(1, `rgba(${jelaga},0)`);
    g.fillStyle = s;
    g.fillRect(0, 0, w, h * 0.23);
    for (let i = 0; i < 110; i++) { // lidah jelaga ke arah pangkal
      const x = r() * w, p = h * (0.08 + r() * 0.24), q = g.createLinearGradient(0, 0, 0, p);
      q.addColorStop(0, `rgba(${jelaga},0.4)`);
      q.addColorStop(1, `rgba(${jelaga},0)`);
      g.fillStyle = q;
      g.fillRect(x, 0, 4 + r() * 26, p);
    }
  }, { srgb: !kasar });
}

function kayuTua(dasar, debu, benih) {
  return canvasTexture(512, 512, (g, w, h) => {
    const r = rng(benih);
    g.fillStyle = dasar;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { // serat memanjang
      g.strokeStyle = `rgba(${r() < 0.62 ? "24,12,5" : "205,160,105"},${0.06 + r() * 0.26})`;
      g.lineWidth = 0.5 + r() * 2.6;
      const y = r() * h;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + 12 * (r() - 0.5), w * 0.6, y + 20 * (r() - 0.5), w, y);
      g.stroke();
    }
    for (let i = 0; i < 26; i++) { // retak
      g.strokeStyle = "rgba(10,5,2,0.75)";
      g.lineWidth = 0.8 + r() * 1.8;
      const x = r() * w, y = r() * h;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 40 + r() * 130, y + 5 * (r() - 0.5));
      g.stroke();
    }
    for (let i = 0; i < 90 * debu; i++) {
      const x = r() * w, y = r() * h, R = 20 + r() * 80, q = g.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, `rgba(178,158,124,${0.1 + r() * 0.2})`);
      q.addColorStop(1, "rgba(178,158,124,0)");
      g.fillStyle = q;
      g.fillRect(x - R, y - R, R * 2, R * 2);
    }
  }, { repeat: [1, 1] });
}

function bersama() {
  const mat = (o) => new THREE.MeshStandardMaterial(o);
  const kasar = kulitLaras("#747474", ["190,190,190", "60,60,60", "225,225,225"], 11, true);
  const kayu = kayuTua("#5d3d22", 0.25, 21), kayuRoda = kayuTua("#5a4029", 1, 22);
  const logam = (map, o) => mat({ map, roughness: 0.74, roughnessMap: kasar, metalness: 0.88, bumpMap: kasar, bumpScale: 1.4, envMapIntensity: 3, ...o });
  const M = {
    besi: logam(kulitLaras("#6c6e74", ["92,52,28", "20,20,24", "110,112,118"], 12, false)),
    perunggu: logam(kulitLaras("#96703f", ["62,84,62", "42,26,14", "160,116,60"], 13, false)),
    tempa: mat({ color: "#46464a", roughness: 0.95, roughnessMap: kasar, metalness: 0.8, bumpMap: kasar, bumpScale: 1, envMapIntensity: 1.7 }),
    kayu: mat({ map: kayu, roughness: 0.84, bumpMap: kayu, bumpScale: 2.2 }),
    roda: mat({ map: kayuRoda, roughness: 0.92, bumpMap: kayuRoda, bumpScale: 2.2 }),
    lubang: mat({ color: "#050505", roughness: 1, side: THREE.DoubleSide }),
    tali: mat({ color: "#8d7750", roughness: 1 }),
  };

  // ---- laras: profil bubut (jari-jari, z), dengan cincin penguat dan bibir moncong tebal
  const lathe = (p, n = 72) => new THREE.LatheGeometry(p.map(([r, z]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2);
  const cincin = (z, r, t, l) => [[r, z - l], [r + t * 0.75, z - l * 0.8], [r + t, z - l * 0.3], [r + t, z + l * 0.3], [r + t * 0.75, z + l * 0.8], [r - 0.004, z + l]];
  const laras = lathe([
    [0, Z0 - 0.02], [0.05, Z0 - 0.012], [0.082, Z0 + 0.02], [0.094, Z0 + 0.07], [0.082, Z0 + 0.12], [0.052, Z0 + 0.155], [0.05, Z0 + 0.18], // tombol pangkal
    [0.1, Z0 + 0.2], [0.17, Z0 + 0.225], [0.235, Z0 + 0.26], [0.27, Z0 + 0.3], ...cincin(-0.655, 0.292, 0.026, 0.045), [0.288, -0.56],
    ...cincin(-0.22, 0.277, 0.018, 0.03), [0.262, -0.1], [0.256, 0.1], ...cincin(0.24, 0.25, 0.018, 0.028), [0.232, 0.4], [0.212, 0.72], ...cincin(0.92, 0.198, 0.016, 0.024),
    [0.19, 1.0], [0.194, 1.06], [0.214, 1.13], [0.243, 1.2], [0.258, 1.24], [0.256, 1.275], [0.235, Z1], [0.15, Z1], [0.132, 1.285], [0.128, 1.24],
  ]);
  const p = laras.attributes.position, uv = laras.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, clamp((p.getZ(i) - Z0) / (Z1 - Z0)));
  const lubang = lathe([[0.129, 1.26], [0.126, 0.7], [0, 0.65]], 40);

  // ---- roda: pelek kayu persegi, 14 jari-jari, naf kayu; ban, simpai, dan poros besi
  const X = Math.PI / 2, silinder = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
  const pelek = lathe([[0.5, -0.045], [0.592, -0.05], [0.598, -0.04], [0.598, 0.04], [0.592, 0.05], [0.5, 0.045], [0.49, 0.035], [0.49, -0.035], [0.5, -0.045]], 64);
  const pu = pelek.attributes.uv;
  for (let i = 0; i < pu.count; i++) pu.setXY(i, pu.getX(i) * 7, pu.getY(i) * 0.5);
  const jari = Array.from({ length: 14 }, (_, i) => silinder(0.023, 0.034, 0.42, 9).scale(1, 1, 1.25).translate(0, 0.3, 0).rotateZ((i * Math.PI) / 7));
  const naf = lathe([[0.06, -0.15], [0.085, -0.15], [0.1, -0.1], [0.13, -0.05], [0.13, 0.05], [0.1, 0.1], [0.085, 0.15], [0.06, 0.15]], 32);
  const paku = Array.from({ length: 14 }, (_, i) => new THREE.SphereGeometry(0.012, 8, 6).translate(0, 0.545, 0.05).rotateZ(((i + 0.5) * Math.PI) / 7));
  const roda = {
    kayu: gabung([pelek, ...jari, naf]),
    besi: gabung([
      lathe([[0.598, -0.052], [0.617, -0.052], [RODA, -0.046], [RODA, 0.046], [0.617, 0.052], [0.598, 0.052]], 64), ...paku,
      ...[-0.115, 0.115].map((z) => lathe([[0.088, z - 0.02], [0.107, z - 0.02], [0.107, z + 0.02], [0.088, z + 0.02]], 32)),
      silinder(0.052, 0.052, 0.36).rotateX(X),
    ]),
  };

  // ---- kereta: dua papan pipi yang menyatu ke ekor, balok poros, balok silang
  const s = new THREE.Shape();
  s.moveTo(0.42, 0.62);
  s.lineTo(0.4, 0.9);
  s.lineTo(0.13, POROS + 0.01);
  s.absarc(0, POROS, 0.075, 0.1, Math.PI - 0.1, true);
  s.lineTo(-0.14, POROS + 0.01);
  s.bezierCurveTo(-0.3, 0.93, -0.36, 0.78, -0.58, 0.7);
  s.bezierCurveTo(-1.05, 0.55, -1.5, 0.32, EKOR + 0.05, 0.19);
  s.quadraticCurveTo(EKOR - 0.06, 0.12, EKOR, 0.01);
  s.bezierCurveTo(-1.6, 0.0, -1.1, 0.24, -0.55, 0.42);
  s.bezierCurveTo(-0.2, 0.52, 0.2, 0.52, 0.42, 0.62);
  const pipi = (q) => {
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -0.035).rotateY(-X);
    const a = g.attributes.position; // makin ke ekor makin rapat
    for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) + q * (0.375 - 0.2 * smooth(clamp((-0.5 - a.getZ(i)) / 1.5))));
    g.computeVertexNormals();
    return g;
  };
  const balok = (w, h, d, y, z) => new THREE.BoxGeometry(w, h, d).translate(0, y, z);
  const lebarEkor = (z) => 0.375 - 0.2 * smooth(clamp((-0.5 - z) / 1.5));
  const sabuk = (q, z, y, h, miring) => new THREE.BoxGeometry(0.1, h, 0.055).rotateX(miring).translate(q * lebarEkor(z), y, z);
  const kereta = {
    kayu: gabung([pipi(-1), pipi(1), balok(1.12, 0.15, 0.17, RODA - 0.02, 0), balok(0.7, 0.13, 0.12, 0.7, 0.33), balok(0.56, 0.1, 0.16, 0.33, -1.05), balok(0.34, 0.13, 0.34, 0.12, EKOR + 0.2)]),
    besi: gabung([
      silinder(0.045, 0.045, 1.5).rotateZ(X).translate(0, RODA, 0),
      ...[-1, 1].flatMap((q) => [
        new THREE.TorusGeometry(0.092, 0.017, 8, 20, Math.PI).rotateY(X).scale(4.4, 1, 1).translate(q * 0.375, POROS, 0), // tutup poros laras
        sabuk(q, 0.24, 0.74, 0.42, 0), sabuk(q, -0.42, 0.62, 0.34, 0.25), sabuk(q, -1.05, 0.38, 0.31, 0.3), sabuk(q, -1.62, 0.2, 0.25, 0.25),
        ...[[0.33, 0.7], [0.1, 0.72], [-0.12, 0.74], [-0.8, 0.5], [-1.3, 0.3]].map(([z, y]) => new THREE.SphereGeometry(0.024, 10, 8).scale(0.7, 1, 1).translate(q * (lebarEkor(z) + 0.047), y, z)),
      ]),
      new THREE.TorusGeometry(0.075, 0.017, 10, 24).rotateX(X).translate(0, 0.13, EKOR - 0.07),
    ]),
  };
  const trunion = silinder(0.072, 0.072, 0.88, 28).rotateZ(X);
  const cincinSumbu = new THREE.TorusGeometry(0.026, 0.011, 8, 18).rotateX(X);
  const tali = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.03, 0], [0, 0.05, 0], [0.012, 0.11, -0.03], [-0.004, 0.16, -0.075]].map((a) => new THREE.Vector3(...a))), 20, 0.011, 8);
  B = { M, laras, lubang, roda, kereta, trunion, cincinSumbu, tali, sekrup: silinder(0.032, 0.032, 1, 16).translate(0, 0.5, 0) };
  return B;
}

/** besar = skala seluruh meriam (kiper 1.5); warna = bahan laras */
export function createMeriam(parent, { besar = 1, warna = "besi", benih = 1 } = {}) {
  const b = B ?? bersama(), { M } = b;
  const root = new THREE.Group(), badan = new THREE.Group(), laras = new THREE.Group();
  root.scale.setScalar(besar);
  parent.add(root);
  root.add(badan);
  mesh(b.kereta.kayu, M.kayu, badan);
  mesh(b.kereta.besi, M.tempa, badan);
  const roda = [-1, 1].map((s) => {
    const g = new THREE.Group(), p = new THREE.Group();
    g.position.set(s * 0.65, RODA, 0);
    g.rotation.y = s * Math.PI / 2;
    g.add(p);
    badan.add(g);
    mesh(b.roda.kayu, M.roda, p);
    mesh(b.roda.besi, M.tempa, p);
    return { p, s, awal: benih * 1.7 + s };
  });
  laras.position.set(0, POROS, 0);
  badan.add(laras);
  const tabung = mesh(b.laras, M[warna], laras);
  tabung.rotation.z = benih * 2.4; // noda tiap laras berbeda
  mesh(b.lubang, M.lubang, laras, { cast: false });
  mesh(b.trunion, M[warna], laras);
  mesh(b.cincinSumbu, M.tempa, laras, { pos: [0, 0.29, -0.5] });
  const tali = mesh(b.tali, M.tali, laras, { pos: [0, 0.29, -0.5] });
  const sekrup = mesh(b.sekrup, M.tempa, badan, { pos: [0, 0.36, -0.52] });
  const ujung = new THREE.Object3D(), moncong = new THREE.Object3D();
  ujung.position.set(-0.004, 0.45, -0.575);
  moncong.position.set(0, 0, Z1 + 0.02);
  laras.add(ujung, moncong);

  /** pos/ry = tempat; laras = sudut naik (rad); roda = jarak gelinding (m); mundur = hentakan mundur (m); ungkit = roda terangkat, ekor menancap */
  function apply({ pos = [0, 0, 0], ry = 0, laras: ang = 0.08, roda: jalan = 0, mundur = 0, ungkit = 0, sumbu = true, skala = besar } = {}) {
    root.scale.setScalar(skala);
    root.position.set(pos[0] - Math.sin(ry) * mundur, pos[1], pos[2] - Math.cos(ry) * mundur);
    root.rotation.y = ry;
    badan.rotation.x = -ungkit; // berputar di ujung ekor
    badan.position.set(0, -EKOR * Math.sin(ungkit), EKOR * (1 - Math.cos(ungkit)));
    laras.rotation.x = -ang;
    roda.forEach(({ p, s, awal }) => (p.rotation.z = awal - (s * (jalan - mundur)) / (RODA * skala)));
    sekrup.scale.y = Math.max(0.05, POROS - 0.52 * Math.sin(ang) - 0.29 * Math.cos(ang) - 0.35);
    tali.visible = sumbu;
  }
  apply();
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  const titik = (o) => (root.updateWorldMatrix(true, true), o.getWorldPosition(v).toArray());
  return { root, apply, benih, besar, moncong: () => titik(moncong), ujungSumbu: () => titik(ujung), arah: () => (root.updateWorldMatrix(true, true), moncong.getWorldQuaternion(q), v.set(0, 0, 1).applyQuaternion(q).toArray()) };
}

/** hentakan tembakan: u = detik sejak meledak. Sebelum itu meriam benar-benar diam. */
export const tembak = (u, k = 1) => (u < 0 ? {} : { sumbu: false, mundur: 0.85 * k * (1 - Math.exp(-u * 5)), ungkit: 0.085 * k * Math.exp(-u * 3.2) * Math.abs(Math.sin(Math.min(u * 8, Math.PI * 1.9))) });
