// Stadion malam: mangkuk oval tiga tingkat, atap cincin putih berangka baja, lampu di bibir atap, dua layar skor, fasad dan plaza.
// Tanpa logo klub, nama stadion, atau nama sponsor. Satu satuan = kira-kira satu meter kartun; gawang di z = -32 dan z = +32.
import * as THREE from "three";
import { canvasTexture, clamp, lerp, mesh, rng, std } from "./util.js";

export const LAP = { x: 22, z: 32 }; // setengah ukuran lapangan
export const GAWANG = { l: 5.6, t: 2.35, d: 1.9 };

// ------------------------------------------------------------------ garis lapangan, dihitung di shader supaya tajam dari jarak berapa pun
const GARIS = /* glsl */ `
  float kotak(vec2 p, vec2 c, vec2 h){ vec2 d = abs(p - c) - h; return abs(length(max(d, 0.0)) + min(max(d.x, d.y), 0.0)); }
  float garisLap(vec2 p){
    vec2 q = vec2(p.x, abs(p.y));
    float d = kotak(p, vec2(0.0), vec2(${LAP.x}.0, ${LAP.z}.0));
    if (abs(p.x) < ${LAP.x}.0) d = min(d, abs(p.y));
    d = min(d, abs(length(p) - 5.6));
    d = min(d, kotak(q, vec2(0.0, 32.0 - 4.6), vec2(9.6, 4.6)));
    d = min(d, kotak(q, vec2(0.0, 32.0 - 1.7), vec2(4.9, 1.7)));
    float busur = abs(length(q - vec2(0.0, 25.6)) - 4.4);
    if (q.y < 22.8) d = min(d, busur);
    d = min(d, max(length(p) - 0.12, 0.0));
    d = min(d, max(length(q - vec2(0.0, 25.6)) - 0.12, 0.0));
    return d;
  }
  vec3 warnaRumput(vec2 p, float n){
    float s = smoothstep(-0.04, 0.04, sin(p.y * 0.7854));
    vec3 c = mix(vec3(0.012, 0.086, 0.014), vec3(0.036, 0.178, 0.024), s);
    c *= 0.6 + 0.5 * n;
    if (abs(p.x) > 23.6 || abs(p.y) > 34.2) c *= vec3(0.55, 0.6, 0.62);
    return c;
  }`;

function buatRumput(grup) {
  const noise = canvasTexture(256, 256, (g, w) => {
    const r = rng(5), im = g.createImageData(w, w);
    for (let i = 0; i < w * w; i++) {
      const v = 90 + r() * 130;
      im.data.set([v, v, v, 255], i * 4);
    }
    g.putImageData(im, 0, 0);
    g.globalAlpha = 0.6;
    g.filter = "blur(1.2px)";
    g.drawImage(g.canvas, 0, 0);
  }, { srgb: false, repeat: [1, 1] });
  const mat = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.7, specularIntensity: 0.5, clearcoat: 0.08, clearcoatRoughness: 0.4, envMapIntensity: 0.45 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.tN = { value: noise };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = (modelMatrix * vec4(position, 1.0)).xz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vP; uniform sampler2D tN; ${GARIS}`)
      .replace("#include <color_fragment>", `
        float nz = texture2D(tN, vP * 0.9).r * 0.5 + texture2D(tN, vP * 0.13).r * 0.3 + texture2D(tN, vP * 0.031).r * 0.2;
        float aa = fwidth(length(vP)) + 0.004;
        float gr = 1.0 - smoothstep(0.075 - aa, 0.075 + aa, garisLap(vP));
        diffuseColor.rgb = mix(warnaRumput(vP, nz), vec3(0.74, 0.78, 0.74) * (0.75 + 0.35 * nz), gr);`)
      .replace("#include <normal_fragment_maps>", `
        { float far = 1.0 - smoothstep(0.01, 0.10, fwidth(vP.x) + fwidth(vP.y));
          vec2 e = vec2(texture2D(tN, vP * 1.7).r, texture2D(tN, vP.yx * 1.7 + 0.37).r) - 0.6;
          normal = normalize(normal + (viewMatrix * vec4(e.x, 0.0, e.y, 0.0)).xyz * (0.16 + 0.5 * far)); }`);
  };
  mesh(new THREE.PlaneGeometry(54, 76), mat, grup, { rot: [-Math.PI / 2, 0, 0], cast: false });

  // helai rumput 3D di sekitar titik fokus: posisi dibungkus (modulo) supaya petak ikut kamera tanpa helai yang bergeser
  const N = 52000, L = 15;
  const blade = new THREE.BufferGeometry();
  blade.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.3, 0.55, 0, 0.3, 0.55, 0, 0, 1, 0], 3));
  blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = blade.index;
  geo.attributes.position = blade.attributes.position;
  const a = new Float32Array(N * 4), r = rng(77);
  for (let i = 0; i < N; i++) a.set([r() * L, r() * L, r() * 6.283, r()], i * 4);
  geo.setAttribute("a", new THREE.InstancedBufferAttribute(a, 4));
  geo.instanceCount = N;
  const u = { pusat: { value: new THREE.Vector2() }, waktu: { value: 0 }, tN: { value: noise }, terang: { value: 1 }, fogC: { value: new THREE.Color() }, bayang: { value: 0 } };
  const bm = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute vec4 a; uniform vec2 pusat; uniform float waktu; uniform sampler2D tN; varying vec3 vC; ${GARIS}
      void main(){
        vec2 p = pusat + mod(a.xy - pusat, ${L}.0) - ${L}.0 * 0.5;
        float tepi = 1.0 - smoothstep(0.72, 1.0, length(p - pusat) / (${L}.0 * 0.5));
        float h = (0.045 + 0.05 * a.w) * tepi; float w = 0.013;
        float lengkung = (0.022 + 0.02 * sin(a.z * 3.0)) * position.y * position.y + 0.006 * position.y * sin(waktu * 2.2 + p.x * 1.3 + p.y);
        vec2 d = vec2(cos(a.z), sin(a.z));
        vec3 q = vec3(p.x + d.x * position.x * w - d.y * lengkung, position.y * h - 0.004, p.y + d.y * position.x * w + d.x * lengkung);
        float nz = texture2D(tN, p * 0.13).r * 0.5 + a.w * 0.5;
        float gr = 1.0 - smoothstep(0.05, 0.085, garisLap(p));
        vec3 c = mix(warnaRumput(p, nz) * 3.6, vec3(0.8, 0.84, 0.8), gr);
        vC = c * (0.42 + 0.95 * position.y) + vec3(0.05, 0.075, 0.05) * position.y * position.y * a.w;
        gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
      }`,
    fragmentShader: `varying vec3 vC; uniform float terang; void main(){ gl_FragColor = vec4(vC * terang, 1.0); }`,
  });
  const helai = new THREE.Mesh(geo, bm);
  helai.frustumCulled = false;
  grup.add(helai);
  return { u, helai };
}

