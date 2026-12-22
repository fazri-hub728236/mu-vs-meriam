// Menyatukan film: memuat aset, membangun dunia sekali, lalu menggambar HANYA saat hf-seek (tanpa requestAnimationFrame).
import { createStage } from "./stage.js";
import { loadMasFans } from "./masfans.js";
import { createDunia } from "./dunia.js";
import { ADEGAN } from "./data.js";
import { buatCaption } from "./caption.js";
import { buatBerita, buatJudul } from "./berita.js";
import * as a1 from "./adegan/a1.js";
import * as a2 from "./adegan/a2.js";

const BERITA = [
  [0, "LANGSUNG", "MU TANTANG 11 MERIAM"],
  [a1.T1.kaki, "LANGSUNG", "LAWAN TAK PUNYA KAKI"],
  [a1.T1.gampang, "LANGSUNG", "MU: HARUSNYA GAMPANG"],
  [a1.T1.tunggu, "LANGSUNG", "SUMBU SUDAH MENYALA"],
  [a2.T2.mulai, "MENIT 1", "MU PEMANASAN DULU"],
  [a2.T2.meriam, "MENIT 7", "MERIAM LANGSUNG NEMBAK"],
  [a2.T2.skor + 0.25, "MENIT 7", "MERIAM 1-0 MU"],
];

/** adegan 3-12 dikerjakan di prompt berikutnya; sementara meriam diam di stadion */
function sementara(D) {
  return (t) => {
    const s = 0.12 * Math.sin(t * 0.08);
    D.stadion.set(t, { heboh: 0.4 });
    D.stadion.fokus([0, 0, 0], { rad: 10 });
    D.stadion.skor.set(a2.SKOR(a2.T2.akhir));
    D.meriam.forEach((m, i) => D.pasangMeriam(m, { pos: [((i % 4) - 1.5) * 2.4, 0, -Math.floor(i / 4) * 3.6]}));
    D.stage.aim([Math.sin(s) * 14, 2.6, Math.cos(s) * 14], [0, 1.6, 0], { fov: 42 });
    return { focus: 14, range: 8, lembut: 20 };
  };
}

window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
let gambar = null, waktu = 0;
window.addEventListener("hf-seek", (e) => ((waktu = e.detail.time), gambar?.(waktu)));
const siap = (async () => {
  await Promise.all([loadMasFans(), document.fonts.load("40px 'Lilita One'"), document.fonts.load("40px 'Inter Bold'")]);
  const $ = (id) => document.getElementById(id), stage = createStage($("c3d")), D = createDunia(stage);
  const adegan = [a1.buat(D), a2.buat(D), sementara(D)];
  const berita = buatBerita($("berita"), BERITA, { masuk: 0.35, keluar: ADEGAN[1][1] }), judul = buatJudul($("judul"), a1.JUDUL), caption = buatCaption($("caption"));
  gambar = (t) => {
    D.bersih();
    D.stadion.skor.set({});
    const fx = adegan[t < ADEGAN[0][1] ? 0 : t < ADEGAN[1][1] ? 1 : 2](t);
    D.asap.selesai();
    D.percik.selesai();
    stage.draw(fx);
    berita(t);
    judul(t);
    caption(t);
  };
  gambar(waktu);
})();
window.__hf.buildReady.film = siap;
siap.catch((e) => console.error(e.stack || e));
