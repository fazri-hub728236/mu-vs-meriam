// Bayangan lembut ke tiga arah di rumput, seperti di bawah lampu sorot stadion yang mengelilingi lapangan.
import * as THREE from "three";
import { canvasTexture, clamp } from "./util.js";

const ARAH = [0.35, 2.5, 4.45];
export function createBayang(parent, max = 160) {
  const tex = canvasTexture(128, 128, (g, w) => {
    const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(0,0,0,${Math.pow(Math.cos((i / 8) * Math.PI * 0.5), 2)})`);
    g.fillStyle = q;
    g.fillRect(0, 0, w, w);
  });
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: tex, color: "#02060a", transparent: true, opacity: 0.4, depthWrite: false }), max), o = new THREE.Object3D();
  m.frustumCulled = false;
  m.renderOrder = 1;
  parent.add(m);
  let n = 0;
  const taruh = (x, z, ry, l, p) => {
    if (n >= max) return;
    o.position.set(x, 0.036 + n * 0.00005, z);
    o.rotation.set(0, ry, 0);
    o.scale.set(l, 1, p);
    o.updateMatrix();
    m.setMatrixAt(n++, o.matrix);
  };
  const pancar = (x, z, l, p, jarak) => ARAH.forEach((a) => taruh(x + Math.sin(a) * jarak, z + Math.cos(a) * jarak, a, l, p));
  return {
    mulai: () => (n = 0),
    orang([x, y, z], lompat = 0) {
      if (y > 1.2) return;
      const k = 1 / (1 + 1.2 * clamp(y + lompat, 0, 2));
      taruh(x, z, 0, 0.85 * k, 0.7 * k);
      pancar(x, z, 0.62 * k, 1.75, 0.68 + y + lompat);
    },
    meriam([x, , z], ry, s) {
      taruh(x - Math.sin(ry) * 0.35 * s, z - Math.cos(ry) * 0.35 * s, ry, 1.9 * s, 3.9 * s);
      ARAH.forEach((a) => taruh(x + Math.sin(a) * 0.7 * s, z + Math.cos(a) * 0.7 * s, ry, 1.8 * s, 3 * s));
    },
    selesai() {
      m.count = n;
      m.visible = n > 0;
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