// ------------------------------------------------------------------ mangkuk oval: semua cincin memakai sudut yang sama
const SEG = 144;
/** tinggi bergelombang: +1 di sisi panjang (±x), -1 di belakang gawang (±z) */
export const ombak = (th) => Math.cos(2 * th);
/** titik di cincin berjarak off dari tepi lapangan; superelips yang makin bulat ke arah luar */
export function cincin(th, off) {
  const n = lerp(4.4, 2.35, clamp(off / 34)), a = 26 + off, b = 37 + off, c = Math.cos(th), s = Math.sin(th);
  const r = Math.pow(Math.pow(Math.abs(c) / a, n) + Math.pow(Math.abs(s) / b, n), -1 / n);
  return [c * r, s * r];
}
/** profil [[off, y, gelombang], ...] disapu mengelilingi lapangan; u = 0..1 keliling, v = 0..1 sepanjang profil */
function sapu(profil, { dari = 0, sampai = Math.PI * 2, seg = SEG } = {}) {
  const v = [], uv = [], f = [];
  let pj = 0;
  const P = [0];
  for (let k = 1; k < profil.length; k++) P.push((pj += Math.hypot(profil[k][0] - profil[k - 1][0], profil[k][1] - profil[k - 1][1])));
  for (let k = 0; k + 1 < profil.length; k++) {
    const b = v.length / 3;
    for (let i = 0; i <= seg; i++) {
      const th = dari + ((sampai - dari) * i) / seg;
      for (const j of [k, k + 1]) {
        const [off, y, g = 0] = profil[j], [x, z] = cincin(th, off);
        v.push(x, y + g * ombak(th), z);
        uv.push(i / seg, P[j] / pj);
      }
    }
    for (let i = 0; i < seg; i++) f.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(f);
  g.computeVertexNormals();
  return g;
}

// tiga tingkat: [baris, off awal, y awal, dalam, naik, gelombang di baris teratas]
const TINGKAT = [
  { n: 13, off: 0.8, y: 1.25, d: 0.95, h: 0.4, g: 0.25 },
  { n: 4, off: 12.4, y: 9.0, d: 0.9, h: 0.52, g: 0.35 },
  { n: 15, off: 14.6, y: 13.6, d: 0.88, h: 0.66, g: 2.2 },
];
const tinggiBaris = (T, i) => [T.y + i * T.h, T === TINGKAT[2] ? 0.35 + (T.g - 0.35) * (i / T.n) : T.g * (i / T.n)];
/** tempat duduk: tingkat 0..2, baris, sudut -> { pos, ry } menghadap lapangan */
export function kursi(tk, baris, th) {
  const T = TINGKAT[tk], [y, g] = tinggiBaris(T, baris), [x, z] = cincin(th, T.off + (baris + 0.5) * T.d);
  return { pos: [x, y + g * ombak(th), z], ry: Math.atan2(-x, -z * 0.75) };
}
/** blok tim tamu: potongan kecil tribun bawah */
export const TAMU = { a: 0.42, b: 0.66, baris: 9, kursi: { tk: 0, baris: 4, th: 0.54 } };

const kaca = (hangat, pola) => canvasTexture(1024, 128, (g, w, h) => {
  const r = rng(pola);
  g.fillStyle = "#0b1020";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 32; i++) {
    const x = (i * w) / 32, k = 0.55 + r() * 0.45, q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, `rgba(255,${214 * hangat},${150 * hangat},${k})`);
    q.addColorStop(1, `rgba(214,${128 * hangat},${58 * hangat},${k * 0.75})`);
    g.fillStyle = q;
    g.fillRect(x + 2, 5, w / 32 - 4, h - 10);
    g.fillStyle = "rgba(30,14,8,0.75)"; // siluet orang di dalam boks
    for (let j = 0; j < 2; j++) if (r() < 0.7) {
      const px = x + 7 + r() * 18, s = 8 + r() * 4;
      g.beginPath();
      g.arc(px, h * 0.52, s * 0.55, 0, 7);
      g.roundRect(px - s * 0.8, h * 0.6, s * 1.6, h, 5);
      g.fill();
    }
  }
}, { repeat: [12, 1] });

/** batang silinder dari A ke B sebagai matriks instans */
const batangM = (() => {
  const o = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return (A, B2, r) => {
    a.set(...A), b.set(...B2);
    o.position.copy(a).lerp(b, 0.5);
    o.scale.set(r, a.distanceTo(b), r);
    o.quaternion.setFromUnitVectors(up, b.sub(a).normalize());
    o.updateMatrix();
    return o.matrix.clone();
  };
})();
function instans(geo, mat, daftar, parent) {
  const m = new THREE.InstancedMesh(geo, mat, daftar.length);
  daftar.forEach((q, i) => m.setMatrixAt(i, q));
  m.castShadow = m.receiveShadow = false;
  m.computeBoundingSphere();
  parent.add(m);
  return m;
}

