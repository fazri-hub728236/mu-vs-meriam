// Pemain MU kartun: rig dan wajah halus dari model Mas Fans, tetapi badan, celana pendek, kaus kaki, sepatu, rambut, dan warna kulit berbeda.
// Jersey merah polos TANPA logo/sponsor; tidak meniru wajah pemain asli. Nomor 8 memakai ban kapten.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mixPose, cermin, createMasFans, muka, NOL, pose, TURUN_L, TURUN_R } from "./masfans.js";
import { canvasTexture, clamp, lerp, mesh, rng, smooth, std } from "./util.js";

// bentuk atletis: kaki celana dirampingkan jadi kaus kaki di bawah lutut
const BENTUK = {
  id: "atlet:",
  ubah(nama, p) {
    if (nama !== "celana") return;
    for (let i = 0; i < p.length; i += 3) {
      const z = p[i + 2];
      if (z > 0.268) continue;
      const s = Math.sign(p[i]) || 1, k = clamp((z - 0.066) / 0.196), ax = s * lerp(0.083, 0.081, k), ay = lerp(0.018, -0.004, k);
      const kuat = clamp((0.268 - z) / 0.012), betis = 0.6 + 0.1 * Math.sin(Math.PI * clamp((z - 0.09) / 0.15));
      const f = lerp(1, betis, kuat);
      p[i] = ax + (p[i] - ax) * f;
      p[i + 1] = ay + (p[i + 1] - ay) * f;
    }
  },
};

const nomorTex = (n) => canvasTexture(256, 256, (g, w) => {
  g.clearRect(0, 0, w, w);
  g.font = "230px 'Lilita One'";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.fillText(String(n), w / 2, w / 2 + 12);
}, { srgb: false });

/** sisipkan GLSL sebelum pewarnaan bawaan, dengan posisi istirahat vRs */
function warnai(m, id, uniforms, glsl) {
  const lama = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    lama?.call(m, s, r);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRs; varying vec3 vRsN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRs = position; vRsN = normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vRs; varying vec3 vRsN; ${glsl[0]}`).replace("#include <color_fragment>", `#include <color_fragment>\n${glsl[1]}`);
  };
  m.customProgramCacheKey = () => id;
}

const sepatuGeo = (() => {
  let g;
  return () => {
    if (g) return g;
    const a = new THREE.SphereGeometry(1, 40, 28), p = a.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const depan = clamp(-y); // -y = ujung kaki
      z = z > 0 ? z * (0.108 - 0.05 * Math.pow(depan, 0.8)) : Math.max(z * 0.05, -0.012);
      p.setXYZ(i, x * (0.056 + 0.006 * Math.sin(Math.PI * clamp(0.5 - y / 2))), y * 0.108 - 0.022, z + 0.012);
    }
    a.computeVertexNormals();
    return (g = a);
  };
})();

