// Penonton kartun: 6 variasi orang, tiga tingkat detail, dipilih ulang tiap frame menurut jarak kamera.
// Semua gerak dihitung di shader dari waktu hf-seek; random selalu dari rng(benih).
import * as THREE from "three";
import { clamp, rng } from "./util.js";

const VARIASI = ["pendek", "panjang", "hijab", "topi", "botak", "anak"];
const MAKS_DEKAT = 60, F = 24; // 6 atribut vec4 per orang
// nomor bagian untuk pewarnaan: 0 kulit, 1 rambut, 2 baju, 3 celana, 4 syal leher, 5 bendera, 6 syal terangkat, 7 putih, 8 gelap, 9 mulut, 10 gagang
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** susun satu orang; q: 2 dekat, 1 sedang, 0 jauh */
function orang(jenis, q) {
  const P = [], N = [], B = [], J = [], T = [], M = [];
  /** tambah geometri; berdiri = geometri kembar pada posisi berdiri (kaki) */
  const tambah = (g, bag, sendi = 0, berdiri = null, naik = [0, 0.3, 0.06]) => {
    const a = g.index ? g.toNonIndexed() : g, b = berdiri && (berdiri.index ? berdiri.toNonIndexed() : berdiri), p = a.attributes.position, n = a.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i), p.getY(i), p.getZ(i));
      N.push(n.getX(i), n.getY(i), n.getZ(i));
      B.push(bag);
      J.push(sendi);
      b ? T.push(b.attributes.position.getX(i) - p.getX(i), b.attributes.position.getY(i) - p.getY(i), b.attributes.position.getZ(i) - p.getZ(i)) : T.push(...naik);
    }
  };
  const bola = (r, s, p, w = [20, 12, 6][2 - q], h = [14, 8, 4][2 - q]) => new THREE.SphereGeometry(r, w, h).scale(...s).translate(...p);
  const ruas = (a, b, r0, r1, n = [10, 6, 4][2 - q]) => {
    const A = V(...a), C = V(...b), g = q === 2 ? new THREE.CapsuleGeometry(1, 1, 4, n) : new THREE.CylinderGeometry(1, 1, 1, n, 1, q === 0);
    const L = A.distanceTo(C), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { // y -> 0 (A) .. 1 (C)
      let y = p.getY(i), t = q === 2 ? clamp(y + 0.5) : y + 0.5;
      const r = r0 + (r1 - r0) * t, sisa = q === 2 ? (y - clamp(y, -0.5, 0.5)) * r : 0;
      p.setXYZ(i, p.getX(i) * r, t * L + sisa, p.getZ(i) * r);
    }
    g.computeVertexNormals();
    return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), C.sub(A).normalize())).translate(...a);
  };
  // badan: bahu lebar, pinggang lebih ramping, tidak seperti kapsul
  const badan = new THREE.LatheGeometry([[0, 0.34], [0.15, 0.35], [0.175, 0.45], [0.168, 0.58], [0.2, 0.74], [0.215, 0.83], [0.17, 0.905], [0.075, 0.95], [0, 0.955]].filter((_, i) => q > 0 || i % 2 === 0 || i === 5).map(([r, y]) => new THREE.Vector2(r, y)), [22, 10, 6][2 - q]).scale(1.08, 1, 0.74);
  tambah(badan, 2);
  if (q > 0) {
    tambah(ruas([0, 0.9, 0], [0, 1.02, 0.01], 0.07, 0.065), 0);
    for (const s of [-1, 1]) {
      tambah(ruas([s * 0.1, 0.42, 0], [s * 0.12, 0.43, 0.34], 0.095, 0.075), 3, 0, ruas([s * 0.1, 0.72, 0.06], [s * 0.11, 0.38, 0.09], 0.095, 0.075));
      tambah(ruas([s * 0.12, 0.42, 0.35], [s * 0.12, 0.05, 0.38], 0.07, 0.055), 3, 0, ruas([s * 0.11, 0.38, 0.09], [s * 0.11, 0.05, 0.08], 0.07, 0.055));
      tambah(bola(0.075, [0.85, 0.6, 1.5], [s * 0.12, 0.04, 0.42]), 8, 0, bola(0.075, [0.85, 0.6, 1.5], [s * 0.11, 0.04, 0.13]));
    }
  } else tambah(new THREE.BoxGeometry(0.34, 0.16, 0.34).translate(0, 0.42, 0.15), 3, 0, new THREE.BoxGeometry(0.32, 0.72, 0.18).translate(0, 0.36, 0.06));
  // lengan lurus ke bawah; bahu di (±0.225, 0.85, 0), siku di 0.60, pergelangan di 0.37
  for (const s of [-1, 1]) {
    const x = s * 0.235, sd = s > 0 ? 2 : 3;
    tambah(ruas([x, 0.85, 0], [x, 0.61, 0], 0.075, 0.056), 2, sd);
    tambah(ruas([x, 0.6, 0], [x, 0.38, 0], 0.052, 0.042), jenis === "hijab" ? 2 : 0, sd);
    if (q > 0) tambah(bola(0.058, [0.8, 1.15, 0.95], [x, 0.33, 0.005]), 0, sd);
  }
  // kepala
  const ky = 1.17;
  tambah(bola(0.205, [0.94, 1.06, 0.98], [0, ky, 0.01]), 0, 1);
  if (q > 0) for (const s of [-1, 1]) if (jenis !== "hijab") tambah(bola(0.045, [0.5, 1, 0.8], [s * 0.195, ky - 0.01, 0.0], 8, 6), 0, 1);
  const tudung = (r, sudut, s, p, miring) => new THREE.SphereGeometry(r, [22, 11, 6][2 - q], [12, 6, 3][2 - q], 0, Math.PI * 2, 0, sudut).scale(...s).rotateX(miring).translate(...p);
  if (jenis === "pendek" || jenis === "anak") {
    tambah(tudung(0.222, 1.5, [0.97, 1.04, 1.0], [0, ky + 0.012, -0.008], -0.42), 1, 1);
    if (q === 2) tambah(bola(0.13, [1.15, 0.55, 0.9], [0.03, ky + 0.19, 0.07], 18, 12), 1, 1);
  } else if (jenis === "panjang") {
    tambah(tudung(0.232, 1.62, [0.98, 1.04, 1.02], [0, ky + 0.012, -0.012], -0.42), 1, 1);
    tambah(bola(0.2, [1.08, 1.45, 0.62], [0, ky - 0.13, -0.1]), 1, 1);
  } else if (jenis === "hijab") {
    tambah(tudung(0.243, 2.45, [0.97, 1.05, 1.02], [0, ky, -0.02], -1.12), 1, 1);
    tambah(new THREE.ConeGeometry(0.27, 0.34, [20, 10, 6][2 - q], 1, true).scale(1, 1, 0.8).translate(0, 0.9, 0.01), 1);
  } else if (jenis === "topi") {
    tambah(tudung(0.226, 1.42, [0.98, 1.0, 1.02], [0, ky + 0.035, 0], -0.12), 1, 1);
    tambah(new THREE.CylinderGeometry(0.15, 0.16, 0.022, [18, 9, 5][2 - q]).scale(1, 1, 1.05).translate(0, ky + 0.075, 0.2), 1, 1);
    if (q > 0) tambah(bola(0.2, [0.97, 0.7, 0.85], [0, ky - 0.03, -0.035]), 8, 1);
  }
  if (q === 2) { // wajah sederhana
    for (const s of [-1, 1]) {
      tambah(bola(0.043, [0.95, 1.12, 0.55], [s * 0.072, ky + 0.02, 0.182], 14, 10), 7, 1);
      tambah(bola(0.021, [1, 1.15, 0.6], [s * 0.069, ky + 0.018, 0.205], 10, 8), 8, 1);
      tambah(bola(0.04, [1, 0.24, 0.4], [s * 0.074, ky + 0.092, 0.182], 10, 6).rotateZ(0), 8, 1);
    }
    tambah(bola(0.028, [0.85, 1, 1], [0, ky - 0.035, 0.212], 10, 8), 0, 1);
    tambah(bola(0.05, [1, 0.75, 0.35], [0, ky - 0.1, 0.18], 14, 8), 9, 1);
  }
  if (q > 0) {
    const sy = new THREE.TorusGeometry(0.115, 0.045, q === 2 ? 10 : 5, q === 2 ? 22 : 9).rotateX(Math.PI / 2).scale(1.1, 0.95, 0.95).translate(0, 0.955, 0.0);
    tambah(sy, 4);
    tambah(new THREE.BoxGeometry(0.075, 0.3, 0.03).rotateX(-0.1).translate(0.07, 0.8, 0.165), 4);
    tambah(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 5).rotateX(Math.PI / 2).translate(-0.235, 0.33, 0.2), 10, 3);
  }
  const kain = new THREE.PlaneGeometry(0.3, 0.2, q === 2 ? 8 : 2, 1).rotateY(Math.PI / 2).rotateX(Math.PI / 2).translate(-0.235, 0.33 - 0.15, 0.37);
  tambah(kain, 5, 3);
  tambah(new THREE.PlaneGeometry(0.78, 0.13, q === 2 ? 12 : 3, 1).translate(0, 1.66, 0.03), 6);
  void M;
  const g = new THREE.BufferGeometry(), A = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute("position", A(P, 3));
  g.setAttribute("normal", A(N, 3));
  g.setAttribute("tegak", A(T, 3));
  const bj = new Float32Array(B.length * 2);
  B.forEach((b, i) => bj.set([b, J[i]], i * 2));
  g.setAttribute("bj", new THREE.BufferAttribute(bj, 2));
  return g;
}

