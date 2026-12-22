// Panel screenshot: lapisan HTML yang tajam di atas kanvas 3D, di sepertiga atas layar.
// Masuk dengan pop, zoom pelan ke bagian penting, lalu kotak sorot kuning berkedip.
import { clamp, lerp, out3, outBack, seg, smooth } from "./util.js";

/**
 * Every rectangle is [x, y, w, h] in pixels of the original screenshot.
 * crop  = part of the image the card shows when it arrives (its aspect ratio sets the card's height)
 * focus = part it slowly zooms to; marks = named yellow highlight boxes
 */
export const EVIDENCE = {
  // foto profil dan bilah status ponsel tidak pernah masuk potongan
  "01_jadwal": {
    file: "assets/data/01_jadwal_mu_vs_forest.png", crop: [0, 992, 1179, 420], focus: [14, 1000, 1150, 405],
    marks: { ke20: [62, 1250, 196, 140], waktu: [474, 1060, 230, 82] },
  },
  "02_klasemen": {
    file: "assets/data/02_klasemen_mu_20.png", crop: [0, 786, 1179, 981], focus: [0, 1110, 1062, 474],
    marks: { mu: [14, 1652, 1032, 106], palace: [14, 1408, 1032, 108], ipswich: [14, 1530, 1032, 108], menang: [676, 1652, 108, 108] },
  },
};

// Zona aman TikTok / Shorts: 150 px atas, 380 px bawah, 140 px kanan.
const CARD_W = 850, ATAS = 178, TENGAH = 490;

const el = (cls, parent, tag = "div") => {
  const e = document.createElement(tag);
  e.className = cls;
  parent.append(e);
  return e;
};

/** One card for one screenshot. `image` is the already loaded <img>. */
export function createCard(layer, id, image) {
  const cfg = EVIDENCE[id];
  const [cx, cy, cw, ch] = cfg.panel ?? cfg.crop;
  const H = Math.round((CARD_W * ch) / cw);
  const card = el("panel-card", layer);
  card.style.cssText = `width:${CARD_W}px;height:${H}px;margin:${-H / 2}px 0 0 ${-CARD_W / 2}px`;
  const win = el("panel-window", card);
  const sheet = el("panel-sheet", win);
  const pic = image.cloneNode();
  pic.alt = "";
  sheet.style.cssText = `width:${image.naturalWidth}px;height:${image.naturalHeight}px`;
  sheet.append(pic);
  const marks = Object.fromEntries(
    Object.entries(cfg.marks).map(([name, [x, y, w, h]]) => {
      const m = el("panel-mark", sheet);
      m.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
      return [name, m];
    })
  );

  return {
    card,
    /**
     * t: detik; a / b: panel masuk / hilang; marks: { nama: [mulai, selesai] }; zoom: [mulai, selesai].
     * Mengembalikan 0..1, seberapa penuh panel tampil (untuk meredupkan latar).
     */
    set(t, { a, b, marks: when = {}, zoom = [a + 0.9, a + 4], tilt = -1.2, center = [TENGAH, ATAS + H / 2] }) {
      const on = t >= a && t < b;
      card.style.display = on ? "block" : "none";
      if (!on) return 0;
      const q = seg(t, a, a + 0.5);
      const gone = seg(t, b - 0.35, b, (x) => x * x);
      const pop = outBack(q, 1.5);
      const x = center[0];
      const y = center[1] + lerp(-560, 0, outBack(q, 1.1)) + Math.sin((t - a) * 1.2) * 5 * q - gone * 1100;
      const r = lerp(tilt * 5, tilt, pop) + Math.sin((t - a) * 0.9) * 0.25;
      card.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${lerp(0.55, 1, pop).toFixed(4)})`;
      card.style.opacity = clamp(q * 4).toFixed(3);

      // slow push from the crop to the part that matters, never past the edge of the image
      const z = seg(t, zoom[0], zoom[1], smooth);
      const f = cfg.focus;
      const fw = Math.max(f[2], (f[3] * cw) / ch);
      const [fx, fy] = [f[0] + f[2] / 2, f[1] + f[3] / 2];
      const vw = lerp(cw, fw, z);
      const vh = (vw * ch) / cw;
      const vx = clamp(lerp(cx + cw / 2, fx, z) - vw / 2, 0, image.naturalWidth - vw);
      const vy = clamp(lerp(cy + ch / 2, fy, z) - vh / 2, 0, image.naturalHeight - vh);
      const k = CARD_W / vw;
      sheet.style.transform = `scale(${k.toFixed(5)}) translate(${(-vx).toFixed(3)}px,${(-vy).toFixed(3)}px)`;

      for (const name in marks) {
        const w = when[name];
        const live = w && t >= w[0] && t < (w[1] ?? b);
        marks[name].style.display = live ? "block" : "none";
        if (!live) continue;
        const n = t - w[0];
        marks[name].style.opacity = (0.86 + 0.14 * Math.cos(n * Math.PI * 2 * 1.2)).toFixed(3); // blinks, never fully off
        marks[name].style.transform = `scale(${lerp(1.25, 1, out3(clamp(n / 0.25))).toFixed(4)})`;
      }

      return q * (1 - gone);
    },
  };
}

/** muat kedua screenshot sebelum frame pertama */
export const muatGambar = async () => Object.fromEntries(await Promise.all(Object.entries(EVIDENCE).map(async ([id, c]) => {
  const i = new Image();
  i.src = c.file;
  await i.decode();
  return [id, i];
})));
