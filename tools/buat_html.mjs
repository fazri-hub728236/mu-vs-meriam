// Membuat index.html (film penuh) dan tests/uji.html (15 detik pertama) dari satu daftar suara. Pakai: node tools/buat_html.mjs
import { readFileSync, writeFileSync } from "node:fs";
const { durasi_total: TOTAL } = JSON.parse(readFileSync("scenes.json", "utf8"));
const narasi = JSON.parse(readFileSync("captions.json", "utf8")).durasi_narasi;
// [detik, berkas, durasi, volume, keterangan]; waktu mengikuti js/adegan/a1.js dan a2.js
const SFX = [
  [0, "penonton_ramai", 26.4, 0.07, "suasana stadion"],
  [0.12, "impact", 1.3, 0.2, "1: judul MU"], [1.38, "whoosh", 0.6, 0.35, "1: masuk stadion"], [1.84, "impact", 1.3, 0.3, "1: judul 11 MERIAM"],
  [3.3, "whoosh", 0.6, 0.25, "1: judul keluar"], [8.7, "ding", 1.2, 0.14, "1: Bruno berkedip"],
  [9.4, "sorakan_gol", 1.2, 0.12, "1: Mas Fans melompat"], [10.45, "sumbu", 1.2, 0.4, "1: sumbu"], [11.55, "sumbu", 1.1, 0.4, "1: sumbu"],
  [12.66, "peluit_kickoff", 1.1, 0.5, "2: kick-off"], [16.72, "tick", 0.03, 0.8, "2: jepret selfie"], [17.45, "sumbu", 1.2, 0.35, "2: sumbu"], [18.86, "meriam", 2.5, 0.6, "2: DOR"],
  [19.24, "whoosh", 0.6, 0.45, "2: bola melesat"], [19.72, "impact", 1.3, 0.4, "2: kiper terseret"], [19.8, "sorakan_gol", 5, 0.2, "2: gol"], [21.25, "ding", 1.2, 0.3, "2: papan skor"],
];
const buat = (dur, id) => {
  const lagu = Array(20).fill(0), klip = SFX.filter(([t]) => t < dur - 0.02).map(([t, f, d, v, ket], i) => {
    d = +Math.min(d, dur - t).toFixed(3);
    let j = lagu.findIndex((z) => z <= t);
    lagu[j] = t + d;
    return `      <audio id="sfx-${String(i + 1).padStart(3, "0")}" src="audio/sfx/${f}.mp3" data-start="${t}" data-duration="${d}" data-track-index="${8 + j}" data-volume="${v}" title="${ket}"></audio>`;
  });
  const lapis = (id, tr, isi = "", extra = "") => `      <div id="${id}" class="clip" data-start="0" data-duration="${dur}" data-track-index="${tr}"${extra}>${isi}</div>`;
  const bebas = " data-layout-allow-overflow data-layout-allow-overlap";
  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <title>MU vs 11 Meriam</title>
    <link rel="stylesheet" href="css/film.css" />
    <script src="lib/gsap.min.js"></script>
    <script type="importmap">
      { "imports": { "three": "./lib/three/three.module.js", "three/addons/": "./lib/three/addons/" } }
    </script>
  </head>
  <body>
    <div id="root" data-composition-id="${id}" data-start="0" data-duration="${dur}" data-width="1080" data-height="1920" data-fps="30">
${lapis("world", 0, '<canvas id="c3d" width="1080" height="1920"></canvas>')}
${lapis("panel", 1, "", bebas)}
${lapis("berita", 2, "", bebas)}
${lapis("judul", 3, "", bebas)}
${lapis("caption", 4, "", ' data-track-kind="captions"' + bebas)}
      <audio id="narasi" src="voice.wav" data-start="0" data-duration="${Math.min(narasi, dur)}" data-track-index="5" data-volume="1"></audio>
      <audio id="musik" src="audio/musik.mp3" data-start="0" data-duration="${dur}" data-track-index="6" data-volume="0.13"></audio>
${klip.join("\n")}
    </div>
    <script>
      // Semua gerak digambar dari waktu hf-seek di js/film.js; timeline kosong ini hanya membawa durasi.
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
      tl.to({}, { duration: ${dur} }, 0);
      window.__timelines["${id}"] = tl;
    </script>
    <script type="module" src="js/film.js"></script>
  </body>
</html>
`;
};
writeFileSync("index.html", buat(TOTAL, "main"));
writeFileSync("tests/uji.html", buat(15, "uji-15-detik"));
console.log("index.html", TOTAL, "| tests/uji.html 15");
