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
import * as a8 from "./adegan/a8.js";
import * as a9 from "./adegan/a9.js";
import * as a10 from "./adegan/a10.js";
import * as a11 from "./adegan/a11.js";
import * as a12 from "./adegan/a12.js";
import { muatGambar } from "./evidence.js";
import { buatFollow, buatKomentar, buatNggak, buatHitung, buatKartuKuning, buatUlang } from "./lapisan.js";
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
  [a8.T8.mulai, "MENIT 90+6", "PELUIT PANJANG BERBUNYI"],
  [a8.T8.skor, "SELESAI", "MERIAM 3-2 MU"],
  [a8.T8.barisan, "SELESAI", "MERIAM RAYAKAN KEMENANGAN"],
  [a8.T8.kumpul, "SELESAI", "ASAPNYA MEMBENTUK TULISAN"],
  [a9.T9.mulai, "KLASEMEN", "MU PERINGKAT DUA PULUH"],
  [a9.T9.menang, "KLASEMEN", "16 LAGA, 2 KALI MENANG"],
  [a9.T9.ipswich, "KLASEMEN", "IPSWICH DAN PALACE DI ATAS MU"],
  [a9.T9.tangga, "KLASEMEN", "TETANGGA MELAMBAI DARI ATAS"],
  [a10.T10.mulai, "SOROTAN", "BRUNO DUA GOL, MU TETAP KALAH"],
  [a10.T10.kantor, "SOROTAN", "KARYAWAN PALING RAJIN"],
  [a10.T10.bangkrut, "SOROTAN", "KANTORNYA MAU BANGKRUT"],
  [a11.T11.mulai, "LAGA LANJUT", "MU VS NOTTINGHAM FOREST"],
  [a11.T11.hutan, "LAGA LANJUT", "HABIS MERIAM, SEKARANG HUTAN"],
  [a11.T11.doa, "LAGA LANJUT", "FANS MU MULAI BERDOA"],
  [a11.T11.sesat, "LAGA LANJUT", "SEMOGA TIDAK TERSESAT"],
  [a12.T12.mulai, "PENUTUP", "APAKAH MERIAM MASUK TIM?"],
  [a12.T12.nggak, "PENUTUP", "JAWABANNYA: NGGAK"],
  [a12.T12.tanya, "PENUTUP", "TULIS TEBAKANMU DI KOMENTAR"],
  [a12.T12.pohon, "PENUTUP", "CALON LAWAN: POHON"],
];

window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
let gambar = null, waktu = 0;
window.addEventListener("hf-seek", (e) => ((waktu = e.detail.time), gambar?.(waktu)));
const siap = (async () => {
  await Promise.all([loadMasFans(), document.fonts.load("40px 'Lilita One'"), document.fonts.load("40px 'Inter Bold'")]);
  const gbr = await muatGambar();
  const $ = (id) => document.getElementById(id), stage = createStage($("c3d")), D = createDunia(stage);
  D.panel = []; // kartu screenshot dari adegan 9 dan 11
  const adegan = [a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11, a12].map((a) => a.buat(D, { panel: $("panel"), gbr }));
  const berita = buatBerita($("berita"), BERITA, { masuk: 0.35, keluar: a12.T12.follow - 0.3 }), judul = buatJudul($("judul"), a1.JUDUL), caption = buatCaption($("caption"));
  const lapisan = [buatUlang($("judul"), [a3.T3.ulang, a3.T3.ulangAkhir]), buatHitung($("judul"), "TEMBAKAN MU", a6.TEMBAK, [a6.T6.serang + 0.1, a6.T6.kiper]), buatKartuKuning($("judul"), a7.T7.kartu, a7.T7.hening), buatNggak($("judul"), a12.T12.nggak, a12.T12.tanya), buatKomentar($("judul"), a12.T12), buatFollow($("judul"), a12.T12.follow)];
  gambar = (t) => {
    D.bersih();
    D.stadion.skor.set(skorPada(t));
    const fx = (adegan[ADEGAN.findIndex(([, z]) => t < z)] ?? adegan.at(-1))(t);
    D.asap.selesai();
    D.percik.selesai();
    D.kembang.selesai();
    D.asapTulis.selesai();
    stage.draw(fx);
    berita(t);
    judul(t);
    for (const f of [...D.panel, ...lapisan]) f(t);
    $("caption").style.display = t < a12.T12.follow ? "block" : "none";
    caption(t);
  };
  gambar(waktu);
})();
window.__hf.buildReady.film = siap;
siap.catch((e) => console.error(e.stack || e));
