// Membuat index.html (film penuh) dan tests/uji.html (15 detik pertama) dari satu daftar suara. Pakai: node tools/buat_html.mjs
import { readFileSync, writeFileSync } from "node:fs";
const { durasi_total: TOTAL } = JSON.parse(readFileSync("scenes.json", "utf8"));
const { durasi_narasi: narasi, kata: KATA } = JSON.parse(readFileSync("captions.json", "utf8"));
// Semua efek suara (detik, berkas, durasi, volume) ditulis di sfx_cues.json; "ulang" = detik lain untuk bunyi yang sama.
const SFX = JSON.parse(readFileSync("sfx_cues.json", "utf8")).flatMap((c) => [c.detik, ...(c.ulang ?? [])].map((t) => [t, c.file, c.durasi, c.volume, `${c.adegan}: ${c.momen}`]));
// penonton_ramai (30 detik) diulang dengan sambungan halus, hanya di adegan stadion, dan berhenti sebelum BOOM
for (const [a, b] of [[0, 51.2], [53.1, 94.15], [126.45, TOTAL]]) for (let t = a; t < b - 1; t += 28) SFX.push([+t.toFixed(2), "penonton_ramai", +Math.min(29.5, b - t).toFixed(2), 0.13, "suasana stadion", [t === a ? (a ? 0.4 : 0.1) : 1.5, b - t <= 29.5 ? (b === TOTAL ? 1.5 : 0.4) : 1.5]]);
SFX.sort((a, b) => a[0] - b[0]);
// musik: turun saat narator bicara, hampir hilang di 51-53, naik lagi setelah BOOM
const BICARA = 0.26, JEDA = 0.42, SUNYI = 0.015;
const musik = (() => {
  const blok = [];
  for (const { mulai: a, selesai: b } of KATA) blok.length && a - blok.at(-1)[1] < 0.7 ? (blok.at(-1)[1] = b) : blok.push([a, b]);
  const P = [[0, blok[0][0] < 0.3 ? BICARA : JEDA]];
  for (const [i, [a, b]] of blok.entries()) {
    if (a > 0.3) P.push([a - 0.22, JEDA], [a - 0.04, BICARA]);
    P.push([b + 0.05, BICARA]);
    if ((blok[i + 1]?.[0] ?? TOTAL) - b > 0.6) P.push([b + 0.35, JEDA]);
  }
  const di = (t) => { const i = P.findIndex((p) => p[0] >= t); if (i < 1) return P.at(i)[1]; const [a, b] = [P[i - 1], P[i]]; return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]); };
  const Q = [...P.filter((p) => p[0] < 50.6 || p[0] > 53.7), [50.6, di(50.6)], [51.05, SUNYI], [53.05, SUNYI], [53.7, di(53.7)]].sort((a, b) => a[0] - b[0]);
  return { version: 1, lanes: [{ target: "volume", points: Q.map(([t, v]) => ({ t: +t.toFixed(3), v: +v.toFixed(3) })) }] };
})();
// bus akhir: kenaikan level lalu limiter, sasaran -14 LUFS dan puncak di bawah -1 dB
const BUS = { version: 1, nodes: [{ type: "gain", id: "naik", label: "Level akhir", params: { gain: 1.7 } }, { type: "limiter", id: "batas", label: "Pengaman puncak", params: { limit: -3.6 } }] };
const json = (o) => JSON.stringify(o).replaceAll('"', "&quot;");
const buat = (dur, id) => {
  const lagu = Array(20).fill(0), klip = SFX.filter(([t]) => t < dur - 0.02).map(([t, f, d, v, ket, pudar], i) => {
    d = +Math.min(d, dur - t).toFixed(3);
    let j = lagu.findIndex((z) => z <= t);
    lagu[j] = t + d;
    return `      <audio id="sfx-${String(i + 1).padStart(3, "0")}" src="audio/sfx/${f}.mp3" data-start="${t}" data-duration="${d}" data-track-index="${8 + j}" data-volume="${v}"${pudar ? ` data-fade-in="${pudar[0]}" data-fade-out="${pudar[1]}"` : ""} data-audio-group="campuran" title="${ket}"></audio>`;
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
      <audio id="narasi" src="voice.wav" data-start="0" data-duration="${Math.min(narasi, dur)}" data-track-index="5" data-volume="1" data-audio-group="campuran"></audio>
      <audio id="musik" src="audio/musik.mp3" data-start="0" data-duration="${dur}" data-track-index="6" data-volume="1" data-fade-out="1.5" data-audio-group="campuran" data-automation="${json(musik)}"></audio>
${klip.join("\n")}
      <hf-audio-group id="campuran" data-fx-chain="${json(BUS)}"></hf-audio-group>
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
if (process.argv.includes("--cek-audio")) writeFileSync("cek_audio.html", buat(TOTAL, "main").replace(/<canvas[^>]*><\/canvas>/, "").replace(/ *<script type="module".*\n/, "").replaceAll('data-fps="30"', 'data-fps="1"'));
console.log("index.html", TOTAL, "| tests/uji.html 15");