function buatTribun(grup) {
  const [A, M, U] = TINGKAT;
  const undak = (T, awal) => {
    const p = [...awal];
    for (let i = 0; i < T.n; i++) {
      const [y, g] = tinggiBaris(T, i), [y1, g1] = tinggiBaris(T, i + 1);
      p.push([T.off + i * T.d, y, g], [T.off + (i + 1) * T.d, y, g], [T.off + (i + 1) * T.d, y1, g1]);
    }
    return p;
  };
  const beton = new THREE.MeshStandardMaterial({ color: "#5d6272", roughness: 0.95, side: THREE.DoubleSide });
  const putih = std("#d9dce4", 0.55, { side: THREE.DoubleSide });
  for (const [T, a] of [[A, [[0.6, 0], [0.6, 1.95], [0.8, 1.95]]], [M, []], [U, []]]) mesh(sapu(undak(T, a)), beton, grup, { cast: false });
  // bibir tingkat atas dan tengah: pita putih melengkung
  mesh(sapu([[M.off + 0.1, 8.5], [M.off - 0.25, 8.75], [M.off - 0.25, 9.55], [M.off, 9.6]]), putih, grup, { cast: false });
  mesh(sapu([[U.off + 0.4, 12.9, 0.35], [U.off - 0.3, 13.2, 0.35], [U.off - 0.3, 14.15, 0.35], [U.off, 14.2, 0.35]]), putih, grup, { cast: false });
  // dua deret boks VIP berkaca, menyala hangat
  const vip = (p, benih) => mesh(sapu(p), new THREE.MeshBasicMaterial({ map: kaca(1, benih), color: new THREE.Color(1.25, 1.2, 1.15), side: THREE.DoubleSide }), grup, { cast: false, receive: false });
  vip([[A.off + A.n * A.d + 0.02, 6.5, 0.2], [A.off + A.n * A.d + 0.02, 8.7]], 4);
  vip([[M.off + M.n * M.d, 11.1, 0.35], [M.off + M.n * M.d, 13.1, 0.35]], 9);

  // papan LED keliling
  const led = canvasTexture(2048, 64, (g, w, h) => {
    ["OFFSIDE TIAP HARI", "MU vs 11 MERIAM", "OFFSIDE TIAP HARI", "MU vs 11 MERIAM"].forEach((t, i) => {
      const x = (i * w) / 4;
      g.fillStyle = i % 2 ? "#f3f0ea" : "#a80a18";
      g.fillRect(x, 0, w / 4, h);
      g.fillStyle = i % 2 ? "#a50d1b" : "#ffffff";
      g.font = "46px 'Lilita One'";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(t, x + w / 8, h / 2 + 3, w / 4 - 30);
    });
  }, { repeat: [7, 1] });
  mesh(sapu([[-1.1, 0.05], [-1.02, 0.98]]), new THREE.MeshBasicMaterial({ map: led, color: new THREE.Color(0.72, 0.72, 0.72), side: THREE.DoubleSide }), grup, { cast: false, receive: false });
  mesh(sapu([[-1.0, 0], [-0.94, 1.0], [-1.12, 1.0]]), std("#0c101c", 0.6, { side: THREE.DoubleSide }), grup, { cast: false });

  // kursi dan penonton, dibagi 12 sektor supaya yang di luar kamera tidak digambar
  const SEKTOR = 12, S = Array.from({ length: SEKTOR }, () => []), r = rng(31), GANG = 44;
  TINGKAT.forEach((T, tk) => {
    for (let b = 0; b < T.n; b++) {
      const [x0, z0] = cincin(0, T.off + b * T.d), k = 0.62 * (tk === 2 ? 1.12 : 1);
      let th = 0;
      while (th < Math.PI * 2 - 0.004) {
        const q = kursi(tk, b, th), [x1, z1] = cincin(th + 0.01, T.off + (b + 0.5) * T.d), v = Math.hypot(x1 - q.pos[0], z1 - q.pos[2]) / 0.01;
        const gang = Math.abs(((th / (Math.PI * 2)) * GANG) % 1 - 0.5) > 0.5 - (0.55 * GANG) / (v * Math.PI * 2);
        if (!gang) S[Math.floor((th / (Math.PI * 2)) * SEKTOR)].push({ ...q, th, b, tk, a: r(), c: r(), s: 0.9 + r() * 0.2, isi: r() < 0.91, tamu: tk === 0 && b < TAMU.baris && th > TAMU.a && th < TAMU.b });
        th += (k * (1 + 0.12 * r())) / v;
      }
    }
  });
  const u = { waktu: { value: 0 }, heboh: { value: 0.25 }, tamuHeboh: { value: 0.25 } };
  const orang = () => {
    const m = new THREE.MeshLambertMaterial({ color: "#ffffff" });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 fase; uniform float waktu, heboh, tamuHeboh;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          float hb = mix(heboh, tamuHeboh, fase.y);
          float ay = sin(waktu * (5.0 + 3.0 * fract(fase.x * 7.0)) + fase.x * 40.0);
          float ikut = smoothstep(1.0 - hb, 1.25 - hb, fract(fase.x * 13.0) + 0.12);
          transformed.y += max(0.0, ay) * 0.3 * ikut; transformed.x += 0.05 * sin(waktu * 1.4 + fase.x * 30.0) * position.y;`);
    };
    return m;
  };
  const C = (a) => a.map((c) => new THREE.Color(c));
  const RUMAH = C(["#c4101c", "#d0141f", "#c4101c", "#ece8e2", "#b00e19", "#f1eeea", "#c4101c", "#8f0f18"]), TAMUC = C(["#1a1c26", "#22242f", "#e2b32c", "#14151d", "#2b2e3c"]), KULIT = C(["#e2a887", "#c98a66", "#a26a47", "#74452c", "#d99b7a"]);
  const badan = new THREE.CapsuleGeometry(0.21, 0.42, 3, 9).translate(0, 0.42, 0), kepala = new THREE.SphereGeometry(0.17, 10, 7).translate(0, 0.98, 0);
  const bangku = new THREE.BoxGeometry(0.5, 0.42, 0.06).translate(0, 0.32, -0.27);
  const o = new THREE.Object3D(), w = new THREE.Color();
  const pm = orang(), km = std("#ffffff", 0.5);
  const semua = [];
  for (const D of S) {
    const I = D.filter((d) => d.isi), f = new Float32Array(I.flatMap((d) => [d.a, d.tamu ? 1 : 0]));
    const buat = (geo, mat, L, warna, sk) => {
      const im = new THREE.InstancedMesh(geo, mat, L.length);
      L.forEach((d, i) => {
        o.position.set(...d.pos);
        o.rotation.set(0, d.ry, 0);
        o.scale.setScalar(sk ? d.s : 1);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
        im.setColorAt(i, warna(d));
      });
      im.computeBoundingSphere();
      im.boundingSphere.radius += 1;
      grup.add(im);
      semua.push({ im, L, sk });
    };
    const bg = badan.clone(), kg = kepala.clone();
    for (const g of [bg, kg]) g.setAttribute("fase", new THREE.InstancedBufferAttribute(f, 2));
    buat(bg, pm, I, (d) => (d.tamu ? TAMUC : RUMAH)[Math.floor(d.c * 997) % (d.tamu ? 5 : 8)], true);
    buat(kg, pm, I, (d) => KULIT[Math.floor(d.c * 613) % 5], true);
    // kursi merah; aksen putih berupa pita miring dan baris tepi
    buat(bangku, km, D, (d) => w.set(d.b === 0 || (d.tk === 2 && d.b === TINGKAT[2].n - 1) || ((d.th * 7 + d.b * 0.11) % 1.1) < 0.12 ? "#f2f0ec" : "#b90d1a"), false);
  }
  /** kosongkan kursi di sekitar titik (x, z) untuk tokoh utama di tribun */
  const kosongkan = (x, z, rad) => {
    o.scale.setScalar(0);
    o.position.set(x, 0, z);
    o.updateMatrix();
    for (const { im, L, sk } of semua) if (sk) L.forEach((d, i) => d.tk === 0 && Math.hypot(d.pos[0] - x, d.pos[2] - z) < rad && (im.setMatrixAt(i, o.matrix), (im.instanceMatrix.needsUpdate = true)));
  };
  return { u, led, kosongkan, jumlah: S.flat().filter((d) => d.isi).length };
}

// ------------------------------------------------------------------ atap: cincin putih melengkung, rangka baja, panel tembus cahaya, lampu di bibir dalam
const ATAP = { dalam: [9.5, 23.2, 1.7], tengah: [21, 28.0, 2.5], luar: [31.5, 27.4, 2.6] };
const diAtap = (th, k, turun = 0) => { // k 0 = bibir dalam, 1 = tepi luar
  const q = k < 0.5 ? [ATAP.dalam, ATAP.tengah, k * 2] : [ATAP.tengah, ATAP.luar, k * 2 - 1];
  const off = lerp(q[0][0], q[1][0], q[2]), lengkung = 0.9 * Math.sin(Math.PI * q[2]) * (k < 0.5 ? 1 : 0.7), [x, z] = cincin(th, off);
  return [x, lerp(q[0][1], q[1][1], q[2]) + lengkung - turun + lerp(q[0][2], q[1][2], q[2]) * ombak(th), z];
};
function buatAtap(grup) {
  const prof = (a, b, turun, n = 10) => Array.from({ length: n + 1 }, (_, i) => {
    const k = lerp(a, b, i / n), y = diAtap(Math.PI / 4, k, turun)[1], y1 = diAtap(0, k, turun)[1], off = k < 0.5 ? lerp(ATAP.dalam[0], ATAP.tengah[0], k * 2) : lerp(ATAP.tengah[0], ATAP.luar[0], k * 2 - 1);
    return [off, y, y1 - y];
  });
  const kulit = new THREE.MeshPhysicalMaterial({ color: "#a9b2c8", roughness: 0.45, clearcoat: 0.4, side: THREE.DoubleSide, emissive: "#8f9dc0", emissiveIntensity: 0.12 });
  mesh(sapu(prof(0.24, 1, 0)), kulit, grup, { cast: false });
  // panel tembus cahaya di bibir dalam
  const rusuk = canvasTexture(256, 64, (g, w, h) => {
    g.fillStyle = "#cfe0ff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 7, h);
    for (let i = 0; i < 3; i++) g.fillRect(0, i * 28, w, 4);
  }, { repeat: [36, 1] });
  mesh(sapu(prof(0, 0.24, 0)), new THREE.MeshBasicMaterial({ map: rusuk, color: new THREE.Color(0.8, 0.86, 1), transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }), grup, { cast: false, receive: false });
  // rangka baja putih di bawah atap
  const L = [], N = 48;
  const T = (i, k, t) => diAtap((i / N) * Math.PI * 2, k, t);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < 6; j++) {
      const a = j / 6, b = (j + 1) / 6, m = (a + b) / 2, d = (k) => 0.5 + 1.5 * Math.sin(Math.PI * clamp(k * 0.9 + 0.08));
      L.push(batangM(T(i, a, 0.15), T(i, b, 0.15), 0.13), batangM(T(i, a, d(a)), T(i, b, d(b)), 0.16), batangM(T(i, a, d(a)), T(i, m, 0.15), 0.08), batangM(T(i, m, 0.15), T(i, b, d(b)), 0.08));
    }
    for (const [k, t, r] of [[0, 0.3, 0.26], [0, 0.95, 0.2], [0.24, 0.2, 0.14], [0.5, 2, 0.2], [0.8, 1.6, 0.14]]) L.push(batangM(T(i, k, t), T(i + 1, k, t), r));
  }
  const baja = instans(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshStandardMaterial({ color: "#f3f5f9", roughness: 0.35, metalness: 0.2, emissive: "#7f8fb5", emissiveIntensity: 0.18 }), L, grup);
  baja.frustumCulled = false;

  // lampu sorot menempel di bibir dalam atap
  const halo = canvasTexture(128, 128, (g, w) => {
    const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    q.addColorStop(0, "rgba(230,238,255,0.9)");
    q.addColorStop(0.18, "rgba(180,206,255,0.3)");
    q.addColorStop(1, "rgba(120,160,255,0)");
    g.fillStyle = q;
    g.fillRect(0, 0, w, w);
  });
  const sinarTex = canvasTexture(64, 256, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) im.data.set([255, 255, 255, 255 * Math.pow(1 - y / h, 1.7) * Math.pow(Math.sin((Math.PI * (x + 0.5)) / w), 2)], (y * w + x) * 4);
    g.putImageData(im, 0, 0);
  });
  const o = new THREE.Object3D(), lampu = [], rumah = [], sinar = [];
  const K = 26;
  for (let i = 0; i < K; i++)
    for (let j = 0; j < 5; j++) {
      const th = ((i + 0.5 + (j - 2) * 0.13) / K) * Math.PI * 2;
      o.position.set(...diAtap(th, 0, 1.45));
      o.scale.setScalar(1);
      o.lookAt(o.position.x * 0.25, 0, o.position.z * 0.4);
      o.updateMatrix();
      rumah.push(o.matrix.clone());
      lampu.push(o.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.23)));
      if (j === 2) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.42, fog: false }));
        s.position.copy(o.position);
        s.scale.setScalar(6.5);
        grup.add(s);
        if (i % 2 === 0) sinar.push(o.matrix.clone());
      }
    }
  instans(new THREE.CircleGeometry(0.34, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5.3, 5.8) }), lampu, grup).frustumCulled = false;
  instans(new THREE.BoxGeometry(0.8, 0.8, 0.42), std("#cfd5e2", 0.4), rumah, grup).frustumCulled = false;
  const bg = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), p = bg.attributes.position;
  for (let i = 0; i < 4; i++) p.setX(i, p.getX(i) * (p.getY(i) < -0.5 ? 13 : 2));
  bg.scale(1, 34, 1).rotateX(-Math.PI / 2);
  const sm = new THREE.MeshBasicMaterial({ map: sinarTex, color: "#b8cdff", transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const rz of [0, Math.PI / 2]) {
    const b = instans(bg.clone().rotateZ(rz), sm, sinar, grup);
    b.frustumCulled = false;
    b.renderOrder = 5;
  }
  return halo;
}

// ------------------------------------------------------------------ dua layar skor di bawah atap, di belakang kedua gawang
function buatPapanSkor(grup) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const x = c.getContext("2d"), tex = new THREE.CanvasTexture(c), L = 16, T = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const layar = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.15, 1.15, 1.15), fog: false });
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(0, 14.9, s * 45.6);
    g.rotation.set(0.14, s > 0 ? Math.PI : 0, 0, "YXZ");
    grup.add(g);
    mesh(new THREE.BoxGeometry(L + 0.8, T + 0.8, 0.8), std("#e4e7ee", 0.4), g, { pos: [0, 0, -0.45], cast: false });
    mesh(new THREE.PlaneGeometry(L + 0.3, T + 0.3), std("#0a0d16", 0.5), g, { pos: [0, 0, -0.03], cast: false });
    for (const q of [-5.5, 5.5]) mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.4, 10), std("#eef1f6", 0.4), g, { pos: [q, T / 2 + 1.3, -0.6], cast: false });
    mesh(new THREE.PlaneGeometry(L, T), layar, g, { cast: false, receive: false });
  }
  let kunci = "";
  /** skor: { menit: "7'", a: gol meriam, b: gol MU, nyala: 0..1 kedip gol } */
  const set = ({ menit = "0'", a = 0, b = 0, nyala = 0 } = {}) => {
    const n = Math.round(nyala * 4), k = [menit, a, b, n].join();
    if (k === kunci) return;
    kunci = k;
    x.fillStyle = "#070a12";
    x.fillRect(0, 0, 1024, 512);
    x.fillStyle = `rgba(225,29,46,${0.12 + n * 0.16})`;
    x.fillRect(0, 130, 1024, 382);
    x.textAlign = "center";
    x.textBaseline = "middle";
    const tulis = (s, px, py, u, w, sh = w) => ((x.font = `${u}px 'Lilita One'`), (x.shadowColor = sh), (x.shadowBlur = 20), (x.fillStyle = w), x.fillText(s, px, py), (x.shadowBlur = 0));
    tulis(menit, 512, 70, 112, "#ffd91a");
    tulis("MERIAM", 235, 190, 84, "#ff5a5f");
    tulis("MU", 790, 190, 84, "#ffffff", "#ff3040");
    tulis(String(a), 235, 365, 240, "#ffffff", "#ff3040");
    tulis("-", 512, 350, 170, "#ffd91a");
    tulis(String(b), 790, 365, 240, "#ffffff", "#ff3040");
    x.fillStyle = "rgba(0,0,0,0.18)"; // kisi titik LED
    for (let i = 0; i < 1024; i += 6) x.fillRect(i, 0, 1.6, 512);
    for (let i = 0; i < 512; i += 6) x.fillRect(0, i, 1024, 1.6);
    tex.needsUpdate = true;
  };
  set();
  return { set };
}

// ------------------------------------------------------------------ bagian luar: fasad kaca dan beton melengkung, plaza, pintu masuk (di sisi +z)
export const PINTU = { z: 70.2 };
function buatLuar(grup, halo) {
  const beton = canvasTexture(512, 512, (g, w) => {
    const r = rng(61);
    g.fillStyle = "#b9bcc4";
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 2600; i++) (g.fillStyle = `rgba(${r() < 0.5 ? "40,44,58" : "255,255,255"},${r() * 0.09})`), g.fillRect(r() * w, r() * w, 1 + r() * 9, 1 + r() * 5);
    g.strokeStyle = "rgba(30,34,48,0.5)";
    g.lineWidth = 3;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.strokeRect(i * 128, j * 128, 128, 128);
  }, { repeat: [90, 90] });
  mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshPhysicalMaterial({ map: beton, color: "#343b55", roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }), grup, { rot: [-Math.PI / 2, 0, 0], pos: [0, -0.03, 0], cast: false });

  const bt = beton.clone();
  bt.repeat.set(60, 1);
  const bm = new THREE.MeshStandardMaterial({ color: "#c9ccd4", map: bt, roughness: 0.8, side: THREE.DoubleSide });
  mesh(sapu([[33.4, 0], [33.0, 4.4]]), bm, grup, { cast: false }); // alas beton
  mesh(sapu([[35.4, 4.4], [35.4, 5.3], [33, 5.3], [33, 4.4], [35.4, 4.4]]), std("#e9ebf0", 0.5, { side: THREE.DoubleSide }), grup, { cast: false }); // teras keliling
  // kaca tinggi melengkung, menyala dari dalam
  const ft = canvasTexture(1024, 512, (g, w, h) => {
    const r = rng(23), q = g.createLinearGradient(0, h, 0, 0);
    q.addColorStop(0, "#ffce8a");
    q.addColorStop(0.5, "#c9803f");
    q.addColorStop(1, "#33435f");
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) {
      const k = r();
      g.fillStyle = k < 0.4 ? `rgba(18,30,58,${0.35 + r() * 0.4})` : `rgba(255,232,190,${r() * 0.35})`;
      g.fillRect(i * 64 + 3, j * 85.3 + 3, 58, 79);
    }
    g.fillStyle = "rgba(16,20,34,0.55)";
    for (let j = 1; j < 3; j++) g.fillRect(0, j * 170 - 9, w, 18); // lantai
    g.fillStyle = "#e8ebf2";
    for (let i = 0; i < 16; i++) g.fillRect(i * 64 - 2, 0, 4, h);
    for (let j = 0; j < 7; j++) g.fillRect(0, j * 85.3 - 1.5, w, 3);
  }, { repeat: [22, 1] });
  mesh(sapu([[33.1, 5.3], [33.9, 12, 0.4], [33.4, 20.5, 1.6]]), new THREE.MeshPhysicalMaterial({ map: ft, emissiveMap: ft, emissive: "#ffffff", emissiveIntensity: 0.62, roughness: 0.12, metalness: 0.1, clearcoat: 1, side: THREE.DoubleSide }), grup, { cast: false });
  // pita atas putih melengkung menyambung ke atap
  mesh(sapu([[33.3, 20.3, 1.6], [34.6, 21.2, 1.8], [34.9, 23.5, 2.1], [34.0, 26, 2.4], [31.4, 27.4, 2.6]]), new THREE.MeshPhysicalMaterial({ color: "#b3bbce", roughness: 0.38, clearcoat: 0.5, side: THREE.DoubleSide, emissive: "#93a2c8", emissiveIntensity: 0.14 }), grup, { cast: false });
  mesh(sapu([[33.6, 20.2, 1.6], [33.75, 20.45, 1.62]]), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.22, 0.24), side: THREE.DoubleSide }), grup, { cast: false, receive: false });
  // sirip beton melengkung di antara kaca
  const sirip = [];
  for (let i = 0; i < 44; i++) {
    const th = ((i + 0.5) / 44) * Math.PI * 2;
    if (Math.abs(th - Math.PI / 2) < 0.11) continue;
    const T = (off, y, g) => { const [x, z] = cincin(th, off); return [x, y + g * ombak(th), z]; };
    const P = [T(35.2, 0, 0), T(35.6, 7, 0), T(35.9, 14, 0.7), T(34.9, 21.5, 1.8)];
    for (let j = 0; j < 3; j++) sirip.push(batangM(P[j], P[j + 1], 0.42 - j * 0.05));
  }
  instans(new THREE.CylinderGeometry(1, 1, 1, 10), std("#dfe2e9", 0.7), sirip, grup).frustumCulled = false;

  // pintu masuk: kanopi, pintu kaca menyala, spanduk
  const g = new THREE.Group();
  g.position.set(0, 0, PINTU.z);
  grup.add(g);
  const putih = std("#eef0f5", 0.45);
  mesh(new THREE.BoxGeometry(17, 0.7, 6.5), putih, g, { pos: [0, 5.6, 1.6] });
  for (const s of [-7.6, 7.6]) mesh(new THREE.CylinderGeometry(0.32, 0.4, 5.4, 20), putih, g, { pos: [s, 2.7, 4.1] });
  const pt = canvasTexture(1024, 384, (c, w, h) => {
    c.fillStyle = "#ffd9a0";
    c.fillRect(0, 0, w, h);
    const q = c.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, "rgba(255,244,220,1)");
    q.addColorStop(1, "rgba(222,140,66,1)");
    c.fillStyle = q;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#2a2f3f";
    for (let i = 0; i <= 8; i++) c.fillRect(i * 128 - 6, 0, 12, h);
    c.fillRect(0, 88, w, 10);
    c.fillStyle = "#b9121e";
    for (let i = 0; i < 8; i++) c.fillRect(i * 128 + (i % 2 ? 18 : 96), 210, 12, 74);
  });
  mesh(new THREE.PlaneGeometry(14.4, 5.2), new THREE.MeshBasicMaterial({ map: pt, color: new THREE.Color(1.15, 1.1, 1) }), g, { pos: [0, 2.62, 1.2], cast: false, receive: false });
  mesh(new THREE.BoxGeometry(15.2, 5.4, 1), std("#8d92a0", 0.8), g, { pos: [0, 2.7, 0.65], cast: false });
  const sp = canvasTexture(1024, 160, (c, w, h) => {
    c.fillStyle = "#b20d1b";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff";
    c.font = "118px 'Lilita One'";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("MU vs 11 MERIAM", w / 2, h / 2 + 7);
  });
  mesh(new THREE.BoxGeometry(12.6, 2.1, 0.3), putih, g, { pos: [0, 7.1, 4.5] });
  mesh(new THREE.PlaneGeometry(12.2, 1.9), new THREE.MeshBasicMaterial({ map: sp, color: new THREE.Color(1.2, 1.2, 1.2) }), g, { pos: [0, 7.1, 4.67], cast: false, receive: false });
  mesh(new THREE.PlaneGeometry(6.4, 40), std("#8e0c17", 0.9), g, { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.0, 21], cast: false });
  const L = new THREE.PointLight("#ffc88a", 55, 30, 1.7);
  L.position.set(0, 4.4, 7);
  g.add(L);
  // alas pajangan untuk dua meriam
  const alas = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 5.1, 0, 14);
    g.add(a);
    mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.5, 48), std("#d8dbe3", 0.5), a, { pos: [0, 0.25, 0] });
    mesh(new THREE.CylinderGeometry(2.4, 2.5, 0.4, 48), putih, a, { pos: [0, 0.7, 0] });
    mesh(new THREE.TorusGeometry(2.62, 0.05, 8, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.9) }), a, { pos: [0, 0.52, 0], cast: false });
    const d = new THREE.Group();
    d.position.y = 0.9;
    a.add(d);
    return d;
  });
  // tiang lampu plaza
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = s * (12 + i * 1.5), z = 12 + i * 11;
    mesh(new THREE.CylinderGeometry(0.09, 0.14, 6, 12), std("#3a4156", 0.5), g, { pos: [x, 3, z] });
    mesh(new THREE.SphereGeometry(0.34, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.5, 1.8) }), g, { pos: [x, 6.1, z], cast: false });
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: "#ffd2a0", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }));
    h.position.set(x, 6.1, z);
    h.scale.setScalar(4);
    g.add(h);
  }
  // lampu kota di kejauhan
  const r = rng(303), kota = [], o = new THREE.Object3D();
  for (let i = 0; i < 1500; i++) {
    const a = r() * 6.283, d = 95 + 115 * Math.sqrt(r());
    o.position.set(Math.round((Math.cos(a) * d) / 9) * 9 + r() * 1.5, 0.6 + r() * r() * 9, Math.sin(a) * d * 1.02);
    if (o.position.z > 60 && Math.abs(o.position.x) < 60) continue;
    o.scale.setScalar(0.22 + r() * 0.3);
    o.updateMatrix();
    kota.push(o.matrix.clone());
  }
  instans(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.7, 0.8) }), kota, grup).frustumCulled = false;
  return { alas };
}

// ------------------------------------------------------------------ gawang
function buatGawang(grup, z, arah) {
  const g = new THREE.Group();
  g.position.set(0, 0, z);
  g.rotation.y = arah < 0 ? Math.PI : 0; // jaring di sisi -z setempat, mulut gawang menghadap +z setempat
  grup.add(g);
  const { l, t, d } = GAWANG, r = 0.075;
  const putih = new THREE.MeshPhysicalMaterial({ color: "#f4f5f7", roughness: 0.28, clearcoat: 0.8 });
  const tiang = (a, b, q = r) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = mesh(new THREE.CylinderGeometry(q, q, A.distanceTo(B), 16), putih, g);
    m.position.copy(A).lerp(B, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
    mesh(new THREE.SphereGeometry(q, 16, 12), putih, g, { pos: a });
  };
  const h = l / 2;
  tiang([-h, 0, 0], [-h, t, 0]), tiang([h, 0, 0], [h, t, 0]), tiang([-h, t, 0], [h, t, 0]), tiang([h, t, 0], [h, t, 0.001]);
  for (const s of [-h, h]) tiang([s, t, 0], [s, t * 0.94, -d * 0.55], 0.035), tiang([s, t * 0.94, -d * 0.55], [s, 0, -d], 0.035);
  tiang([-h, 0, -d], [h, 0, -d], 0.035);
  const kisi = canvasTexture(128, 128, (c, w) => {
    c.clearRect(0, 0, w, w);
    c.strokeStyle = "#fff";
    c.lineWidth = 13;
    c.strokeRect(0, 0, w, w);
  }, { repeat: [1, 1] });
  kisi.anisotropy = 8;
  const jm = new THREE.MeshStandardMaterial({ color: "#eef2fa", map: kisi, transparent: true, side: THREE.DoubleSide, roughness: 0.8, depthWrite: false, emissive: "#8fa0c8", emissiveIntensity: 0.12 });
  const panel = (f, nu, nv, lu, lv) => {
    const geo = new THREE.PlaneGeometry(1, 1, nu, nv), p = geo.attributes.position, uv = geo.attributes.uv, dasar = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, q = f(u, v);
      dasar.push(q);
      p.setXYZ(i, ...q);
      uv.setXY(i, (u * lu) / 0.17, (v * lv) / 0.17);
    }
    geo.computeVertexNormals();
    const m = mesh(geo, jm, g, { cast: false, receive: false });
    m.frustumCulled = false;
    return { geo, dasar };
  };
  const pr = (v) => (v < 0.7 ? [(v / 0.7) * t * 0.94, -d + (v / 0.7) * d * 0.45] : [t * (0.94 + (0.06 * (v - 0.7)) / 0.3), -d * 0.55 * (1 - (v - 0.7) / 0.3)]);
  const blk = panel((u, v) => { const [y, zz] = pr(v); return [(u - 0.5) * l, y, zz]; }, 40, 26, l, 3.4);
  for (const s of [-1, 1]) panel((u, v) => { const [y, zz] = pr(v * 0.7); return [s * h, y, zz * u]; }, 6, 8, d, t);
  /** jaring menggembung: titik (ruang gawang), u = detik sejak bola masuk (<0 = diam) */
  const jaring = (u, [bx, by] = [0, 1], kuat = 1.1) => {
    const p = blk.geo.attributes.position;
    const e = u < 0 ? 0 : kuat * Math.min(1, u / 0.09) * (0.28 + 0.72 * Math.exp(-u * 3.2) * (0.6 + 0.4 * Math.cos(u * 13)));
    blk.dasar.forEach(([x, y, zz], i) => {
      const dd = (x - bx) ** 2 + (y - by) ** 2, tepi = Math.min(1, (h - Math.abs(x)) * 1.6) * Math.min(1, y * 2.5);
      p.setXYZ(i, x + (bx - x) * 0.22 * e * Math.exp(-dd * 0.8), y, zz - e * tepi * Math.exp(-dd * 0.55));
    });
    p.needsUpdate = true;
  };
  return { grup: g, jaring };
}

/** bola sepak: 12 bercak gelap di titik ikosahedron */
export function buatBola(parent, r = 0.17) {
  const P = (1 + Math.sqrt(5)) / 2, V = [];
  for (const s of [-1, 1]) for (const q of [-P, P]) V.push([0, s, q], [s, q, 0], [q, 0, s]);
  V.forEach((v) => { const l = Math.hypot(...v); v.forEach((_, i) => (v[i] /= l)); });
  const tex = canvasTexture(512, 256, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ph = (x / w) * 2 * Math.PI, th = (y / h) * Math.PI, d = [-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)];
      const s = V.map((v) => v[0] * d[0] + v[1] * d[1] + v[2] * d[2]).sort((a, b) => b - a);
      const gelap = s[0] > 0.935, jahit = !gelap && s[0] - s[1] < 0.022;
      const c = gelap ? 22 : jahit ? 120 : 244;
      im.data.set([c, c, gelap ? 30 : c, 255], (y * w + x) * 4);
    }
    g.putImageData(im, 0, 0);
  });
  return mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 }), parent);
}

export function createStadion(stage) {
  const { scene } = stage;
  scene.fog = new THREE.FogExp2("#1a2a55", 0.0062);
  const grup = new THREE.Group(), dalam = new THREE.Group(), luar = new THREE.Group();
  grup.add(dalam, luar);
  scene.add(grup);

  const langit = canvasTexture(1024, 512, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h * 0.55);
    q.addColorStop(0, "#050a1e");
    q.addColorStop(0.6, "#10204c");
    q.addColorStop(1, "#33477c");
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    const r = rng(12);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`;
      g.beginPath();
      g.arc(r() * w, r() * h * 0.44, 0.4 + r() * 0.8, 0, 7);
      g.fill();
    }
  });
  mesh(new THREE.SphereGeometry(360, 32, 20), new THREE.MeshBasicMaterial({ map: langit, side: THREE.BackSide, fog: false, depthWrite: false }), grup, { cast: false, receive: false });

  const rumput = buatRumput(dalam), tribun = buatTribun(dalam), halo = buatAtap(grup), skor = buatPapanSkor(dalam), bagianLuar = buatLuar(luar, halo);
  const gawang = { jauh: buatGawang(dalam, -LAP.z, 1), dekat: buatGawang(dalam, LAP.z, -1) };

  const kabut = [], r = rng(88);
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: "#b9cdf5", transparent: true, opacity: 0.045, depthWrite: false, fog: false }));
    s.scale.set(26 + r() * 16, 7 + r() * 4, 1);
    s.userData.p = [(r() - 0.5) * 50, 1.6 + r() * 2.2, (r() - 0.5) * 66, r() * 6];
    dalam.add(s);
    kabut.push(s);
  }

  // cahaya: sorot utama berbayang yang mengikuti fokus, sorot tepi dari belakang, isian langit
  const kunci = new THREE.DirectionalLight("#fff6ea", 3.1);
  kunci.castShadow = true;
  kunci.shadow.mapSize.set(2048, 2048);
  kunci.shadow.bias = -0.0004;
  kunci.shadow.normalBias = 0.02;
  kunci.shadow.radius = 3;
  const tepi = new THREE.DirectionalLight("#a9c4ff", 2.6), isi = new THREE.HemisphereLight("#a3bcff", "#3a5a38", 0.95);
  scene.add(kunci, kunci.target, tepi, tepi.target, isi);

  /** fokus aksi: pusat bayangan dan helai rumput; arah = sudut kamera utama supaya cahaya selalu dari depan-samping */
  const fokus = ([x, , z], { rad = 7, arah = 0, utama = 0.75 } = {}) => {
    const c = kunci.shadow.camera, s = Math.sin(arah + utama), k = Math.cos(arah + utama);
    kunci.target.position.set(x, 0, z);
    kunci.position.set(x + s * 20, 24, z + k * 20);
    tepi.target.position.set(x, 1, z);
    tepi.position.set(x - Math.sin(arah + 0.5) * 24, 15, z - Math.cos(arah + 0.5) * 24);
    if (c.right !== rad) {
      Object.assign(c, { left: -rad, right: rad, top: rad, bottom: -rad, near: 4, far: 70 });
      c.updateProjectionMatrix();
    }
    rumput.u.pusat.value.set(x, z);
  };
  fokus([0, 0, 0]);

  /** t: detik; heboh 0..1 = berapa banyak penonton yang melompat; tempat: "dalam" | "luar" | "semua" (yang tak terlihat tidak digambar) */
  const set = (t, { heboh = 0.25, tamu = heboh, rumput: helai = true, tempat = "dalam", kabut: kb = 0.0062 } = {}) => {
    dalam.visible = tempat !== "luar";
    luar.visible = tempat !== "dalam";
    scene.fog.density = kb;
    rumput.u.waktu.value = tribun.u.waktu.value = t;
    tribun.u.heboh.value = clamp(heboh);
    tribun.u.tamuHeboh.value = clamp(tamu);
    rumput.helai.visible = helai;
    tribun.led.offset.x = (t * 0.012) % 1;
    for (const s of kabut) {
      const [x, y, z, f] = s.userData.p;
      s.position.set(x + Math.sin(t * 0.13 + f) * 5, y + 0.4 * Math.sin(t * 0.3 + f), z);
    }
  };
  return { grup, set, fokus, skor, gawang, penonton: tribun.jumlah, alas: bagianLuar.alas, kosongkan: tribun.kosongkan, cahaya: { kunci, tepi, isi } };
}