export function createPemain(parent, { nomor = 5, kulit = "#ffffff", rambut = "cepak", warnaRambut = "#ffffff", jenggot = 0, kapten = false, kiper = false, wasit = false, kaos = null, tinggi = 1.1, lebar = 0.97 } = {}) {
  const luar = new THREE.Group();
  luar.scale.set(lebar, tinggi, lebar);
  parent.add(luar);
  const nadaKulit = new THREE.Color("#d8987a").multiply(new THREE.Color(kulit));
  const u = { merah: { value: 0 }, gosong: { value: 0 } };
  const m = createMasFans(luar, {
    shirt: kaos ? kaos[0] : wasit ? "#17191f" : kiper ? "#1fa35a" : "#d10f1e", kilap: kaos ? "#9db8ff" : wasit ? "#6a7080" : kiper ? "#6bf0a0" : "#ff5a4a", kerah: wasit ? "#ffd91a" : "#f3f1ec", pants: "#ffffff", rambut: warnaRambut,
    bentuk: BENTUK,
    buang: (n) => /^(sandal|tali|kaki|air)/.test(n) || (rambut !== "jambul" && n === "rambut") || (rambut === "gundul" && n === "dasar rambut"),
    material(M) {
      M.kulit.color.set(kulit);
      warnai(M.kulit, "kulit-pemain", {
        jenggot: { value: jenggot }, sarung: { value: kiper ? 1 : 0 }, merahMuka: u.merah, gosong: u.gosong, wJ: { value: new THREE.Color("#1c0f08") },
      }, ["uniform float jenggot, sarung, merahMuka, gosong; uniform vec3 wJ;", `
        { float x2 = vRs.x * vRs.x;
          float batas = 0.968 + 3.2 * x2;
          float jg = (1.0 - smoothstep(batas - 0.012, batas + 0.02, vRs.z)) * smoothstep(0.79, 0.82, vRs.z) * (1.0 - smoothstep(-0.02, 0.05, vRs.y));
          float km = (1.0 - smoothstep(0.06, 0.085, abs(vRs.x))) * smoothstep(1.008, 1.02, vRs.z) * (1.0 - smoothstep(1.032, 1.046, vRs.z)) * step(vRs.y, -0.1);
          float bl = fract(sin(dot(floor(vRs * 420.0), vec3(12.9, 78.2, 37.7))) * 43758.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, wJ, jenggot * max(jg, km) * (0.62 + 0.3 * bl));
          float tg = step(0.15, abs(vRs.x)) * step(vRs.z, 0.72) * smoothstep(0.0, 0.006, dot(vec3(abs(vRs.x), vRs.y, vRs.z) - vec3(0.326, 0.0, 0.503), vec3(0.6, 0.0, -0.8)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.42, 0.03), sarung * tg);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.15, 0.22, 0.16), merahMuka * smoothstep(0.8, 0.9, vRs.z));
          float ng = sin(vRs.x * 31.0 + 2.0 * sin(vRs.z * 23.0)) * sin(vRs.z * 27.0 + 1.7 * sin(vRs.x * 19.0)), mt = 1.0 - smoothstep(0.075, 0.1, length(vec2(abs(vRs.x) - 0.105, (vRs.z - 1.12) * 1.05)));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(vec3(0.1, 0.09, 0.09), vec3(0.34, 0.27, 0.24), smoothstep(0.1, 0.9, ng)), gosong * smoothstep(0.76, 0.84, vRs.z) * (1.0 - 0.6 * mt)); }`]);
      warnai(M.jersey, "jersey-pemain", { tNo: { value: nomorTex(wasit || kaos ? "" : nomor) }, belah: { value: kaos?.[1] ? 1 : 0 }, wB: { value: new THREE.Color(kaos?.[1] ?? "#ffffff") } }, ["uniform sampler2D tNo; uniform float belah; uniform vec3 wB;", `
        { diffuseColor.rgb = mix(diffuseColor.rgb, wB, belah * smoothstep(-0.003, 0.003, vRs.x)); vec2 a = vec2(0.5 - vRs.x / 0.2, (vRs.z - 0.535) / 0.2);
          if (vRsN.y > 0.15 && a.x > 0.0 && a.x < 1.0 && a.y > 0.0 && a.y < 1.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93), texture2D(tNo, a).a);
          vec2 b = vec2(0.5 + (vRs.x + 0.068) / 0.066, (vRs.z - 0.655) / 0.066);
          if (vRsN.y < -0.15 && b.x > 0.0 && b.x < 1.0 && b.y > 0.0 && b.y < 1.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93), texture2D(tNo, b).a); }`]);
      const kk = new THREE.Color(wasit ? "#17191f" : kiper ? "#156b3c" : "#f2f0ea"), ks = new THREE.Color(kiper ? "#1fa35a" : "#17181f");
      warnai(M.celana, "celana-pemain", { wC: { value: kk }, wK: { value: nadaKulit }, wS: { value: ks } }, ["uniform vec3 wC, wK, wS;", `
        diffuseColor.rgb = vRs.z > 0.264 ? wC : vRs.z > 0.226 ? wK : (vRs.z > 0.2 && vRs.z < 0.213) ? vec3(0.92) : wS;`]);
    },
  });
  // rambut lain, sepatu, ban kapten
  const kepala = m.bones.kepala, dasar = m.part["dasar rambut"] ?? m.part["gigi"], bahanR = m.M.rambut;
  if (rambut === "keriting" || rambut === "kuncir") {
    const p = dasar.geometry.attributes.position, r = rng(nomor * 71), g = new THREE.SphereGeometry(1, 12, 9), n = rambut === "keriting" ? 330 : 0, o = new THREE.Object3D();
    if (n) {
      const im = new THREE.InstancedMesh(g, bahanR, n);
      for (let i = 0; i < n; i++) {
        const k = Math.floor(r() * p.count), z = p.getZ(k), s = 0.03 + r() * 0.022;
        o.position.set(p.getX(k) * 1.05, p.getY(k) * 1.05, z + 0.012);
        o.scale.setScalar(z < 0.26 ? s * 0.55 : s);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      }
      im.position.copy(dasar.position);
      im.castShadow = im.receiveShadow = true;
      im.frustumCulled = false;
      kepala.add(im);
    } else {
      const c = mesh(new THREE.SphereGeometry(0.085, 28, 20), bahanR, kepala, { pos: [0, 0.16, 0.5], scale: [1, 0.95, 1.05] });
      c.position.add(dasar.position);
    }
  }
  for (const [n, s] of [["L", 1], ["R", -1]]) {
    const g = new THREE.Group();
    g.position.set(0, -0.018, -0.066);
    m.bones[`kaki.${n}`].add(g);
    const sp = std(kiper ? "#f2f2f2" : nomor === 8 ? "#ffd21c" : ["#f5f5f5", "#22d3c5", "#ff7a1a"][nomor % 3], 0.35);
    mesh(sepatuGeo(), sp, g, { scale: [1.04, 1.06, 1] });
    mesh(sepatuGeo(), std("#15161c", 0.6), g, { scale: [1.07, 1.08, 0.2] });
    mesh(new THREE.TorusGeometry(0.047, 0.012, 10, 28), std("#15161c", 0.7), g, { pos: [0, 0.02, 0.088] });
    void s;
  }
  if (kapten) {
    const T = new THREE.Group(), d = new THREE.Vector3(0.6, 0, -0.8);
    T.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    T.position.copy(d).multiplyScalar(0.098);
    m.bones["lengan.L"].add(T);
    const tx = canvasTexture(256, 64, (g, w, h) => {
      g.fillStyle = "#ffd91a";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#14151c";
      g.font = "54px 'Lilita One'";
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let i = 0; i < 4; i++) g.fillText("C", 32 + i * 64, h / 2 + 3);
    });
    mesh(new THREE.CylinderGeometry(0.079, 0.081, 0.052, 40, 1, true), std("#ffffff", 0.6, { map: tx, side: THREE.DoubleSide }), T, { scale: [1, 1, 1.05] });
  }
  if (rambut === "kuncir") mesh(new THREE.TorusGeometry(0.262, 0.012, 10, 60), std("#f3f1ec", 0.7), kepala, { rot: [0.35, 0, 0] }).position.set(0, 0.02, 0.36).add(dasar.position);
  kepala.scale.setScalar(0.93);

  const v = new THREE.Vector3();
  return {
    ...m, luar, u,
    /** pose + tempat di dunia; jungkir = putaran seluruh badan [x, y, z] (menyelam, terpental) */
    apply(p, { pos = [0, 0, 0], ry = 0, jungkir = [0, 0, 0] } = {}) {
      luar.position.set(...pos);
      luar.rotation.set(jungkir[0], ry + jungkir[1], jungkir[2], "YXZ");
      u.merah.value = p.marah ?? 0;
      m.apply(p);
    },
    telinga: (s) => (luar.updateWorldMatrix(true, true), kepala.localToWorld(v.set(s * 0.3, 0.02, 0.24)).toArray()),
    atasKepala: () => (luar.updateWorldMatrix(true, true), kepala.localToWorld(v.set(0, 0, 0.62)).toArray()),
  };
}

