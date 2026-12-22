# MU vs 11 Meriam

Video komedi kartun 3D vertikal (1080x1920, 30 fps, 143,9 detik) dengan HyperFrames dan Three.js.

- `index.html` film penuh; `tests/uji.html` 15 detik pertama; `tests/stadion.html` stadion dari atas dan dari luar.
- `js/dunia.js` isi dunia, `js/stadion.js` stadion, `js/meriam.js` meriam, `js/pemain.js` pemain, `js/adegan/` adegan.
- `captions.json` dan `scenes.json` dibuat oleh `tools/buat_sinkron.py`; `index.html` dan `tests/uji.html` oleh `node tools/buat_html.mjs`.
- Semua gerak digambar hanya dari waktu `hf-seek`, jadi hasil render selalu sama.

Status: adegan 1 sampai 12 dan audio selesai. Video final sudah dirender (143,9 dtk, tidak ikut di repo) dengan `NODE_OPTIONS="--require ./tools/render_cepat.cjs" npx hyperframes@0.10.42 render . --browser-gpu -w 1 -q delivery`. Efek suara diatur di `sfx_cues.json`, lalu jalankan `node tools/buat_html.mjs`.

## Aturan meriam (menggantikan deskripsi meriam di peta_adegan.txt)

Meriam lapangan kuno sungguhan: tanpa wajah, aksesori, cat, atau tulisan. Meriam selalu diam dan dingin; yang boleh bergerak hanya laras naik-turun, roda, sumbu, api, asap, dan hentakan mundur. Lucunya dari reaksi pemain MU dan Mas Fans.

- Adegan 1: 11 meriam diam berjejer, kamera pelan dan megah.
- Adegan 3: umpan silang membentur moncong meriam yang diam, bunyi "dung", memantul masuk gawang.
- Adegan 6: satu meriam lebih besar melintang di mulut gawang, diam total; semua bola memantul dari laras dan rodanya.
- Adegan 7: pemain MU marah-marah ke meriam yang diam.
- Adegan 8: semua meriam mengarah ke langit dan menembak bergantian; asapnya membentuk "JURU KUNCI".
- Adegan 12: satu meriam menembakkan konfeti.

Still uji meriam: `tests/meriam.html`.

Tidak ikut di repo: `voice.wav`, tangkapan layar di `assets/data/`, dan hasil render.

Lint: `npx hyperframes@0.10.42 lint .`
