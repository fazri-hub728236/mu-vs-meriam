// Properti kecil: syal, balon COMEBACK, kartu wasit, rambut acak-acakan.
import * as THREE from "three";
import { canvasTexture, clamp, mesh, rng, std } from "./util.js";

const v = new THREE.Vector3();
/** posisi tangan di dunia; s = "L" | "R" */
export const tangan = (rig, s) => (rig.bones[`tangan.${s}`].updateWorldMatrix(true, false), rig.bones[`tangan.${s}`].localToWorld(v.set(0, 0, 0)).toArray());

/** syal merah polos terbentang di antara dua titik */
export function createSyal(parent, n = 20) {
  const g = new THREE.PlaneGeometry(1, 1, n, 2), m = mesh(g, std("#d10f1e", 0.85, { side: THREE.DoubleSide }), parent);
  m.frustumCulled = false;
  const p = g.attributes.position;
  return {
    m,
    set(t, a, b, { lebar = 0.17, ujung = 0.3, lendut = 0.06, dorong = [0, 0, 0] } = {}) {
      m.visible = true;
      for (let j = 0; j <= 2; j++) for (let i = 0; i <= n; i++) {
        const q = (i / n) * 1.5 - 0.25, k = clamp(q), luar = q < 0 ? -q : q > 1 ? q - 1 : 0, gl = Math.sin(q * 9 + t * 10) * 0.025;
        const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k - lendut * 4 * k * (1 - k) - luar * 4 * ujung, z = a[2] + (b[2] - a[2]) * k + gl * (1 + luar * 5);
        const s = Math.sign(q - 0.5) * luar * 0.25, bl = Math.sqrt(4 * k * (1 - k)); // dorong: bagian tengah lewat di belakang kepala
        p.setXYZ(j * (n + 1) + i, x + dorong[0] * bl + (b[0] - a[0]) * s + (luar > 0 ? (j - 1) * lebar * 0.4 * (b[0] - a[0] > 0 ? 1 : -1) * Math.sign(q - 0.5) : 0), y + (luar > 0 ? 0.3 : 1) * (1 - j) * lebar * 0.5 + dorong[1] * bl, z + dorong[2] * bl);
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}

/** balon berisi tulisan COMEBACK, talinya dipegang di titik tangan */
export function createBalon(parent) {
  const g = new THREE.Group();
  g.visible = false;
  parent.add(g);
  const tex = canvasTexture(2048, 1024, (c, w, h) => {
    c.fillStyle = "#ffd21c";
    c.fillRect(0, 0, w, h);
    c.font = "168px 'Lilita One'";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = 34;
    c.strokeStyle = "#ffffff";
    c.fillStyle = "#c20d1a";
    c.save();
    c.translate(w * 0.25, h * 0.5);
    c.scale(0.76, 1.2);
    c.strokeText("COMEBACK", 0, 0);
    c.fillText("COMEBACK", 0, 0);
    c.restore();
  });
  const b = new THREE.Group();
  g.add(b);
  mesh(new THREE.SphereGeometry(0.5, 48, 32).scale(1.18, 0.98, 1), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }), b, { pos: [0, 0.5, 0] });
  mesh(new THREE.ConeGeometry(0.06, 0.09, 16), std("#e8b800", 0.4), b, { pos: [0, -0.01, 0] });
  const tali = mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6).translate(0, 0.5, 0), std("#f4f1ea", 0.7), g);
  const sisa = new THREE.Group(); // karet lemas yang tersisa di ujung tali
  for (const [x, r, s] of [[-0.05, 0.5, 1], [0.05, -0.6, 0.8], [0, 0.1, 1.2]]) mesh(new THREE.SphereGeometry(0.07, 14, 10).scale(0.45 * s, 1.3 * s, 0.25), std("#ffd21c", 0.4), sisa, { pos: [x, -0.07, 0], rot: [0, 0, r] });
  g.add(sisa);
  const N = 26, r = rng(77), D = Array.from({ length: N }, () => [r() * 6.28, r() * 2 - 1, r(), r()]), o = new THREE.Object3D();
  const keping = new THREE.InstancedMesh(new THREE.CircleGeometry(0.11, 5), std("#ffd21c", 0.4, { side: THREE.DoubleSide }), N);
  keping.frustumCulled = false;
  g.add(keping);
  return {
    g,
    /** pegang: titik tangan; atas: titik simpul balon; ry: arah tulisan; pecah: detik sejak meletus (<0 = utuh) */
    set(t, pegang, atas, { ry = 0, besar = 1, pecah = -1 } = {}) {
      g.visible = true;
      const utuh = pecah < 0, jatuh = clamp(pecah / 0.45), ujung = utuh ? atas : [pegang[0] + (atas[0] - pegang[0]) * (1 - jatuh) + 0.1 * jatuh, pegang[1] + (atas[1] - pegang[1]) * (1 - jatuh) - 0.34 * jatuh * jatuh, pegang[2] + (atas[2] - pegang[2]) * (1 - jatuh)];
      b.visible = utuh;
      sisa.visible = !utuh;
      b.position.set(...atas);
      b.rotation.set(0, ry, 0.07 * Math.sin(t * 2.3), "YXZ");
      b.scale.set(besar, besar, besar);
      sisa.position.set(...ujung);
      sisa.rotation.set(0, ry, 0.12 * Math.sin(t * 5) * Math.exp(-Math.max(0, pecah)));
      tali.position.set(...pegang);
      v.set(...ujung).sub(tali.position);
      tali.scale.set(1, Math.max(0.01, v.length()), 1);
      tali.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
      keping.visible = pecah >= 0 && pecah < 1.6;
      if (keping.visible) {
        const f = 1 - Math.exp(-pecah * 7);
        D.forEach(([a, h, c, e], i) => {
          const q = Math.sqrt(1 - h * h), R = 0.4 + (0.6 + c) * f;
          o.position.set(atas[0] + Math.cos(a) * q * R, atas[1] + 0.5 * besar + h * R - 1.6 * pecah * pecah, atas[2] + Math.sin(a) * q * R);
          o.rotation.set(a + pecah * 9 * e, a * 2 + pecah * 7, 0);
          o.scale.setScalar(0.5 + 0.8 * e);
          o.updateMatrix();
          keping.setMatrixAt(i, o.matrix);
        });
        keping.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

/** kartu kuning di tangan kanan wasit */
export function createKartu(p) {
  const g = new THREE.Group();
  p.bones["tangan.R"].add(g);
  g.position.set(0, -0.03, 0.1);
  mesh(new THREE.BoxGeometry(0.15, 0.21, 0.01), std("#ffd60a", 0.35, { emissive: "#7a5a00", emissiveIntensity: 0.6 }), g, { pos: [0, 0.09, 0] });
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  /** tegak menghadap arah ry di dunia */
  g.hadap = (ry) => (p.luar.updateWorldMatrix(true, true), g.quaternion.copy(p.bones["tangan.R"].getWorldQuaternion(q).invert()).multiply(new THREE.Quaternion().setFromEuler(e.set(0, ry, -0.08, "YXZ"))));
  return g;
}

/** jambul acak-acakan: helai runcing yang mencuat dari kulit kepala */
export function rambutAcak(rig, benih, n = 150) {
  const dasar = rig.part["dasar rambut"] ?? rig.part["rambut"], P = dasar.geometry.attributes.position, r = rng(benih * 97);
  const g = new THREE.ConeGeometry(0.026, 0.2, 7).translate(0, 0.07, 0), m = new THREE.InstancedMesh(g, rig.M.rambut, n), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), c = new THREE.Vector3(0, 0.02, 0.26);
  let i = 0;
  for (let coba = 0; i < n && coba < n * 60; coba++) {
    const k = Math.floor(r() * P.count);
    o.position.set(P.getX(k), P.getY(k), P.getZ(k));
    if (o.position.z < 0.33) continue;
    d.copy(o.position).sub(c).normalize().add(new THREE.Vector3((r() - 0.5) * 1.3, (r() - 0.5) * 1.1, r() * 0.5)).normalize();
    o.quaternion.setFromUnitVectors(up, d);
    o.scale.set(1 + r() * 0.7, 0.6 + r() * 1.05, 1 + r() * 0.7);
    o.updateMatrix();
    m.setMatrixAt(i++, o.matrix);
  }
  m.count = i;
  m.position.copy(dasar.position);
  m.castShadow = true;
  m.frustumCulled = m.visible = false;
  rig.bones.kepala.add(m);
  return m;
}