export function createHP(p) { // ponsel selfie di tangan kanan
  const g = new THREE.Group();
  g.position.set(-0.005, -0.035, 0.07);
  p.bones["tangan.R"].add(g);
  // +z = punggung ponsel (lensa); layarnya menghadap pemain
  mesh(new RoundedBoxGeometry(0.115, 0.215, 0.018, 4, 0.008), std("#2a62d8", 0.25, { metalness: 0.3 }), g, { pos: [0, 0.075, 0] });
  mesh(new THREE.PlaneGeometry(0.1, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1.1, 1.5), side: THREE.DoubleSide }), g, { pos: [0, 0.075, -0.0095], cast: false });
  for (const y of [0.15, 0.118]) mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 20).rotateX(Math.PI / 2), std("#0a0c12", 0.1, { metalness: 0.5 }), g, { pos: [0.032, y, 0.011] });
  const kilat = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff" }));
  kilat.position.set(-0.03, 0.15, 0.011);
  g.add(kilat);
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  /** tegakkan ponsel di dunia (yaw, condong); terang = kilat lampu 0..1 */
  g.hadap = (yaw, condong = 0, terang = 0) => {
    p.luar.updateWorldMatrix(true, true);
    g.quaternion.copy(p.bones["tangan.R"].getWorldQuaternion(q).invert()).multiply(new THREE.Quaternion().setFromEuler(e.set(condong, yaw, 0.12, "YXZ")));
    kilat.scale.setScalar(1 + 5 * terang);
    kilat.material.color.setRGB(1 + 14 * terang, 1 + 14 * terang, 1 + 15 * terang);
  };
  return g;
}

