// Efek kartun: asap bergumpal (InstancedMesh), kilat tembakan, percikan sumbu, konfeti. Semua fungsi murni dari waktu.
import * as THREE from "three";
import { canvasTexture, clamp, rng, smooth } from "./util.js";

const o = new THREE.Object3D(), w = new THREE.Color(), KOSONG = new THREE.Matrix4().makeScale(0, 0, 0);

const gumpal = () => canvasTexture(256, 256, (g, s) => {
  const r = rng(77);
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.283, d = Math.pow(r(), 0.7) * s * 0.29, R = s * (0.07 + r() * 0.12), x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, R);
    const c = Math.floor(90 + r() * 165 * (1.1 - y / s));
    q.addColorStop(0, `rgba(${c},${c},${c},0.5)`);
    q.addColorStop(1, `rgba(${c},${c},${c},0)`);
    g.fillStyle = q;
    g.fillRect(x - R, y - R, R * 2, R * 2);
  }
}, { srgb: false });

/** asap lembut (bidang menghadap kamera); tiap frame panggil mulai(), beberapa semburan, lalu selesai() */
export function createAsap(parent, max = 420) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2));
  const letak = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), rona = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), putaran = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  g.setAttribute("letak", letak);
  g.setAttribute("rona", rona);
  g.setAttribute("putaran", putaran);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: gumpal() } },
    vertexShader: `attribute vec4 letak, rona; attribute float putaran; varying vec2 vUv, vP; varying vec4 vR;
      void main(){ vP = position.xy; float c = cos(putaran), s = sin(putaran); vUv = mat2(c, s, -s, c) * position.xy * 0.5 + 0.5; vR = rona;
        vec4 q = viewMatrix * vec4(letak.xyz, 1.0); q.xy += position.xy * letak.w * 1.55; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv, vP; varying vec4 vR;
      void main(){ vec4 a = texture2D(map, clamp(vUv, 0.0, 1.0)); float o = smoothstep(0.02, 0.75, a.a) * smoothstep(1.0, 0.45, length(vP)) * vR.a; if (o < 0.004) discard;
        float cahaya = 0.3 + 0.44 * (vP.y * 0.75 + 0.5) + 1.5 * (a.r - 0.66); gl_FragColor = vec4(vR.rgb * cahaya, o); }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 5;
  parent.add(m);
  let n = 0;
  const puff = (pos, r, warna = "#e9edf5", putar = 0, pekat = 0.85) => {
    if (n >= max || r <= 0.002 || pekat <= 0.004) return;
    w.set(warna);
    letak.setXYZW(n, pos[0], pos[1], pos[2], r);
    rona.setXYZW(n, w.r, w.g, w.b, pekat);
    putaran.setX(n++, putar);
  };
  return {
    mulai: () => (n = 0),
    puff,
    /** asap mesiu tebal: u detik sejak tembakan, dari titik p ke arah d; menggulung, melebar, lalu menipis */
    tembak(u, p, d, { k = 1, benih = 1, umur = 3.2 } = {}) {
      if (u < 0 || u > umur) return;
      const r = rng(benih * 131 + 7), h = Math.hypot(d[0], d[2]) || 1, sx = [d[2] / h, 0, -d[0] / h], up = [-d[1] * d[0] / h, h, -d[1] * d[2] / h];
      for (let i = 0; i < 90; i++) {
        const a = r() * 6.283, sb = r(), jauh = 0.25 + 3.1 * Math.pow(r(), 1.3), q = u / (umur * (0.6 + 0.4 * r())), besar = 0.13 + r() * 0.2, pusing = (r() - 0.5) * 2.5, gelap = 0.72 + 0.28 * r();
        if (q > 1) continue;
        const maju = jauh * (1 - Math.exp(-u * 6)), lebar = (0.08 + 0.3 * jauh * sb) * (1 - Math.exp(-u * 5)) + 0.16 * sb * u, c = Math.cos(a) * lebar, s = Math.sin(a) * lebar;
        const api = Math.exp(-u * 16) * (1 - jauh / 4);
        w.setRGB(gelap + 3.2 * api, gelap + 1.1 * api, gelap * 0.98 + 0.1 * api);
        const rona2 = w.clone();
        puff([0, 1, 2].map((j) => p[j] + (d[j] * maju + sx[j] * c + up[j] * s) * k + (j === 1 ? 0.22 * u * u * 0.6 * k : 0)), k * besar * (0.3 + 1.5 * (1 - Math.exp(-u * 5)) + 0.5 * u), rona2, a + pusing * u, 0.8 * (1 - smooth(clamp((q - 0.3) / 0.7))));
      }
    },
    /** asap yang terus mengepul dari satu titik (telinga, sumbu, moncong) */
    kepul(t, a, b, p, d = [0, 1, 0], { k = 1, laju = 9, umur = 0.9, benih = 3, warna = "#f2f4f8" } = {}) {
      for (let i = Math.max(0, Math.ceil((t - umur - a) * laju)); i <= (Math.min(t, b) - a) * laju; i++) {
        const u = t - a - i / laju, q = u / umur, r = rng(benih * 997 + i);
        if (u < 0 || q > 1) continue;
        const gx = (r() - 0.5) * 0.5, gz = (r() - 0.5) * 0.5;
        puff([p[0] + (d[0] + gx) * u * k, p[1] + (d[1] * u + 0.5 * u * u) * k, p[2] + (d[2] + gz) * u * k], k * 0.15 * (0.35 + 1.1 * q) * (0.7 + r() * 0.6), warna, r() * 6, 0.75 * Math.sin(Math.PI * Math.pow(q, 0.5)));
      }
    },
    selesai() {
      g.instanceCount = n;
      m.visible = n > 0;
      letak.needsUpdate = rona.needsUpdate = putaran.needsUpdate = true;
    },
  };
}

const api = () => canvasTexture(256, 256, (g, s) => {
  const r = rng(55);
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 60; i++) {
    const a = r() * 6.283, d = r() * r() * s * 0.34, R = s * (0.05 + 0.13 * r()) * (1.2 - d / s), x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, R);
    q.addColorStop(0, "rgba(255,190,95,0.34)");
    q.addColorStop(0.5, "rgba(255,105,25,0.14)");
    q.addColorStop(1, "rgba(200,40,0,0)");
    g.fillStyle = q;
    g.fillRect(x - R, y - R, R * 2, R * 2);
  }
});
let tex;

/** kilatan api moncong: lidah api sepanjang arah tembak */
export function createKilat(parent) {
  tex ??= api();
  const lidah = Array.from({ length: 6 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(3.4 - i * 0.25, 2.3 - i * 0.2, 1.3 - i * 0.14), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
    s.renderOrder = 6;
    parent.add(s);
    return s;
  });
  const l = new THREE.PointLight("#ffa04a", 0, 14, 1.7);
  parent.add(l);
  const L = 0.2;
  /** u = detik sejak tembakan, d = arah moncong */
  return (u, [x, y, z], k = 1, d = [0, 0, 0]) => {
    const on = u >= 0 && u < L, q = clamp(u / L);
    l.intensity = on ? 34 * k * (1 - q) : 0;
    l.position.set(x + d[0] * 0.5, y + d[1] * 0.5 + 0.2, z + d[2] * 0.5);
    lidah.forEach((s, i) => {
      s.visible = on;
      const j = i * 0.27 * k * (0.7 + 0.9 * q);
      s.position.set(x + d[0] * j, y + d[1] * j, z + d[2] * j);
      s.scale.setScalar(k * (1.15 - Math.abs(i - 1.5) * 0.17) * (0.75 + 0.7 * q));
      s.material.rotation = i * 1.9 + u * 4;
      s.material.opacity = (1 - q * q) * (1 - i * 0.09);
    });
  };
}

/** percikan sumbu untuk banyak meriam sekaligus: Points dengan ukuran per titik */
export function createPercik(parent, max = 700) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(max * 3), k = new Float32Array(max);
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("k", new THREE.BufferAttribute(k, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float k; varying float vK; void main(){ vK = k; vec4 q = modelViewMatrix * vec4(position, 1.0); gl_PointSize = k > 0.0 ? clamp(projectionMatrix[1][1] * 960.0 * k / -q.z, 1.0, 190.0) : 0.0; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `varying float vK; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.0); gl_FragColor = vec4(mix(vec3(9.0, 2.8, 0.45), vec3(16.0, 12.0, 6.0), a) * a, a); }`,
  }));
  m.frustumCulled = false;
  parent.add(m);
  let n = 0;
  const titik = (p, r) => { if (n < max) { pos.set(p, n * 3); k[n++] = r; } };
  return {
    mulai: () => (n = 0),
    titik,
    sumbu(t, p, benih, s = 1) {
      titik(p, s * (0.34 + 0.08 * Math.sin(t * 61 + benih * 9)));
      for (let i = 0; i < 12; i++) {
        const f = t * 3.1 + i / 12 + benih * 0.37, u = f % 1, r = rng(Math.floor(f) * 53 + i * 17 + benih * 911), a = r() * 6.283, v = 0.25 + r() * 0.5;
        titik([p[0] + Math.cos(a) * v * u * s * 0.6, p[1] + (0.45 * u - 0.75 * u * u) * s * (0.5 + r()), p[2] + Math.sin(a) * v * u * s * 0.6], s * 0.085 * (1 - u));
      }
    },
    selesai() {
      k.fill(0, n);
      g.attributes.position.needsUpdate = g.attributes.k.needsUpdate = true;
    },
  };
}

/** konfeti kertas: u detik sejak meledak dari beberapa titik */
export function createKonfeti(parent, max = 420) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.13), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), max);
  m.frustumCulled = false;
  parent.add(m);
  const W = ["#e11d2e", "#ffffff", "#ffd91a", "#e11d2e", "#f4f4f4"], r = rng(404);
  const D = Array.from({ length: max }, (_, i) => (m.setColorAt(i, w.set(W[i % 5])), [r(), r(), r(), r(), r()]));
  return (u, sumber) => {
    m.visible = u >= 0 && u < 7;
    if (!m.visible) return;
    D.forEach(([a, b, c, d, e], i) => {
      const s = sumber[i % sumber.length], f = 1 - Math.exp(-u * 2.4), an = a * 6.283;
      o.position.set(s[0] + Math.cos(an) * b * 2.6 * f + 0.2 * Math.sin(u * 3 + e * 9), Math.max(0.02, s[1] + (2 + c * 4) * f - Math.max(0, u - 0.3) * (0.7 + d * 0.5)), s[2] + Math.sin(an) * b * 2.6 * f);
      o.rotation.set(u * (4 + a * 6) + a * 9, u * (3 + b * 5), c * 6);
      o.scale.setScalar(u < 0.02 ? 0 : 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
}
