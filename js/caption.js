// Caption kata per kata dari captions.json (ejaan naskah.txt): 2-4 kata sebaris, kata yang diucapkan kuning dan membesar.
import { BARIS, KATA } from "./data.js";
import { clamp, outBack, seg } from "./util.js";

const LEBAR = 860, TINGGI = 1240; // tepat di atas bingkai berita

export function buatCaption(layer) {
  const baris = BARIS.map((b, i) => {
    const el = document.createElement("div");
    el.className = "baris";
    const span = b.map((k) => {
      const s = document.createElement("span");
      s.textContent = KATA[k][0].replace(/["\u201c\u201d]/g, "");
      el.append(s);
      return s;
    });
    layer.append(el);
    el.style.display = "block";
    const skala = Math.min(1, LEBAR / el.offsetWidth);
    el.style.display = "none";
    const lanjut = BARIS[i + 1] ? KATA[BARIS[i + 1][0]][1] : Infinity;
    return { el, span, skala, saat: b.map((k) => KATA[k][1]), a: KATA[b[0]][1], z: Math.min(lanjut, KATA[b.at(-1)][2] + 0.45) };
  });
  return (t) => {
    for (const b of baris) {
      const tampil = t >= b.a - 1e-4 && t < b.z - 1e-4;
      b.el.style.display = tampil ? "block" : "none";
      if (!tampil) continue;
      b.el.style.transform = `translate(-50%, -50%) translateY(${TINGGI}px) scale(${(b.skala * (0.82 + 0.18 * outBack(seg(t, b.a - 0.04, b.a + 0.14), 1.6))).toFixed(4)})`;
      let aktif = 0;
      b.saat.forEach((s, i) => t >= s - 1e-4 && (aktif = i));
      b.span.forEach((s, i) => {
        const q = i === aktif ? clamp((t - b.saat[i]) / 0.14) : 0;
        s.style.color = i === aktif ? "#ffd91a" : "#fff";
        s.style.transform = `scale(${(1 + 0.1 * (q > 0 ? outBack(q, 2.6) : 0)).toFixed(4)})`;
      });
    }
  };
}