// ------------------------------------------------------------------ gerak pemain; semuanya fungsi waktu -> pose
const S = Math.sin, PI2 = Math.PI * 2;
const PINGGANG = [0.185, -0.03, 0.535, -0.75, -0.35, -0.5, 0.6, -0.6, 0.4, 0.75, 0];
export const GERAK = {
  /** tolak pinggang, dagu naik, yakin menang */
  pede: (t, f = 0) => pose({ tL: PINGGANG, tR: cermin(PINGGANG), sikuL: [0.25, 0.02, 0], sikuR: [-0.25, 0.02, 0], dada: [-7 + S(t * 2 + f), 0, 0], kepala: [-5, 5 * S(t * 1.1 + f), 3 * S(t * 0.8 + f)], kL: [0.03, 0, 0, 0], kR: [-0.03, 0, 0, 0], skala: 1 + 0.006 * S(t * 2.1 + f), ...muka({ bangga: 1 }) }),
  /** lari di tempat, lutut tinggi */
  pemanasan(t, f = 0) {
    const a = t * PI2 * 1.75 + f, s = S(a), up = (q) => Math.max(0, q), tangan = (q, z) => [z * 0.225, -0.12 - 0.13 * q, 0.6 + 0.12 * q, -z * 0.15, -0.6, 0.8, z, 0.1, 0, 0.8, 0];
    return pose({ cog: [0.012 * s, 0, 0.022 + 0.03 * Math.abs(Math.cos(a))], cogr: [5, 3 * s, 0], dada: [3, 0, 9 * s], kepala: [-3, -2 * s, -6 * s], kL: [0, -0.1 * up(s), 0.17 * up(s), 28 * up(s)], kR: [0, -0.1 * up(-s), 0.17 * up(-s), 28 * up(-s)], tL: tangan(-s, 1), tR: tangan(s, -1), skala: 1 + 0.03 * Math.cos(2 * a), ...muka({ gembira: 0.45, tegang: 0.2 }) });
  },
  /** peregangan samping, tangan melewati kepala */
  regang(t, f = 0) {
    const k = S(t * 1.9 + f), a = smooth(clamp(k * 0.9 + 0.5)), p = (s, q) => [s * lerp(0.2, 0.31, q), -0.08, lerp(0.53, 1.06, q), -s * 0.45 * q, -0.1, lerp(-1, 1, q), s, 0, 0.2, 0.15, 0];
    return pose({ ulur: 0.14 * Math.max(a, 1 - a), kL: [0.075, 0, 0, 0], kR: [-0.075, 0, 0, 0], cog: [-0.03 * k, 0, -0.03], cogr: [0, -9 * k, 0], perut: [0, -11 * k, 0], dada: [0, -9 * k, 0], kepala: [0, -5 * k, 0], tL: a > 0.5 ? p(1, a) : [...PINGGANG], tR: a > 0.5 ? cermin(PINGGANG) : p(-1, 1 - a), sikuL: [0.25, 0, 0], sikuR: [-0.25, 0, 0], ...muka({ lega: 0.7, kedip: 0.5 }) });
  },
  /** selfie: HP di tangan kanan terulur, dua jari... senyum paling lebar */
  selfie: (t, f = 0) => pose({ ulur: 0.3, tR: [-0.43, -0.29, 0.97 + 0.008 * S(t * 3 + f), -0.05, -0.12, 1, -0.6, 0.8, 0, 0.5, 0.2], tL: [0.27, -0.2, 0.93, 0.2, -0.15, 1, 0.1, 1, 0.1, 0.35, 0.6], sikuL: [0.2, -0.1, -0.1], dada: [-3, -6, 5], kepala: [-4, -9 + 2 * S(t * 2 + f), 9], cogr: [0, -4, 0], mata: [-8, 6], kR: [-0.03, 0, 0, 0], ...muka({ gembira: 1 }) }),
  /** tendangan: u = detik relatif terhadap kaki kanan menyentuh bola */
  tendang(u) {
    const a = smooth(clamp((u + 0.55) / 0.33)), b = clamp((u + 0.16) / 0.16), c = smooth(clamp((u - 0.12) / 0.5)), ay = lerp(lerp(0, 0.2, a), -0.26, b * b) * (1 - c);
    return pose({ cog: [0.03, -0.05 * b * (1 - c), 0.01], cogr: [lerp(8 * a, -12, b) * (1 - c), 0, 0], dada: [lerp(-6 * a, 12, b) * (1 - c), 0, lerp(-18 * a, 22, b) * (1 - c)], kepala: [10 * (1 - c), 0, 0], kR: [0, ay, (0.13 * a * (1 - b) + 0.17 * b * b) * (1 - c), lerp(45 * a, -20, b) * (1 - c)], tL: [0.34, -0.16 * b, 0.72, 0.7, -0.5, 0.1, 0, 0, 1, 0.1, 0], tR: [-0.32, 0.12 * b, 0.68, -0.7, 0.4, 0, 0, 0, 1, 0.1, 0], skala: 1 + 0.05 * b * (1 - c), ...muka({ tegang: 1 - c, gembira: c }) });
  },
  /** sundulan: u relatif terhadap kepala mengenai bola */
  sundul(u) {
    const a = smooth(clamp((u + 0.6) / 0.3)), b = clamp((u + 0.14) / 0.16), h = u < -0.3 ? -0.09 * a : Math.max(-0.02, 0.42 - 5.2 * (u - 0.02) ** 2), udara = h > 0 ? 1 : 0;
    return pose({ cog: [0, 0, h], cogr: [lerp(-14 * a, 14, b), 0, 0], dada: [lerp(-16 * a, 18, b), 0, 0], kepala: [lerp(-20 * a, 6, b), 0, 0], kL: [0.02, 0.12 * udara, h * 0.96 + 0.02, 45 * udara], kR: [-0.02, 0.05 * udara, h * 0.96, 40 * udara], tL: [0.33, 0.05, 0.8, 0.8, 0.2, 0.2, 0, 0, 1, 0.3, 0], tR: [-0.33, 0.05, 0.8, -0.8, 0.2, 0.2, 0, 0, 1, 0.3, 0], ...muka({ tegang: 1 }) });
  },
  /** bengong: rahang jatuh, tangan lemas, badan bergoyang sedikit */
  bengong: (t, f = 0) => pose({ tL: TURUN_L, tR: TURUN_R, dada: [9, S(t + f), 0], kepala: [-3, 7 + 2 * S(t * 0.8 + f), 0], cog: [0, 0, -0.012], bahu: -4, ...muka({ kaget: 0.9, pasrah: 0.35 }) }),
  /** kaget: dua tangan memegang kepala */
  kaget: (t, f = 0) => pose({ ulur: 0.2, tL: [0.315, -0.07, 1.06, -0.35, 0, 1, 1, 0, 0.3, 0.25, 0], tR: [-0.315, -0.07, 1.06, 0.35, 0, 1, -1, 0, 0.3, 0.25, 0], sikuL: [0.35, 0, 0.1], sikuR: [-0.35, 0, 0.1], dada: [-5, 0, 2 * S(t * 7 + f)], kepala: [-4, 3 * S(t * 5 + f), 0], ...muka({ kaget: 1 }) }),
  /** marah: gemetar, tangan mengepal; k 0..1 = tingkat tekanan (asap telinga diurus adegan) */
  marah(t, k = 1) {
    const g = S(t * 58) * 0.006 * k, tg = [0.24, -0.13, 0.5, 0, -0.5, -0.85, 1, 0, 0, 1, 0];
    return pose({ marah: k, cog: [g, 0, -0.015 * k], cogr: [5, 0, 0], dada: [8 * k, 0, 0], kepala: [6 * k + S(t * 47) * 1.2 * k, S(t * 53) * 1.4 * k, 0], bahu: 9 * k, tL: tg, tR: cermin(tg), kL: [0.035, 0, 0, 0], kR: [-0.035, 0, 0, 0], skala: 1 + 0.02 * k * S(t * 9), ...muka({ tegang: 1 }) });
  },
  /** duduk membungkuk, kepala di meja, tidur */
  tidur: (t, f = 0) => pose({ cog: [0, 0, -0.15], cogr: [24, 0, 0], perut: [16, 0, 0], dada: [20 + 2 * S(t * 1.6 + f), 0, 0], kepala: [16, 14, 0], kL: [0.02, -0.2, 0, 0], kR: [-0.02, -0.2, 0, 0], tL: [0.2, -0.36, 0.56, -0.9, -0.3, 0, 0, 0, 1, 0.2, 0], tR: [-0.2, -0.36, 0.56, 0.9, -0.3, 0, 0, 0, 1, 0.2, 0], skala: 1 + 0.012 * S(t * 1.6 + f), ...muka({ pasrah: 0.5, kedip: 1 }) }),
  /** duduk mengetik cepat */
  ketik(t, f = 0) {
    const d = (s) => [s * 0.085 + 0.02 * S(t * 3 + s), -0.31, 0.59 + 0.016 * Math.max(0, S(t * 31 + s * 1.6)), -s * 0.15, -1, -0.25, 0, -0.25, 1, 0.35, 0];
    return pose({ cog: [0, 0, -0.15], cogr: [9, 0, 0], perut: [6, 0, 0], dada: [6, 0, 1.5 * S(t * 9)], kepala: [9 + S(t * 15), 0, 5 * S(t * 1.7 + f)], kL: [0.02, -0.2, 0, 0], kR: [-0.02, -0.2, 0, 0], tL: d(1), tR: d(-1), sikuL: [0.2, 0, 0], sikuR: [-0.2, 0, 0], mata: [6 * S(t * 4), -6], ...muka({ tegang: 0.8, kedip: 0.1 }) });
  },
  /** kiper siap: kaki lebar, tangan terbuka */
  siaga(t, f = 0) {
    const g = S(t * 5 + f), h = [0.36, -0.17, 0.62 + 0.02 * g, 0.4, -0.5, 0.8, 0.1, 0.85, 0.5, 0.1, 0];
    return pose({ cog: [0.03 * S(t * 2.5 + f), 0, -0.06 - 0.012 * g], cogr: [12, 0, 0], kepala: [-12, 0, 0], kL: [0.09, 0, 0, 0], kR: [-0.09, 0, 0, 0], tL: h, tR: cermin(h), ...muka({ tegang: 0.8 }) });
  },
  /** membungkuk menaruh bola di titik putih; k 0..1 */
  taruh: (t, k) => mixPose(pose({ tL: TURUN_L, tR: TURUN_R, ...muka({ tegang: 0.6 }) }), pose({ cog: [0, 0.09, -0.12], cogr: [34, 0, 0], perut: [16, 0, 0], dada: [14, 0, 0], kepala: [-30, 0, 0], ulur: 0.22, tL: [0.12, -0.47, 0.28, 0, -0.4, -1, 1, 0, 0, 0.2, 0], tR: [-0.12, -0.47, 0.28, 0, -0.4, -1, -1, 0, 0, 0.2, 0], kL: [0.03, 0, 0, 0], kR: [-0.03, 0, 0, 0], ...muka({ tegang: 0.8 }) }), k),
  /** berteriak sambil menunjuk-nunjuk ke depan */
  tunjuk(t, f = 0) {
    const a = t * 9 + f, s = S(a), h = Math.max(0, s), tj = [-0.16, -0.43 - 0.05 * h, 0.76 + 0.09 * s, 0.05, -1, 0.1 + 0.3 * s, -0.2, 0.1, 1, 0.22, 0.2];
    return pose({ ulur: 0.15, cog: [0, -0.03 * h, 0.012 * h], cogr: [7 + 5 * s, 0, 0], dada: [6 + 5 * s, 0, 8], kepala: [-10 + 6 * S(a + 0.6), 5 * S(t * 3 + f), 0], tR: tj, tL: S(t * 1.7 + f) > 0.2 ? cermin(tj) : [...PINGGANG], sikuL: [0.2, 0, 0], sikuR: [-0.2, 0, 0], kL: [0.05, 0, 0, 0], kR: [-0.05, -0.05, 0, 0], skala: 1 + 0.025 * s, marah: 0.45, ...muka({ kaget: 0.75 + 0.25 * s, tegang: 0.6 }) });
  },
  /** selebrasi: melompat dengan dua tangan ke atas */
  sorak(t, f = 0) {
    const q = (((t * 1.55 + f) % 1) + 1) % 1, h = q > 0.3 ? 0.3 * S(((q - 0.3) / 0.7) * Math.PI) : 0, a = q < 0.3 ? S((q / 0.3) * Math.PI) : 0, tg = [0.32, -0.08, 1.0 + 0.05 * h, 0.3, -0.1, 1, 1, 0, 0.2, 0.9, 0];
    return pose({ cog: [0, 0, h - 0.09 * a], cogr: [8 * a, 0, 0], dada: [-6 + 12 * a, 0, 0], kepala: [-9, 5 * S(t * 4 + f), 0], skala: 1 + 0.35 * h - 0.09 * a, kL: [0.02, 0.05 * h, h * 0.95, 90 * h], kR: [-0.02, 0.15 * h, h * 1.05, 120 * h], tL: tg, tR: cermin(tg), sikuL: [0.3, -0.1, 0], sikuR: [-0.3, -0.1, 0], ...muka({ gembira: 1 }) });
  },
  /** wasit mengangkat kartu; k 0..1 */
  kartu: (t, k) => pose({ ulur: 0.35 * k, tR: [lerp(-0.2, -0.42, k), lerp(-0.14, -0.2, k), lerp(0.5, 1.2, k), 0, -0.1, 1, -0.2, 1, 0, 0.75, 0], tL: PINGGANG, sikuL: [0.25, 0, 0], sikuR: [-0.25, -0.1, 0], dada: [-5 * k, 0, -5 * k], kepala: [-5, 4 * S(t * 2), 0], skala: 1 + 0.03 * k, ...muka({ tegang: 0.9 }) }),
  /** kena bola di kepala lalu terjengkang; u detik sejak kena */
  terjengkang(u) {
    const k = clamp(u / 0.4), g = 0.35 * S(u * 9) * Math.exp(-u * 3);
    return pose({ cogr: [-10 * k, 0, 0], dada: [-14 * k, 8 * g, 0], kepala: [-26 * Math.exp(-u * 4) + 4, 14 * g, 0], tL: [0.42, -0.05, 0.86 - 0.2 * k, 1, 0, 0.3, 0, 0, 1, 0, 0], tR: [-0.42, -0.05, 0.86 - 0.2 * k, -1, 0, 0.3, 0, 0, 1, 0, 0], kL: [0.06, -0.12 * k, 0.12 * k, -25 * k], kR: [-0.06, -0.08 * k, 0.06 * k, -20 * k], ...muka({ kaget: 1 - 0.4 * clamp(u - 0.5), kedip: 0.5 * clamp(u * 2) }) });
  },
  /** melayang terseret bola: tangan dan kaki tertinggal di depan */
  terpental: (t) => pose({ cogr: [16, 0, 0], perut: [22, 0, 0], dada: [18, 0, 0], kepala: [16, 0, 0], tL: [0.17, -0.36, 0.74, 0, -1, 0.1, 1, 0, 0, 0.1, 0], tR: [-0.17, -0.36, 0.74, 0, -1, 0.1, -1, 0, 0, 0.1, 0], kL: [0.04 + 0.02 * S(t * 30), -0.27, 0.27, -10], kR: [-0.04, -0.25, 0.22, -10], ...muka({ kaget: 1 }) }),
};
void NOL;
