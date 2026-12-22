// Lapisan HTML di atas kanvas: label ulangan, penghitung tembakan, deretan kartu kuning.
import { clamp, lerp, out3, outBack, seg } from "./util.js";

const buat = (layer, cls, html = "") => {
  const e = document.createElement("div");
  e.className = cls;
  e.innerHTML = html;
  layer.append(e);
  return e;
};

/** label TAYANGAN ULANG selama [a, b] */
export function buatUlang(layer, [a, b]) {
  const e = buat(layer, "ulang", "<i></i>TAYANGAN ULANG"), titik = e.querySelector("i");
  return (t) => {
    e.style.display = t >= a && t < b ? "block" : "none";
    e.style.transform = `translateX(${lerp(-760, 0, outBack(seg(t, a, a + 0.3), 1)) - 900 * seg(t, b - 0.18, b) ** 2}px)`;
    titik.style.opacity = (0.6 + 0.4 * Math.cos((t - a) * 6)).toFixed(3);
  };
}

/** penghitung besar: saat = daftar detik tiap tembakan */
export function buatHitung(layer, judul, saat, [a, b]) {
  const e = buat(layer, "hitung", `${judul}<b>0</b>`), n = e.querySelector("b");
  return (t) => {
    e.style.display = t >= a && t < b ? "block" : "none";
    const k = saat.filter((s) => s <= t).length, u = k ? t - saat[k - 1] : 9, akhir = k === saat.length;
    n.textContent = k;
    n.style.transform = `scale(${(1 + (akhir ? 0.5 : 0.16) * Math.exp(-u * (akhir ? 7 : 16))).toFixed(4)})`;
    n.style.color = akhir ? "#ff2b3a" : "#ffd91a";
    n.style.webkitTextStrokeColor = akhir ? "#ffffff" : "#10131f";
    e.style.transform = `translateY(${(lerp(-560, 0, outBack(seg(t, a, a + 0.3), 1)) - 620 * seg(t, b - 0.22, b) ** 2).toFixed(1)}px)`;
  };
}

/** empat kartu kuning keluar dari titik wasit lalu berjajar rapi; saat = detik tiap kartu */
export function buatKartuKuning(layer, saat, akhir, asal = [540, 700]) {
  const K = saat.map(() => buat(layer, "kuning"));
  return (t) => K.forEach((e, i) => {
    const u = clamp((t - saat[i]) / 0.42), k = out3(u), z = seg(t, akhir - 0.25, akhir) ** 2;
    e.style.display = t >= saat[i] && t < akhir ? "block" : "none";
    const x = lerp(asal[0], 187 + i * 202, k), y = lerp(asal[1], 330, outBack(u, 1.1)) - 640 * z;
    e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(lerp(-200, (i % 2 ? 1 : -1) * 2.5, k)).toFixed(2)}deg) scale(${lerp(0.35, 1, outBack(u, 1.6)).toFixed(4)})`;
  });
}
