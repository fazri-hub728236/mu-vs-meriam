// Mas Fans: mesh halus dari assets/karakter (dibuat tools/karakter/panggang.py), rig + IK, wajah, material.
// Ruang model: X kanan, Y ke belakang, Z atas, menghadap -Y; grup luar memutarnya ke ruang three (menghadap +Z).
import * as THREE from "three";
import { canvasTexture, clamp, rng } from "./util.js";

const DEG = Math.PI / 180;
const V = (a) => new THREE.Vector3(...a);
export const WAJAH = ["bangga", "pasrah", "kaget", "sedih", "nangis", "lega", "gembira", "tegang", "kedip"];

let data = null;
const simpan = new Map(); // geometri dipakai bersama antar tokoh
export async function loadMasFans() {
  const [info, bin] = await Promise.all([
    fetch("assets/karakter/mas_fans.json").then((r) => r.json()),
    fetch("assets/karakter/mas_fans.bin").then((r) => r.arrayBuffer()),
  ]);
  data = { info, bin };
}

// ---------------------------------------------------------------------------------------------- material
/** Kain rajut: tinggi benang dari tekstur kecil, diproyeksikan tiga arah pada posisi istirahat. */
function knit(material, { map, scale, depth, tint = 0.25 }) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tKnit: { value: map }, kScale: { value: scale }, kDepth: { value: depth }, kTint: { value: tint } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest; varying vec3 vRestN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position; vRestN = normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vRest; varying vec3 vRestN; uniform sampler2D tKnit; uniform float kScale, kDepth, kTint;
        float knitH(vec3 p){ vec3 w = pow(abs(vRestN), vec3(4.0)); w /= w.x + w.y + w.z;
          return texture2D(tKnit, p.yz * kScale).r * w.x + texture2D(tKnit, p.xz * kScale).r * w.y + texture2D(tKnit, p.xy * kScale).r * w.z; }`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat kh = knitH(vRest);\nfloat kFade = 1.0 - smoothstep(0.12, 0.42, length(fwidth(vRest)) * kScale * 8.0);\ndiffuseColor.rgb *= 1.0 - kTint * kFade * (1.0 - 1.6 * kh) - kTint * 0.1 * (1.0 - kFade);")
      .replace("#include <normal_fragment_maps>", `
        { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
          float hx = knitH(vRest + dFdx(vRest)) - kh, hy = knitH(vRest + dFdy(vRest)) - kh;
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * kDepth * kFade); }`);
  };
  return material;
}

const knitTexture = () =>
  canvasTexture(128, 128, (g, w) => {
    g.fillStyle = "#555";
    g.fillRect(0, 0, w, w);
    const n = 8, s = w / n; // tusuk rajut berbentuk V
    for (let y = -1; y <= n; y++)
      for (let x = 0; x < n; x++)
        for (const m of [-1, 1]) {
          g.save();
          g.translate((x + 0.5) * s + m * s * 0.23, (y + 0.5) * s);
          g.rotate(m * -0.5);
          const gr = g.createRadialGradient(0, 0, 0, 0, 0, s * 0.62);
          gr.addColorStop(0, "#fff");
          gr.addColorStop(0.6, "#bbb");
          gr.addColorStop(1, "rgba(60,60,60,0)");
          g.fillStyle = gr;
          g.beginPath();
          g.ellipse(0, 0, s * 0.24, s * 0.6, 0, 0, 7);
          g.fill();
          g.restore();
        }
  }, { srgb: false, repeat: [1, 1] });

function hairTextures() {
  const draw = (color) => (g, w, h) => {
    const r = rng(9);
    g.fillStyle = color ? "#1a0f0b" : "#808080";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = r() * w, a = 0.05 + r() * 0.2, lw = 1 + r() * 3.5, v = r();
      g.strokeStyle = color ? (v < 0.55 ? `rgba(6,3,2,${a * 2})` : `rgba(${95 + r() * 40},${58 + r() * 20},${36},${a})`) : `rgba(${v < 0.5 ? "0,0,0" : "255,255,255"},${a})`;
      g.lineWidth = lw;
      for (const o of [-w, 0, w]) {
        g.beginPath();
        g.moveTo(x + o, 0);
        g.bezierCurveTo(x + o + 8 * (r() - 0.5), h * 0.3, x + o, h * 0.7, x + o, h);
        g.stroke();
      }
    }
  };
  return [canvasTexture(256, 64, draw(true), { repeat: [1, 1] }), canvasTexture(256, 64, draw(false), { srgb: false, repeat: [1, 1] })];
}

/** Bola mata: sklera, iris bergaris, pupil, dipetakan rata dari depan. */
const eyeTexture = () =>
  canvasTexture(512, 512, (g, w) => {
    const r = rng(21), c = w / 2;
    const sc = g.createRadialGradient(c, c, w * 0.26, c, c, w * 0.5);
    sc.addColorStop(0, "#fbf8f3");
    sc.addColorStop(0.65, "#efe3db");
    sc.addColorStop(1, "#c99a8c");
    g.fillStyle = sc;
    g.fillRect(0, 0, w, w);
    const R = w * 0.29;
    const ir = g.createRadialGradient(c, c, R * 0.3, c, c, R);
    ir.addColorStop(0, "#4a230d");
    ir.addColorStop(0.45, "#8b4c1c");
    ir.addColorStop(0.8, "#5a2c11");
    ir.addColorStop(1, "#160903");
    g.fillStyle = ir;
    g.beginPath();
    g.arc(c, c, R, 0, 7);
    g.fill();
    for (let i = 0; i < 260; i++) {
      const a = r() * Math.PI * 2, a0 = R * (0.42 + r() * 0.12), a1 = R * (0.66 + r() * 0.24);
      g.strokeStyle = r() < 0.6 ? `rgba(232,158,78,${0.08 + r() * 0.26})` : `rgba(30,10,2,${0.1 + r() * 0.25})`;
      g.lineWidth = 0.8 + r() * 2.2;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * a0, c + Math.sin(a) * a0);
      g.lineTo(c + Math.cos(a + 0.04) * a1, c + Math.sin(a + 0.04) * a1);
      g.stroke();
    }
    const low = g.createRadialGradient(c, c + R * 0.55, 0, c, c + R * 0.55, R * 0.6); // cahaya mengumpul di bawah
    low.addColorStop(0, "rgba(255,176,90,0.55)");
    low.addColorStop(1, "rgba(255,176,90,0)");
    g.fillStyle = low;
    g.beginPath();
    g.arc(c, c, R * 0.94, 0, 7);
    g.fill();
    g.fillStyle = "#050202";
    g.beginPath();
    g.arc(c, c, R * 0.47, 0, 7);
    g.fill();
  });

function materials({ shirt = "#b5121d", pants = "#606a80", kerah = "#8d0c16", kilap = "#d4222a", rambut = "#ffffff" } = {}) {
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const k = knitTexture();
  const [hc, hb] = hairTextures();
  const skin = { vertexColors: true, emissive: "#8a2c12", emissiveIntensity: 0.045, roughness: 0.46, sheen: 0.55, sheenRoughness: 0.42, sheenColor: new THREE.Color("#ff9a78"), clearcoat: 0.12, clearcoatRoughness: 0.38 };
  return {
    kulit: phys(skin),
    jersey: knit(phys({ color: shirt, roughness: 0.82, specularIntensity: 0.35, sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color(kilap), side: THREE.DoubleSide }), { map: k, scale: 40, depth: 0.0007 }),
    rib: knit(phys({ color: kerah, roughness: 0.85, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ff5a52") }), { map: k, scale: 34, depth: 0.0010 }),
    celana: knit(phys({ color: pants, roughness: 0.92, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color("#aab4cc"), side: THREE.DoubleSide }), { map: k, scale: 30, depth: 0.0007, tint: 0.35 }),
    sandal: phys({ color: "#1d5fa6", roughness: 0.6 }),
    tali: phys({ color: "#dfe3e8", roughness: 0.45 }),
    rambut: phys({ color: rambut, map: hc, bumpMap: hb, bumpScale: 1.6, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4 }),
    gigi: phys({ color: "#f4ece0", roughness: 0.25, clearcoat: 0.6 }),
    lidah: phys({ color: "#b3434a", roughness: 0.4, clearcoat: 0.5 }),
    air: phys({ color: "#bfe4ff", roughness: 0.05, transparent: true, opacity: 0.62, clearcoat: 1, emissive: "#5f9ad0", emissiveIntensity: 0.25 }),
    mata: phys({ map: eyeTexture(), roughness: 0.4, specularIntensity: 0.35, clearcoat: 1, clearcoatRoughness: 0.03, sheen: 0 }),
    kilau: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.35, 2.2) }),
    bulu: phys({ color: "#150a06", roughness: 0.5 }),
  };
}

// ---------------------------------------------------------------------------------------------- pose
// tangan: [pergelangan xyz, arah jari xyz, arah punggung tangan xyz, kepalan, jempol tegak]
export const TURUN_L = [0.2, -0.03, 0.452, 0.1, -0.18, -1, 1, -0.15, 0.1, 0.3, 0];
export const cermin = (h) => h.map((v, i) => (i === 0 || i === 3 || i === 6 ? -v : v));
export const TURUN_R = cermin(TURUN_L);
/** Pose istirahat; pegang = 1: tangan ikut gerak dada (memeluk benda di `hold`); kaki = [geser x, y, z, jungkit]. Sudut derajat: [membungkuk, miring, menoleh]. */
export const NOL = {
  pos: [0, 0, 0], ry: 0, cog: [0, 0, 0], cogr: [0, 0, 0], skala: 1, pegang: 0, pinggul: [0, 0, 0], perut: [0, 0, 0], dada: [0, 0, 0], leher: [0, 0, 0], kepala: [0, 0, 0], bahu: 0,
  tL: TURUN_L, tR: TURUN_R, kL: [0, 0, 0, 0], kR: [0, 0, 0, 0], sikuL: [0, 0, 0], sikuR: [0, 0, 0], lututL: [0, 0, 0], lututR: [0, 0, 0], mata: [0, 0], marah: 0,
  ...Object.fromEntries(WAJAH.map((k) => [k, 0])),
};
const SLOT = [];
for (const [k, v] of Object.entries(NOL)) Array.isArray(v) ? v.forEach((_, i) => SLOT.push([k, i])) : SLOT.push([k, -1]);
export const pose = (...p) => Object.assign({}, NOL, ...p);
/** pose() yang wajahnya hanya berisi ekspresi yang disebut */
export const muka = (o) => ({ ...Object.fromEntries(WAJAH.map((k) => [k, 0])), ...o });
const read = (p, [k, i]) => (i < 0 ? p[k] : p[k][i]);
function build(f) {
  const o = {};
  for (const s of SLOT) s[1] < 0 ? (o[s[0]] = f(s)) : ((o[s[0]] ??= [])[s[1]] = f(s));
  return o;
}
export const mixPose = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : build((s) => read(a, s) + (read(b, s) - read(a, s)) * k));
/** pose yang sama, dicerminkan kiri-kanan */
export function cerminPose(p) {
  const o = { ...p };
  for (const k of ["cogr", "pinggul", "perut", "dada", "leher", "kepala"]) o[k] = [p[k][0], -p[k][1], -p[k][2]];
  o.cog = [-p.cog[0], p.cog[1], p.cog[2]];
  o.mata = [-p.mata[0], p.mata[1]];
  o.tL = cermin(p.tR);
  o.tR = cermin(p.tL);
  for (const k of ["k", "siku", "lutut"]) for (const [a, b] of ["LR", "RL"]) o[k + a] = p[k + b].map((v, i) => (i ? v : -v));
  return o;
}
/** a + (b - a) * k untuk nilai angka bebas (gerak sekunder) */
export const tambah = (p, d) => {
  const o = { ...p };
  for (const k in d) o[k] = Array.isArray(d[k]) ? p[k].map((v, i) => v + (d[k][i] ?? 0)) : p[k] + d[k];
  return o;
};

/**
 * Aksi dari pose kunci: [[frame, perubahan], ...]. Yang tidak disebut meneruskan kunci sebelumnya.
 * Kurva kubik monoton: berhenti halus di titik balik, tidak pernah melewati kunci secara liar.
 */
export function aksi(kunci, awal = {}) {
  const T = [], P = [];
  let p = pose(awal);
  for (const [f, d] of kunci) {
    p = { ...p, ...d };
    T.push(f / 30);
    P.push(p);
  }
  const tracks = SLOT.map((s) => {
    const v = P.map((q) => read(q, s));
    const d = v.slice(1).map((x, i) => (x - v[i]) / (T[i + 1] - T[i]));
    const m = v.map((_, i) => (i === 0 || i === v.length - 1 || d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
    return { v, m };
  });
  const fn = (t) => {
    t = clamp(t, T[0], T[T.length - 1]);
    let i = 0;
    while (i < T.length - 2 && t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
    let n = 0;
    return build(() => {
      const { v, m } = tracks[n++];
      return (2 * u3 - 3 * u2 + 1) * v[i] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * v[i + 1] + (u3 - u2) * h * m[i + 1];
    });
  };
  fn.durasi = T[T.length - 1];
  return fn;
}

/** Kedip acak bersemai: 0 terbuka .. 1 tertutup. */
export function kedip(t, seed = 1) {
  let k = 0, at = 0.9;
  const r = rng(seed * 977);
  for (let i = 0; i < 90 && at < t + 0.4; i++) {
    const d = t - at;
    if (d > 0 && d < 0.2) k = Math.max(k, d < 0.06 ? d / 0.06 : 1 - (d - 0.06) / 0.14);
    at += r() < 0.18 ? 0.26 : 1.6 + r() * 2.8;
  }
  return k;
}

// ---------------------------------------------------------------------------------------------- tokoh
const q1 = new THREE.Quaternion();
const m4 = new THREE.Matrix4();
const frame = (d, n) => {
  const x = d.clone().normalize();
  const z = x.clone().cross(n).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(x, z.clone().cross(x), z));
};
const euler = ([x, y, z]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * DEG, y * DEG, z * DEG, "ZXY"));
const about = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, a);

/** Siku/lutut: titik tengah dari dua ruas menuju sasaran, menekuk ke arah pole. */
function solve(a, target, pole, l1, l2) {
  const dir = target.clone().sub(a);
  const d = clamp(dir.length(), 0.02, (l1 + l2) * 0.9985);
  dir.normalize();
  const x = (d * d + l1 * l1 - l2 * l2) / (2 * d);
  const side = pole.clone().sub(a);
  side.addScaledVector(dir, -side.dot(dir)).normalize();
  const mid = a.clone().addScaledVector(dir, x).addScaledVector(side, Math.sqrt(Math.max(0, l1 * l1 - x * x)));
  return { mid, end: a.clone().addScaledVector(dir, d), n: dir.clone().cross(side).normalize() };
}

export function createMasFans(parent, opts = {}) {
  const { info, bin } = data;
  const M = materials(opts);
  opts.material?.(M); // tokoh lain boleh mengganti bahan sebelum mesh dibuat
  const root = new THREE.Group();
  const model = new THREE.Group();
  model.rotation.x = -Math.PI / 2;
  root.add(model);
  parent.add(root);

  // -------- tulang: semua berorientasi sama dengan sumbu model saat istirahat
  const bones = {}, H = {}, parentOf = {};
  const list = info.bones.map((b) => {
    const o = new THREE.Bone();
    o.name = b.name;
    H[b.name] = V(b.head);
    parentOf[b.name] = b.parent;
    o.position.copy(H[b.name]);
    if (b.parent) {
      o.position.sub(H[b.parent]);
      bones[b.parent].add(o);
    } else model.add(o);
    bones[b.name] = o;
    return o;
  });
  const skeleton = new THREE.Skeleton(list, info.bones.map((b) => new THREE.Matrix4().makeTranslation(...b.head.map((v) => -v))));

  // -------- mesh
  const part = {}, morphed = [];
  for (const d of info.meshes) {
    if (opts.buang?.(d.name)) continue;
    const kunci = (opts.bentuk?.id ?? "") + d.name, ada = simpan.get(kunci), g = ada ?? new THREE.BufferGeometry();
    if (!ada) {
    simpan.set(kunci, g);
    const at = (T, [o, n]) => new T(bin, o, n);
    const pos = opts.bentuk ? at(Float32Array, d.pos).slice() : at(Float32Array, d.pos);
    opts.bentuk?.ubah(d.name, pos);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(at(Int16Array, d.nrm), 3, true));
    g.setIndex(new THREE.BufferAttribute(at(Uint32Array, d.idx), 1));
    if (d.uv) g.setAttribute("uv", new THREE.BufferAttribute(at(Float32Array, d.uv), 2));
    if (d.col) g.setAttribute("color", new THREE.BufferAttribute(at(Uint16Array, d.col), 3, true));
    if (d.si) {
      g.setAttribute("skinIndex", new THREE.BufferAttribute(at(Uint8Array, d.si), 4));
      g.setAttribute("skinWeight", new THREE.BufferAttribute(at(Uint16Array, d.sw), 4, true));
    }
    if (d.morph) {
      g.morphTargetsRelative = true;
      const P = [], N = [];
      for (const k of WAJAH.slice(0, 8)) {
        const [w, dp, dn] = [at(Uint32Array, d.morph[k][0]), at(Float32Array, d.morph[k][1]), at(Int16Array, d.morph[k][2])];
        const a = new Float32Array(pos.length), b = new Float32Array(pos.length);
        w.forEach((v, i) => {
          for (let c = 0; c < 3; c++) {
            a[v * 3 + c] = dp[i * 3 + c];
            b[v * 3 + c] = (dn[i * 3 + c] / 32767) * 2;
          }
        });
        P.push(new THREE.BufferAttribute(a, 3));
        N.push(new THREE.BufferAttribute(b, 3));
      }
      g.morphAttributes.position = P;
      g.morphAttributes.normal = N;
    }
    }
    let m;
    if (d.bone) {
      m = new THREE.Mesh(g, M[d.mat]);
      m.position.set(...d.at).sub(H[d.bone]);
      bones[d.bone].add(m);
    } else {
      m = new THREE.SkinnedMesh(g, M[d.mat]);
      model.add(m);
      m.bind(skeleton, new THREE.Matrix4());
    }
    m.frustumCulled = false;
    m.castShadow = d.mat !== "air" && d.mat !== "gigi" && d.mat !== "lidah";
    m.receiveShadow = d.mat !== "air";
    if (d.morph) morphed.push(m);
    part[d.name] = m;
  }
  const brow = { L: part["alis.L"], R: part["alis.R"] };
  const browRest = { L: brow.L.position.clone(), R: brow.R.position.clone() };
  const tears = Object.entries(part).filter(([k]) => k.startsWith("air")).map(([, m]) => m);

  // -------- mata dan kelopak
  const R = info.mata.r;
  const skinTone = new THREE.Color("#d8987a");
  const eyes = {};
  const ballGeo = new THREE.SphereGeometry(R, 64, 48); // kutub diarahkan ke depan (-Y)
  {
    const p = ballGeo.attributes.position, uv = ballGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const [X, Y, Z] = [x, -y, -z];
      const r = Math.hypot(X, Z) / R;
      let yy = Y;
      if (Y < 0 && r < 0.6) yy = -R * Math.sqrt(1 - 0.36) + 0.009 * (1 - (r / 0.6) ** 2) - 0.0035; // iris agak cekung
      p.setXYZ(i, X, yy, Z);
      Y < 0 ? uv.setXY(i, X / R / 2 + 0.5, Z / R / 2 + 0.5) : uv.setXY(i, 0.5 + (X / R) * 0.5, 0.995);
    }
    ballGeo.computeVertexNormals();
    // kornea bulat untuk pantulan: normal clearcoat memakai bola sempurna
  }
  const corneaMat = new THREE.MeshPhysicalMaterial({ color: "#000000", transparent: true, opacity: 0.1, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false });
  const corneaGeo = new THREE.SphereGeometry(R * 1.012, 48, 36);
  const lidGeo = (up) => {
    const R1 = R + 0.0028, R2 = R1 + 0.0044, NU = 48, rows = [];
    for (let j = 0; j <= 5; j++) rows.push([0, (R1 + R2) / 2 - Math.cos((j / 5) * Math.PI) * ((R2 - R1) / 2), -Math.sin((j / 5) * Math.PI) * 0.0024]); // bibir kelopak membulat
    for (let j = 1; j <= 18; j++) rows.push([(j / 18) * 112 * DEG, R2 + 0.0012 * Math.exp(-(((j - 3) / 2) ** 2)), 0]);
    const v = [], c = [], f = [];
    for (const [th, r, drop] of rows)
      for (let i = 0; i <= NU; i++) {
        const ph = (i / NU - 0.5) * 196 * DEG;
        const w = th * Math.max(0, Math.cos(ph * 0.55)) + drop / R;
        v.push(Math.sin(ph) * r, -Math.cos(ph) * Math.cos(w) * r, Math.abs(Math.cos(ph)) * Math.sin(w) * (up ? 1 : -1) * r);
        c.push(skinTone.r, skinTone.g, skinTone.b);
      }
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < NU; i++) {
        const a = j * (NU + 1) + i, b = a + 1, d = a + NU + 1, e = d + 1;
        up ? f.push(a, b, e, a, e, d) : f.push(a, e, b, a, d, e);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    g.setIndex(f);
    g.computeVertexNormals();
    return g;
  };
  const lidMat = M.kulit.clone();
  lidMat.side = THREE.DoubleSide;
  const [lidU, lidL] = [lidGeo(true), lidGeo(false)];
  const lashPts = [];
  for (let i = 0; i <= 30; i++) {
    const a = (i / 30 - 0.5) * 2.7;
    lashPts.push(new THREE.Vector3(Math.sin(a) * (R + 0.0062), -Math.cos(a) * (R + 0.0062), -0.0012));
  }
  const lashGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lashPts), 60, 0.0021, 8);
  const glintGeo = new THREE.SphereGeometry(1, 20, 14);
  const E = V(info.mata.c);
  for (const [n, s] of [["L", 1], ["R", -1]]) {
    const socket = new THREE.Group();
    socket.position.set(E.x * s, E.y, E.z).sub(H.kepala);
    bones.kepala.add(socket);
    const add = (geo, mat, p = socket, cast = false) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = cast;
      m.receiveShadow = true;
      p.add(m);
      return m;
    };
    const ball = add(ballGeo, M.mata);
    add(corneaGeo, corneaMat).receiveShadow = false;
    const g = [[-0.3, 0.33, 0.0105], [0.27, -0.28, 0.0048]].map(([a, e, r]) => {
      const m = add(glintGeo, M.kilau);
      const d = new THREE.Vector3(Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e));
      m.position.copy(d).multiplyScalar(R * 1.004);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
      m.scale.set(r, r, 0.0012);
      m.receiveShadow = false;
      return m;
    });
    const U = new THREE.Group(), L = new THREE.Group();
    U.rotation.order = L.rotation.order = "YXZ";
    socket.add(U, L);
    add(lidU, lidMat, U);
    add(lashGeo, M.bulu, U);
    add(lidL, lidMat, L);
    eyes[n] = { s, ball, U, L, glints: g };
  }

  // -------- data istirahat untuk IK
  const A = Object.fromEntries(Object.entries(info.arah).map(([k, v]) => [k, V(v)]));
  const T = Object.fromEntries(Object.entries(info.titik).map(([k, v]) => [k, V(v)]));
  const side = {};
  for (const [n, s] of [["L", 1], ["R", -1]]) {
    const f = (v) => new THREE.Vector3(v.x * s, v.y, v.z);
    const [sh, el, wr, hip, kne, ank] = [T.SH, T.EL, T.WR, T.HIP, T.KNE, T.ANK].map(f);
    const pe = el.clone().add(new THREE.Vector3(0.03 * s, 0.35, -0.02)), pk = kne.clone().add(new THREE.Vector3(0.02 * s, -0.45, 0));
    const rest = (a, b, c, p) => {
      const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
      const n0 = solve(a, c, p, l1, l2).n;
      return { l1, l2, q1: frame(b.clone().sub(a), n0).invert(), q2: frame(c.clone().sub(b), n0).invert() };
    };
    const dD = f(A.D), dK = f(A.K), dX = dD.clone().cross(dK);
    const hand = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(dX, dD, dK)); // jari Y, punggung Z
    const th = f(A.TH).applyQuaternion(hand.clone().invert()).normalize();
    side[n] = {
      s, wr, ank, pe, pk, arm: rest(sh, el, wr, pe), leg: rest(hip, kne, ank, pk), dX, fore: wr.clone().sub(el).normalize(), hand, handInv: hand.clone().invert(),
      fist: new THREE.Quaternion().setFromUnitVectors(th, new THREE.Vector3(s * 0.35, 0.55, -0.75).normalize()),
      stand: new THREE.Quaternion().setFromUnitVectors(th, new THREE.Vector3(s, 0.12, -0.05).normalize()),
    };
  }

  const hold = new THREE.Group(); // titik pegang di depan dada
  hold.position.set(0, -0.232, 0.6).sub(H.dada);
  hold.rotation.x = Math.PI / 2;
  bones.dada.add(hold);

  function apply(p) {
    const ulur = 1 + (p.ulur ?? 0); // lengan boleh memanjang sedikit, gaya kartun
    const W = {}, X = {}; // putaran dan posisi tiap tulang dalam ruang model
    const place = (n, q) => {
      const b = bones[n], o = parentOf[n];
      const pjg = n.startsWith("siku.") || n.startsWith("tangan.") ? ulur : 1;
      if (pjg !== 1 || b.userData.ulur) b.position.copy(H[n]).sub(H[o]).multiplyScalar(pjg), (b.userData.ulur = pjg !== 1);
      X[n] = o ? H[n].clone().sub(H[o]).multiplyScalar(pjg).applyQuaternion(W[o]).add(X[o]) : H[n].clone().add(b.userData.move ?? X0);
      W[n] = q;
      b.quaternion.copy(o ? q1.copy(W[o]).invert().multiply(q) : q);
    };
    const X0 = new THREE.Vector3();
    const local = (n, q) => place(n, W[parentOf[n]].clone().multiply(q));

    root.position.set(...p.pos);
    root.rotation.y = p.ry;
    const k = 1 / Math.sqrt(p.skala);
    root.scale.set(k, p.skala, k);

    bones.cog.userData.move = V(p.cog);
    bones.cog.position.copy(H.cog).add(bones.cog.userData.move);
    place("cog", euler(p.cogr));
    for (const n of ["pinggul", "perut", "dada", "leher", "kepala"]) local(n, euler(p[n]));

    const onChest = (v, point) => {
      if (p.pegang <= 0) return v;
      const c = v.clone();
      if (point) c.sub(H.dada);
      c.applyQuaternion(W.dada);
      if (point) c.add(X.dada);
      return v.lerp(c, p.pegang);
    };
    for (const n of ["L", "R"]) {
      const S = side[n], h = p["t" + n];
      local(`bahu.${n}`, euler([0, -S.s * p.bahu, 0]));
      const a = H[`lengan.${n}`].clone().sub(H[`bahu.${n}`]).applyQuaternion(W[`bahu.${n}`]).add(X[`bahu.${n}`]);
      const ik = solve(a, onChest(new THREE.Vector3(h[0], h[1], h[2]), true), S.pe.clone().add(V(p["siku" + n])), S.arm.l1 * ulur, S.arm.l2 * ulur);
      place(`lengan.${n}`, frame(ik.mid.clone().sub(a), ik.n).multiply(S.arm.q1));
      const fore = frame(ik.end.clone().sub(ik.mid), ik.n).multiply(S.arm.q2);
      const y = onChest(new THREE.Vector3(h[3], h[4], h[5])).normalize();
      const z = onChest(new THREE.Vector3(h[6], h[7], h[8]));
      z.addScaledVector(y, -z.dot(y)).normalize();
      const hand = new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(y.clone().cross(z), y, z)).multiply(S.handInv);
      // separuh puntiran tangan ditanggung lengan bawah, supaya pergelangan tidak terpelintir
      const rel = fore.clone().invert().multiply(hand);
      const tw = rel.x * S.fore.x + rel.y * S.fore.y + rel.z * S.fore.z;
      let ang = 2 * Math.atan2(tw, rel.w);
      if (ang > Math.PI) ang -= 2 * Math.PI;
      if (ang < -Math.PI) ang += 2 * Math.PI;
      place(`siku.${n}`, fore.multiply(about(S.fore, ang * 0.5)));
      place(`tangan.${n}`, hand);
      bones[`tangan.${n}`].scale.setScalar(1 + (p.besar ?? 0)); // tangan boleh membesar sedikit, gaya kartun
      const curl = h[9], up = h[10];
      for (let i = 0; i < 4; i++) {
        const c = curl * (1 + 0.06 * i) + 0.04 * i * (1 - curl);
        local(`jari${i}a.${n}`, about(S.dX, -82 * DEG * c));
        local(`jari${i}b.${n}`, about(S.dX, -98 * DEG * c));
      }
      const tq = new THREE.Quaternion().slerp(S.fist, Math.min(1, curl * 1.1) * 0.8).slerp(S.stand, up);
      local(`jempol_a.${n}`, S.hand.clone().multiply(tq).multiply(S.handInv));
      local(`jempol_b.${n}`, about(S.dX, -45 * DEG * curl * (1 - up) + 14 * DEG * up));

      const f = p["k" + n];
      const hip = H[`paha.${n}`].clone().sub(H.pinggul).applyQuaternion(W.pinggul).add(X.pinggul);
      const lk = solve(hip, S.ank.clone().add(new THREE.Vector3(f[0], f[1], f[2])), S.pk.clone().add(V(p["lutut" + n])), S.leg.l1, S.leg.l2);
      place(`paha.${n}`, frame(lk.mid.clone().sub(hip), lk.n).multiply(S.leg.q1));
      place(`betis.${n}`, frame(lk.end.clone().sub(lk.mid), lk.n).multiply(S.leg.q2));
      place(`kaki.${n}`, about(new THREE.Vector3(1, 0, 0), f[3] * DEG));
      local(`jarikaki.${n}`, about(new THREE.Vector3(1, 0, 0), -Math.max(0, f[3]) * 0.6 * DEG));
    }

    // -------- wajah
    const sum = (key, base = info.netral[key]) => WAJAH.slice(0, 8).reduce((v, n) => v + p[n] * (info.ekspresi[n][key] - info.netral[key]), base);
    for (const m of morphed) WAJAH.slice(0, 8).forEach((n, i) => (m.morphTargetInfluences[i] = p[n]));
    const [eu, el, tu, bz, bi, br] = ["eu", "el", "tu", "bz", "bi", "br"].map((n) => sum(n));
    const shut = clamp(p.kedip);
    for (const n of ["L", "R"]) {
      const e = eyes[n];
      e.U.rotation.set(-(eu + (info.kedip.eu - eu) * shut) * DEG, tu * e.s * DEG, 0);
      e.L.rotation.set(-(el + (info.kedip.el - el) * shut) * DEG, -0.35 * tu * e.s * DEG, 0);
      e.ball.rotation.set(-p.mata[1] * DEG, 0, p.mata[0] * DEG, "ZXY");
      const open = eu + (info.kedip.eu - eu) * shut;
      e.glints[0].visible = open > 24 && !p.kosong;
      e.glints[1].visible = !p.kosong && open > -6 && el + (info.kedip.el - el) * shut < -17;
      const lift = bz + bi * e.s;
      brow[n].position.copy(browRest[n]).add(new THREE.Vector3(0, 0.42 * lift, lift - 0.004 * shut));
      brow[n].rotation.y = (br - 30 * p.marah) * e.s * DEG;
      brow[n].position.z -= 0.03 * p.marah;
    }
    for (const m of tears) m.visible = p.nangis > 0.5;
  }
  apply(NOL);
  return { root, bones, hold, part, M, apply, /** pusat wajah di ruang dunia */ wajah: (v = new THREE.Vector3()) => bones.kepala.localToWorld(v.set(0, -0.15, 0.2)) };
}
