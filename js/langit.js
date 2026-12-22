// Kembang api dan huruf asap. Semua fungsi murni dari waktu.
import * as THREE from "three";
import { canvasTexture, clamp, lerp, rng, smooth } from "./util.js";

/** kembang api: titik cahaya berwarna; mulai() lalu ledak()/ekor() lalu selesai() tiap frame */
export function createKembangApi(parent, max = 5200) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(max * 3), k = new Float32Array(max), rona = new Float32Array(max * 3);
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("k", new THREE.BufferAttribute(k, 1));
  g.setAttribute("rona", new THREE.BufferAttribute(rona, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float k; attribute vec3 rona; varying vec3 vC; void main(){ vC = rona; vec4 q = modelViewMatrix * vec4(position, 1.0); gl_PointSize = k > 0.0 ? clamp(projectionMatrix[1][1] * 960.0 * k / -q.z, 1.5, 90.0) : 0.0; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 1.6); gl_FragColor = vec4(vC * a + vec3(1.2) * pow(a, 5.0) * max(vC.r, vC.g), a); }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 4;
  parent.add(m);
  let n = 0;
  const titik = (p, r, c) => { if (n < max && r > 0) { pos.set(p, n * 3); rona.set(c, n * 3); k[n++] = r; } };
  const WARNA = { merah: [5, 0.35, 0.3], putih: [3.2, 3.3, 3.8], emas: [4.6, 2.5, 0.5] };
  return {
    mulai: () => (n = 0),
    /** peluru naik dari a ke b selama lama detik */
    ekor(u, lama, a, b, warna = "emas") {
      if (u < 0 || u > lama + 0.25) return;
      for (let i = 0; i < 16; i++) {
        const v = clamp((u - i * 0.018) / lama), q = 1 - (1 - v) ** 1.6;
        if (u - i * 0.018 < 0 || u - i * 0.018 > lama) continue;
        titik([0, 1, 2].map((j) => lerp(a[j], b[j], q)), 0.5 * (1 - i / 16) * (0.4 + 0.6 * q), WARNA[warna]);
      }
    },
    ledak(u, p, R, warna, benih) {
      if (u < 0 || u > 2.3) return;
      const r = rng(benih * 77 + 5), f = 1 - Math.exp(-u * 3.4), c = WARNA[warna], c2 = WARNA[benih % 3 ? "emas" : "putih"];
      if (u < 0.12) titik(p, R * 0.9 * (1 - u / 0.12), [2, 1.8, 1.5]);
      for (let i = 0; i < 96; i++) {
        const h = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - h * h), jauh = R * (i % 4 ? 0.88 + 0.12 * r() : 0.45), kd = r(), mati = clamp((u - 0.9 - 0.7 * kd) / 0.6);
        for (let e = 0; e < 4; e++) {
          const v = Math.max(0, u - e * 0.05), fe = 1 - Math.exp(-v * 3.4), t = 1 - e * 0.22;
          titik([p[0] + Math.cos(a) * s * jauh * fe, p[1] + h * jauh * fe - 0.11 * R * v * v, p[2] + Math.sin(a) * s * jauh * fe], 0.085 * R * t * (1 - mati) * (0.8 + 0.4 * Math.sin(u * 30 + i)), (i % 4 ? c : c2).map((x) => x * t * (1 - 0.6 * mati)));
        }
      }
      void f;
    },
    selesai() {
      k.fill(0, n);
      m.visible = n > 0;
      for (const a of ["position", "k", "rona"]) g.attributes[a].needsUpdate = true;
    },
  };
}

/** titik-titik (x -1..1, y -tinggi..tinggi) di dalam huruf */
export function titikHuruf(teks, langkah = 9) {
  const W = 1024, H = 360, O = [];
  canvasTexture(W, H, (g) => {
    g.font = "300px 'Lilita One'";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#fff";
    g.letterSpacing = "26px";
    const s = Math.min(1, 1000 / g.measureText(teks).width);
    g.translate(W / 2, H / 2 + 12);
    g.scale(s, s);
    g.fillText(teks, 0, 0);
    const d = g.getImageData(0, 0, W, H).data, r = rng(teks.length * 91);
    for (let y = 0; y < H; y += langkah) for (let x = (y / langkah) % 2 ? langkah / 2 : 0; x < W; x += langkah) if (d[(y * W + Math.floor(x)) * 4 + 3] > 128) O.push([(x - W / 2) / (W / 2), (H / 2 - y) / (W / 2), r(), r(), r()]);
  });
  return O;
}

/** huruf asap yang terkumpul dari gumpalan: k 0..1 terbentuk; letak(x, y) -> titik dunia, r = besar gumpalan */
export function asapHuruf(asap, T, t, k, letak, r, { pudar = 1, warna = "#ffffff" } = {}) {
  T.forEach(([x, y, a, b, c], i) => {
    const q = smooth(clamp(k * 1.5 - 0.5 * a)), an = b * 6.283, R = 0.25 + 0.75 * c, gl = 0.006;
    const x0 = Math.cos(an) * R * 1.05, y0 = Math.sin(an) * R * 0.42 - 0.25;
    asap.puff(letak(lerp(x0, x, q) + gl * Math.sin(t * 1.3 + i), lerp(y0, y, q) + gl * Math.cos(t * 1.1 + i * 1.7)), r * lerp(3.0, 0.9 + 0.35 * b, q), warna, an + t * 0.15 * (a - 0.5), pudar * lerp(0.1, 0.95, q) * clamp(k * 5));
  });
}
