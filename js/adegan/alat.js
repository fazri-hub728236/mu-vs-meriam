// Alat bersama untuk modul adegan: jalur kamera, panggung lokal, getaran, dan napas.
import * as THREE from "three";
import { canvasTexture, clamp, seg, smooth } from "../util.js";

/** jalur halus lewat titik [waktu, posisi, sasaran, fov] (kubik, kecepatan nol di ujung) */
export function jalur(K) {
  const n = K.length;
  const flat = K.map((k) => [...k[1], ...k[2], k[3]]);
  const slope = flat.map((v, i) => v.map((_, c) => (i === 0 || i === n - 1 ? 0 : (flat[i + 1][c] - flat[i - 1][c]) / (K[i + 1][0] - K[i - 1][0]))));
  return (t) => {
    let i = 0;
    while (i < n - 2 && t > K[i + 1][0]) i++;
    const h = K[i + 1][0] - K[i][0], u = clamp((t - K[i][0]) / h), u2 = u * u, u3 = u2 * u;
    const v = flat[i].map((a, c) => (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * h * slope[i][c] + (3 * u2 - 2 * u3) * flat[i + 1][c] + (u3 - u2) * h * slope[i + 1][c]);
    return { p: v.slice(0, 3), at: v.slice(3, 6), fov: v[6] };
  };
}

/**
 * Panggung lokal: titik nol di kaki Mas Fans, +z ke arah hadapnya, +x kanan layar.
 * Kamera, cahaya, dan benda ditulis dalam ruang ini, jadi tiap adegan bisa menghadap sisi ruangan yang berbeda.
 */
export function panggung(scene, pos, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const arah = ([x, y, z]) => [x * c + z * s, y, -x * s + z * c];
  const dunia = (p) => arah(p).map((v, i) => v + pos[i]);
  const group = new THREE.Group();
  group.position.set(...pos);
  group.rotation.y = ry;
  group.visible = false;
  scene.add(group);
  return { pos, ry, group, arah, dunia, kamera: (k) => ({ ...k, p: dunia(k.p), at: dunia(k.at) }) };
}

/** getaran kamera yang mereda setelah hantaman di t0 */
export function getar(t, t0, kuat = 0.03, reda = 7) {
  const u = t - t0;
  if (u < 0 || u > 1.2) return [0, 0, 0];
  const e = kuat * Math.exp(-u * reda);
  return [e * Math.sin(u * 71), e * Math.cos(u * 83), 0];
}

/** gerak halus yang tidak pernah berhenti: napas, kepala, lirikan kecil */
export const hidup = (t, k = 1) => ({
  dada: [0.9 * k * Math.sin(t * 2.1), 0, 0],
  kepala: [0.8 * k * Math.sin(t * 1.4), 1.3 * k * Math.sin(t * 0.9), 0],
  skala: 0.004 * k * Math.sin(t * 2.1),
  mata: [2.5 * k * Math.sin(Math.floor(t * 1.3) * 5.1), 0],
});

/** isi TV saat panel tampil: siaran buram dan redup, tidak pernah screenshot */
export const SIARAN = (t) => ({ id: "siaran", zoom: 1.12, cx: 160 + 12 * Math.sin(t * 0.8), cy: 90, on: 0.3, flicker: t });

/** hentakan teredam: 0 sebelum t0, lalu berayun dan tenang */
export const pegas = (t, t0, f = 12, reda = 5) => (t < t0 ? 0 : Math.exp(-(t - t0) * reda) * Math.sin((t - t0) * f));

/** 1 di antara a dan b, dengan tepi halus */
export const selang = (t, a, b, f = 0.25) => seg(t, a, a + f, smooth) * (1 - seg(t, b - f, b, smooth));

/** tulisan besar bergaris tepi sebagai bidang 3D */
export function tulisan(parent, teks, tinggi, { warna = "#ff2b3a", tepi = "#ffffff" } = {}) {
  const tex = canvasTexture(1024, 512, (g, w, h) => {
    g.font = "400px 'Lilita One'";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = 46;
    g.strokeStyle = tepi;
    g.strokeText(teks, w / 2, h / 2 + 16);
    g.fillStyle = warna;
    g.fillText(teks, w / 2, h / 2 + 16);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(tinggi * 2, tinggi), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, fog: false }));
  parent.add(m);
  return m;
}

/** kilau bintang empat sudut, selalu menghadap kamera */
export function kilau(parent, ukuran = 0.4) {
  const tex = canvasTexture(256, 256, (g, w) => {
    const c = w / 2;
    const r = g.createRadialGradient(c, c, 0, c, c, c * 0.5);
    r.addColorStop(0, "rgba(255,240,180,0.9)");
    r.addColorStop(1, "rgba(255,200,60,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
    g.fillStyle = "#fffbe6";
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, d = i % 2 ? 10 : c - 4;
      g.lineTo(c + Math.cos(a) * d, c + Math.sin(a) * d);
    }
    g.fill();
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false }));
  parent.add(s);
  return {
    /** u = detik sejak berkilau */
    set(u, [x, y, z]) {
      s.visible = u >= 0 && u < 0.45;
      if (!s.visible) return;
      s.position.set(x, y, z);
      s.scale.setScalar(ukuran * Math.sin(Math.PI * Math.sqrt(u / 0.45)));
      s.material.rotation = u * 2.4;
    },
  };
}

/** lengkung lemparan: a -> b dengan puncak h di atas garis lurus */
export const busur = (a, b, h, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 4 * h * k * (1 - k), a[2] + (b[2] - a[2]) * k];

/** jejak angin tipis di belakang bola */
export function jejak(D, f, t, n = 9, kuat = 0.45) {
  for (let i = 1; i < n; i++) D.asap.puff(f(t - i * 0.016), 0.09 + 0.012 * i, "#dfe6f4", i, kuat * (1 - i / n));
}

/** papan skor utuh di atas, tokoh (kalau ada) di depannya; kamera rendah merayap maju. Pusat aksi di x = 0, z = 0 */
export function papanSkor(D, t, t0, { sisi = 1, reaksi } = {}) {
  const u = t - t0;
  D.stadion.set(t, { heboh: 0.55, reaksi });
  D.stadion.fokus([0, 0, 0], { rad: 5, arah: 0 });
  const cx = sisi * (0.3 - 0.12 * u);
  D.stage.aim([cx, 0.55, 6.6 - 0.35 * u], [cx * 0.9, 0.95, 0], { fov: 39, turun: 0.3, roll: sisi * 0.035 * Math.exp(-u * 5) });
  return { focus: 6.2 - 0.35 * u, range: 4, lembut: 60, bloom: 0.5 };
}

/** kamera dalam ruang Mas Fans: [kanan, atas, depan] dari kursinya */
export const diTribun = (D) => {
  const [x, y, z] = D.tempat.pos, s = Math.sin(D.tempat.ry), c = Math.cos(D.tempat.ry);
  return ([a, b, d]) => [x + c * a + s * d, y + b, z - s * a + c * d];
};