const VERT = /* glsl */ `
  attribute vec3 tegak; attribute vec2 bj; attribute vec4 iA, iB, iC, iD, iE, iF;
  uniform float waktu, hidup, tamuHidup; uniform vec4 rA, rB; uniform vec2 asalA, asalB; uniform vec4 lirik; uniform float lirikR;
  varying vec3 vC;
  mat3 rX(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,-s, 0.,s,c); }
  mat3 rZ(float a){ float c = cos(a), s = sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
  mat3 rY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
  // rA/rB: x jenis (0 tidak ada, 1 gol meriam, 2 gol MU, 3 dentuman, 4 tertawa), y detik sejak mulai, z lama
  float masuk(vec4 r, vec2 asal, float f){
    if (r.x < 0.5) return 0.0;
    float d = distance(iA.xz, asal), tunda = 0.2 + 0.4 * clamp(d / 75.0, 0.0, 1.0) + 0.12 * f, u = r.y - tunda;
    if (r.x > 2.5 && r.x < 3.5) u = r.y - 0.03 - 0.12 * f - d * 0.006;
    float e = smoothstep(0.0, 0.22, u) * (1.0 - smoothstep(r.z - 0.7, r.z, u - 0.3 * f));
    if (r.x > 2.5 && r.x < 3.5) e *= 1.0 - smoothstep(24.0, 36.0, d);
    return e;
  }
  void main(){
    float f = iB.z, tamu = mod(iB.w, 2.0), syal = step(1.5, mod(iB.w, 4.0)), bendera = step(3.5, iB.w), sendi = bj.y, bag = bj.x;
    float f2 = fract(f * 17.31), f3 = fract(f * 53.7), h = mix(hidup, tamuHidup, tamu);
    float fase = f * 40.0, s = sendi > 2.5 ? -1.0 : 1.0;
    // ---- diam: bergoyang, menoleh, sesekali bertepuk tangan
    float goyang = 0.035 * sin(waktu * (0.9 + 0.5 * f2) + fase);
    float toleh = 0.55 * sin(waktu * 0.31 + fase) * smoothstep(0.35, 0.8, sin(waktu * 0.43 + f3 * 30.0)) + 0.08 * sin(waktu * 0.9 + fase);
    float ang = 0.05 * sin(waktu * 1.3 + fase * 1.7);
    float tep = smoothstep(1.0 - 0.75 * h, 1.1 - 0.75 * h, 0.5 + 0.5 * sin(waktu * 0.7 + f2 * 60.0) * sin(waktu * 0.23 + f3 * 40.0));
    float detak = sin(waktu * (13.0 + 5.0 * f2) + fase);
    vec4 L = vec4(0.35, 0.12, 1.05, 0.35); // angkat, buka, tekuk depan, tekuk dalam
    L = mix(L, vec4(0.72, 0.05, 1.0, 0.42 + 0.16 * detak), tep);
    float berdiri = step(0.94 - 0.35 * h * h, f2) * smoothstep(0.35, 0.7, h), lompat = 0.0, buka = 0.12, angkatSyal = 0.0, condong = 0.0;
    // ---- reaksi yang menjalar
    for (int i = 0; i < 2; i++) {
      vec4 r = i == 0 ? rA : rB; vec2 asal = i == 0 ? asalA : asalB;
      float e = masuk(r, asal, f3); if (e <= 0.0) continue;
      bool gol = r.x < 1.5, golMU = r.x > 1.5 && r.x < 2.5, dentum = r.x > 2.5 && r.x < 3.5;
      float senang = gol ? 1.0 - tamu : golMU ? tamu : 0.0, sedih = (gol || golMU) ? 1.0 - senang : 0.0;
      if (senang > 0.5) {
        float ay = waktu * (6.5 + 2.0 * f2) + fase, k = e * step(f2, 0.94);
        lompat = max(lompat, k * 0.24 * abs(sin(ay))); berdiri = mix(berdiri, 1.0, k);
        L = mix(L, vec4(0.1 * sin(ay), 2.72 + 0.16 * sin(ay * 0.5 + s), 0.0, 0.12), k);
        angkatSyal = max(angkatSyal, k * syal); buka = mix(buka, 1.0, k); ang = mix(ang, 0.18, k);
      } else if (sedih > 0.5) {
        float k = e * step(f2, 0.78);
        L = mix(L, vec4(0.0, 2.3, 0.0, 1.32), k); ang = mix(ang, -0.12 + 0.05 * sin(waktu * 2.0 + fase), k); buka = mix(buka, 0.75, k); berdiri = mix(berdiri, step(0.6, f3), k);
      } else if (dentum) {
        L = mix(L, vec4(0.0, 2.0, 0.0, 1.9), e); ang = mix(ang, -0.3, e); condong = mix(condong, 0.22, e); buka = mix(buka, 0.5, e);
      } else if (tamu < 0.5) {
        float ay = waktu * (9.0 + 3.0 * f2) + fase; bool tepuk = f3 < 0.6;
        L = mix(L, tepuk ? vec4(0.8, 0.05, 1.0, 0.42 + 0.18 * detak) : vec4(0.45, 0.2, 1.5, 0.75), e);
        condong = mix(condong, -0.1 + 0.09 * sin(ay), e); ang = mix(ang, 0.2 + 0.08 * sin(ay), e); buka = mix(buka, 0.95, e);
      }
    }
    // ---- menatap satu titik (tetangga Mas Fans), wajah datar dan tangan diam
    vec2 ke = lirik.xy - iA.xz; float dk = length(ke), kl = lirik.z * (1.0 - smoothstep(lirikR * 0.7, lirikR, dk));
    if (kl > 0.0) {
      float yaw = atan(ke.x, ke.y) - iA.w; yaw = mod(yaw + 3.14159, 6.28318) - 3.14159;
      toleh = mix(toleh, clamp(yaw, -1.35, 1.35), kl); ang = mix(ang, 0.0, kl); buka = mix(buka, 0.1, kl); goyang *= 1.0 - kl;
      L = mix(L, vec4(0.35, 0.12, 1.05, 0.35), kl); berdiri *= 1.0 - kl; lompat *= 1.0 - kl;
    }
    vec3 p = position, n = normal; float skala = 1.0;
    if (bag > 3.5 && bag < 4.5) skala = syal * (1.0 - step(0.3, angkatSyal));
    if (bag > 4.5 && bag < 5.5 || bag > 9.5) skala = bendera;
    if (bag > 5.5 && bag < 6.5) skala = step(0.3, angkatSyal);
    if (bag > 8.5 && bag < 9.5) p.y = 1.07 + (p.y - 1.07) * mix(0.16, 1.0, buka);
    if (sendi > 0.5 && sendi < 1.5) { // kepala berputar di leher
      vec3 c = vec3(0.0, 1.0, 0.0); mat3 R = rY(toleh) * rX(ang); p = R * (p - c) + c; n = R * n;
    } else if (sendi > 1.5) {
      if (bendera > 0.5 && s < 0.0) { float ay = waktu * (3.0 + 2.0 * f2) + fase; L = vec4(0.95 + 0.12 * sin(ay), 0.3 + 0.35 * sin(ay), 0.75, 0.0); }
      if (bag > 4.5 && bag < 5.5) p.x += 0.03 * sin(waktu * 9.0 + p.y * 18.0 + fase);
      vec3 b = vec3(s * 0.225, 0.85, 0.0), k = vec3(s * 0.225, 0.605, 0.0);
      float lw = smoothstep(0.63, 0.58, p.y);
      mat3 A = rZ(s * L.y) * rX(-L.x), D = rZ(s * L.w * lw) * rX(-L.z * lw);
      if (L.w > 0.0 && L.y < 1.0) D = rZ(-s * L.w * lw) * rX(-L.z * lw);
      p = D * (p - k) + k; n = D * n; p = A * (p - b) + b; n = A * n;
    }
    if (bag > 5.5 && bag < 6.5) { p.y += 0.035 * sin(p.x * 9.0 + waktu * 11.0 + fase); p.z += 0.05 * sin(p.x * 7.0 + waktu * 9.0); }
    if (condong != 0.0 && sendi + bag > 0.0 && bag != 3.0 && (bag != 8.0 || sendi > 0.5)) p.z += sin(condong) * max(0.0, p.y - 0.4);
    p += tegak * berdiri; p.y += lompat; p.x += goyang * max(0.0, p.y - 0.35);
    p *= vec3(iB.x, iB.y, iB.x) * skala;
    mat3 K = rY(iA.w); p = K * p + iA.xyz; n = normalize(K * n);
    // ---- cahaya malam: sorot dari atap depan, sedikit dari belakang
    vec3 w = iC.rgb;
    if (bag < 0.5) w = iD.rgb; else if (bag < 1.5) w = iE.rgb; else if (bag < 2.5) w = iC.rgb; else if (bag < 3.5) w = vec3(0.02, 0.024, 0.045) + 0.05 * f3;
    else if (bag < 4.5 || (bag > 5.5 && bag < 6.5)) w = f2 < 0.5 || mod(floor(position.x * 9.0 + 20.0), 2.0) < 0.5 ? iF.rgb : vec3(0.82, 0.8, 0.76);
    else if (bag < 5.5) w = iF.rgb; else if (bag < 7.5) w = vec3(0.85); else if (bag < 8.5) w = vec3(0.012, 0.01, 0.012); else if (bag < 9.5) w = vec3(0.12, 0.012, 0.016); else w = vec3(0.5);
    vec3 ld = normalize(vec3(-iA.x * 0.6, 26.0, -iA.z * 0.6));
    float dp = max(0.0, dot(n, ld)), dn = max(0.0, dot(n, normalize(vec3(-iA.x, 6.0, -iA.z))));
    vC = w * (vec3(0.16, 0.19, 0.3) + vec3(1.0, 0.98, 0.94) * (0.62 * dp + 0.72 * dn)) * iC.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }`;
