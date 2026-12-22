// Menyatukan film: memuat aset, membangun dunia sekali, lalu menggambar HANYA saat hf-seek (tanpa requestAnimationFrame).
import { createStage } from "./stage.js";
import { loadMasFans } from "./masfans.js";
import { createDunia } from "./dunia.js";
import { ADEGAN } from "./data.js";
import { buatCaption } from "./caption.js";
import { buatBerita, buatJudul } from "./berita.js";
import * as a1 from "./adegan/a1.js";
import * as a2 from "./adegan/a2.js";
import * as a3 from "./adegan/a3.js";
import * as a4 from "./adegan/a4.js";
import * as a5 from "./adegan/a5.js";
import * as a6 from "./adegan/a6.js";
import * as a7 from "./adegan/a7.js";
import { buatHitung, buatKartuKuning, buatUlang } from "./lapisan.js";
import { skorPada } from "./skor.js";

const BERITA = [
  [0, "LANGSUNG", "MU TANTANG 11 MERIAM"],
  [a1.T1.kaki, "LANGSUNG", "LAWAN TAK PUNYA KAKI"],
  [a1.T1.gampang, "LANGSUNG", "MU: HARUSNYA GAMPANG"],
  [a1.T1.tunggu, "LANGSUNG", "SUMBU SUDAH MENYALA"],
  [a2.T2.mulai, "MENIT 1", "MU PEMANASAN DULU"],
  [a2.T2.meriam, "MENIT 7", "MERIAM LANGSUNG NEMBAK"],
  [a2.T2.skor + 0.25, "MENIT 7", "MERIAM 1-0 MU"],
  [a3.T3.mulai, "MENIT 32", "UMPAN SILANG UNTUK MERIAM"],
  [a3.T3.kena, "MENIT 32", "GOL SUNDULAN MONCONG"],
  [a3.T3.skor, "MENIT 32", "MERIAM 2-0 MU"],
  [a3.T3.bek, "MENIT 32", "BEK MU CARI PENJELASAN"],
  [a4.T4.mulai, "MENIT 45+4", "MU DAPAT PENALTI"],
  [a4.T4.skor, "MENIT 45+4", "MERIAM 2-1 MU"],
  [a4.T4.fans, "JEDA", "FANS MU MULAI PERCAYA DIRI"],
  [a5.T5.mulai, "MENIT 49", "SUMBU KEMBALI MENYALA"],
  [a5.T5.skor, "MENIT 49", "MERIAM 3-1 MU"],
  [a5.T5.fans, "MENIT 50", "HARAPAN FANS MU MELETUS"],
  [a6.T6.mulai, "MENIT 53", "MU BALAS LEWAT SUNDULAN"],
  [a6.T6.skor, "MENIT 53", "MERIAM 3-2 MU"],
  [a6.T6.serang, "MENIT 71", "MU KURUNG PERTAHANAN MERIAM"],
  [a6.T6.kiper, "MENIT 78", "KIPER MERIAM TETAP TENANG"],
  [a6.T6.gelinding, "MENIT 78", "BOLA IKUT KELELAHAN"],
  [a7.T7.mulai, "MENIT 84", "PEMAIN MU PROTES KE MERIAM"],
  [a7.T7.wasit, "MENIT 84", "MU BOROS KARTU KUNING"],
  [a7.T7.hening, "MENIT 88", "MERIAM TIDAK BERKOMENTAR"],
  [a7.T7.bruno, "MENIT 88", "PEMAIN MU MELEDAK DULUAN"],
];

/** adegan 3-12 dikerjakan di prompt berikutnya; sementara meriam diam di stadion */
function sementara(D) {
  return (t) => {
    const s = 0.12 * Math.sin(t * 0.08);
    D.stadion.set(t, { heboh: 0.4 });
    D.stadion.fokus([0, 0, 0], { rad: 10 });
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
  const adegan = [a1, a2, a3, a4, a5, a6, a7].map((a) => a.buat(D)), sisa = sementara(D);
  const berita = buatBerita($("berita"), BERITA, { masuk: 0.35, keluar: ADEGAN[6][1] }), judul = buatJudul($("judul"), a1.JUDUL), caption = buatCaption($("caption"));
  const lapisan = [buatUlang($("judul"), [a3.T3.ulang, a3.T3.ulangAkhir]), buatHitung($("judul"), "TEMBAKAN MU", a6.TEMBAK, [a6.T6.serang + 0.1, a6.T6.kiper]), buatKartuKuning($("judul"), a7.T7.kartu, a7.T7.hening)];
  gambar = (t) => {
    D.bersih();
    D.stadion.skor.set(skorPada(t));
    const fx = (adegan[ADEGAN.findIndex(([, z]) => t < z)] ?? sisa)(t);
    D.asap.selesai();
    D.percik.selesai();
    stage.draw(fx);
    berita(t);
    judul(t);
    for (const f of lapisan) f(t);
    caption(t);
  };
  gambar(waktu);
})();
window.__hf.buildReady.film = siap;
siap.catch((e) => console.error(e.stack || e));