const FRAG = `varying vec3 vC; uniform vec3 kabutW; uniform float kabutK; void main(){ float d = gl_FragCoord.z / gl_FragCoord.w; float k = 1.0 - exp(-kabutK * kabutK * d * d); gl_FragColor = vec4(mix(vC, kabutW, k), 1.0); }`;

const BAJU_RUMAH = ["#c4101c", "#d0141f", "#b00e19", "#ece8e2", "#c4101c", "#f1eeea", "#a50c17", "#cf1a24"], BAJU_LAIN = ["#17181d", "#6d717a", "#1b2745", "#cdbf9f", "#23252e", "#8f939b"], BAJU_TAMU = ["#1a1c26", "#1b2745", "#6d717a", "#14151d", "#cdbf9f", "#2b2e3c", "#8f1420"];
const KULIT = ["#dca283", "#cf8f6d", "#c98a66", "#a26a47", "#83502f", "#6b412a"], RAMBUT = ["#120d0b", "#1c1210", "#3a2216", "#5a3a1e", "#8a8580", "#0e0e12"], HIJAB = ["#d8cbb2", "#8f1420", "#20222c", "#e9e5dd", "#3c4a6b", "#6b6f78"];

/** kursi: [{pos, ry, b, tk, tamu}] yang terisi */
export function buatPenonton(grup, daftar) {
  const r = rng(909), n = daftar.length, data = new Float32Array(n * F), jenis = new Uint8Array(n), hilang = new Uint8Array(n), c = new THREE.Color();
  const pilih = (a) => a[Math.floor(r() * a.length)];
  daftar.forEach((d, i) => {
    const v = r(), j = v < 0.3 ? 0 : v < 0.5 ? 1 : v < 0.65 ? 2 : v < 0.8 ? 3 : v < 0.9 ? 4 : 5, anak = j === 5, tinggi = (anak ? 0.74 : 0.94 + r() * 0.16), lebar = tinggi * (anak ? 1 : 0.9 + r() * 0.26);
    jenis[i] = j;
    const syal = r() < 0.24 ? 2 : 0, bendera = !syal && r() < 0.05 ? 4 : 0, baris = d.tk === 0 ? d.b / 13 : d.tk === 1 ? 0.75 : 0.55 + (d.b / 15) * 0.45;
    const w = (s) => c.set(s).toArray(), o = i * F;
    data.set([d.pos[0] + (r() - 0.5) * 0.1, d.pos[1], d.pos[2] + (r() - 0.5) * 0.1, d.ry + (r() - 0.5) * 0.3], o);
    data.set([lebar, tinggi, r(), (d.tamu ? 1 : 0) + syal + bendera], o + 4);
    data.set([...w(d.tamu ? pilih(BAJU_TAMU) : r() < 0.65 ? pilih(BAJU_RUMAH) : pilih(BAJU_LAIN)), (1.0 - 0.52 * baris) * (0.88 + r() * 0.24)], o + 8);
    data.set([...w(pilih(KULIT)), 0], o + 12);
    data.set([...w(j === 2 ? pilih(HIJAB) : j === 3 ? pilih(["#b10f1b", "#17181d", "#e8e4dc", "#1b2745"]) : pilih(RAMBUT)), 0], o + 16);
    data.set([...w(d.tamu ? pilih(["#cdbf9f", "#1a1c26"]) : "#c4101c"), 0], o + 20);
  });
  const u = {
    waktu: { value: 0 }, hidup: { value: 0.25 }, tamuHidup: { value: 0.25 }, rA: { value: new THREE.Vector4() }, rB: { value: new THREE.Vector4() }, asalA: { value: new THREE.Vector2() }, asalB: { value: new THREE.Vector2() },
    lirik: { value: new THREE.Vector4() }, lirikR: { value: 3 }, kabutW: { value: new THREE.Color("#0a1024") }, kabutK: { value: 0.006 },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
  const kolam = [0, 1, 2].map((q) => VARIASI.map((v, j) => {
    const dasar = orang(v, q), g = new THREE.InstancedBufferGeometry(), banyak = jenis.reduce((s, x) => s + (x === j), 0), kap = q === 2 ? MAKS_DEKAT : banyak;
    for (const k in dasar.attributes) g.setAttribute(k, dasar.attributes[k]);
    const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(kap * F), F);
    buf.setUsage(THREE.DynamicDrawUsage);
    ["iA", "iB", "iC", "iD", "iE", "iF"].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    grup.add(m);
    return { m, g, buf, n: 0, kap };
  }));
  const pv = new THREE.Matrix4(), hitung = { dekat: 0, sedang: 0, jauh: 0 };

  /** pilih tingkat detail menurut besar orang di layar; dipanggil sekali sebelum menggambar */
  function susun(cam, H = 1920) {
    pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const e = pv.elements, fy = (cam.projectionMatrix.elements[5] * H) / 2, dekat = [];
    for (const a of kolam) for (const k of a) k.n = 0;
    const taruh = (q, i) => {
      const k = kolam[q][jenis[i]];
      k.buf.array.set(data.subarray(i * F, i * F + F), k.n++ * F);
    };
    hitung.dekat = hitung.sedang = hitung.jauh = 0;
    for (let i = 0; i < n; i++) {
      if (hilang[i]) continue;
      const o = i * F, x = data[o], y = data[o + 1] + 0.8, z = data[o + 2], w = e[3] * x + e[7] * y + e[11] * z + e[15];
      if (w < 0.3) continue;
      const tepi = 1.6 * (fy / (H / 2)) * 1.9; // kelonggaran di pinggir layar
      if (Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) > w + tepi || Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) > w + tepi) continue;
      const px = (1.35 * fy) / w;
      if (px > 150) dekat.push([w, i]);
      else if (px > 62) taruh(1, i), hitung.sedang++;
      else taruh(0, i), hitung.jauh++;
    }
    dekat.sort((a, b) => a[0] - b[0]).forEach(([, i], k) => (k < MAKS_DEKAT ? (taruh(2, i), hitung.dekat++) : (taruh(1, i), hitung.sedang++)));
    for (const a of kolam) for (const k of a) {
      k.m.visible = k.n > 0;
      k.g.instanceCount = k.n;
      k.buf.clearUpdateRanges();
      k.buf.addUpdateRange(0, k.n * F);
      k.buf.needsUpdate = true;
    }
  }

  // kilatan kamera ponsel: kecil dan jarang
  const kg = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)), km = new THREE.PointsMaterial({ color: new THREE.Color(7, 7.5, 9), size: 0.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const ponsel = new THREE.Points(kg, km);
  ponsel.frustumCulled = false;
  grup.add(ponsel);
  const JENIS = { gol: 1, golMU: 2, dentum: 3, tawa: 4 };
  return {
    u, susun, hitung, jumlah: n,
    kosongkan: (x, z, rad, tk = 0) => daftar.forEach((d, i) => d.tk === tk && Math.hypot(d.pos[0] - x, d.pos[2] - z) < rad && (hilang[i] = 1)),
    /** reaksi: [{jenis: "gol"|"golMU"|"dentum"|"tawa", mulai, lama, asal: [x, z]}], paling banyak dua yang terakhir dimulai */
    set(t, { hidup, tamu, reaksi = [], lirik = null, kabut = 0.006 }) {
      u.waktu.value = t;
      u.hidup.value = clamp(hidup);
      u.tamuHidup.value = clamp(tamu);
      u.kabutK.value = kabut;
      const a = reaksi.filter((q) => t >= q.mulai && t < q.mulai + (q.lama ?? 3) + 1).slice(-2);
      [["rA", "asalA"], ["rB", "asalB"]].forEach(([k, s], i) => {
        const q = a[i];
        u[k].value.set(q ? JENIS[q.jenis] : 0, q ? t - q.mulai : 0, q ? q.lama ?? 3 : 0, 0);
        if (q) u[s].value.set(...(q.asal ?? [0, 0]));
      });
      u.lirik.value.set(...(lirik ? [lirik.x, lirik.z, lirik.kuat ?? 1, 0] : [0, 0, 0, 0]));
      u.lirikR.value = lirik?.rad ?? 3;
      const p = kg.attributes.position;
      for (let i = 0; i < 3; i++) {
        const f = t * 0.55 + i / 3, k = Math.floor(f), q = rng(k * 37 + i * 911), j = Math.floor(q() * n) * F, on = f - k < 0.05 && q() < 0.75;
        p.setXYZ(i, data[j], on ? data[j + 1] + 1.05 : -50, data[j + 2]);
      }
      p.needsUpdate = true;
    },
  };
}
