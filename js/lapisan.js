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

/** NGGAK. dengan hentakan */
export function buatNggak(layer, a, b) {
  const e = buat(layer, "nggak", "NGGAK.");
  return (t) => {
    e.style.display = t >= a && t < b ? "block" : "none";
    const u = t - a, k = outBack(clamp(u / 0.22), 1.4), g = u > 0.1 ? 20 * Math.exp(-(u - 0.1) * 9) : 0, z = seg(t, b - 0.16, b) ** 2;
    e.style.transform = `translate(${(g * Math.sin(u * 95)).toFixed(1)}px,${(g * Math.cos(u * 81) - 1100 * z).toFixed(1)}px) rotate(${(-4 + 0.6 * Math.sin(t * 2)).toFixed(2)}deg) scale(${lerp(3, 1, k).toFixed(4)})`;
    e.style.opacity = clamp(u * 12).toFixed(3);
  };
}

/** gelembung komentar kosong dan pertanyaan penutup */
export function buatKomentar(layer, T) {
  const judul = buat(layer, "tebak", "<span>MINGGU DEPAN</span><br><span>KALAH LAWAN</span> <span class=\"apa\">APA?</span>"), kata = [...judul.querySelectorAll("span")];
  const G = [[60, 490, 520, -3], [450, 612, 500, 2.5], [60, 740, 440, 2], [500, 862, 440, -2.5], [80, 985, 500, -1.5]].map(([x, y, w, r], i) => {
    const e = buat(layer, `komentar${i % 2 ? " kanan" : ""}`, `<i></i><u></u><u style="width:${46 + ((i * 23) % 30)}%"></u><b>?</b>`);
    e.style.cssText = `left:${x}px;top:${y}px;width:${w}px`;
    return { e, r, s: T.gelembung[i] };
  });
  const z0 = T.pohon;
  return (t) => {
    const on = t >= T.tanya && t < z0, z = seg(t, z0 - 0.2, z0) ** 2;
    judul.style.display = on ? "block" : "none";
    judul.style.transform = `translateY(${(-700 * z).toFixed(1)}px)`;
    kata.forEach((k, i) => (k.style.transform = `scale(${outBack(seg(t, T.kata[i], T.kata[i] + 0.25), 1.8).toFixed(4)})`));
    G.forEach(({ e, r, s }, i) => {
      e.style.display = on && t >= s ? "block" : "none";
      const u = t - s;
      e.style.transform = `translate(${((i % 2 ? 1 : -1) * 1100 * z).toFixed(1)}px,${(7 * Math.sin(t * 2 + i * 1.7)).toFixed(1)}px) rotate(${(r + Math.sin(t * 1.6 + i)).toFixed(2)}deg) scale(${outBack(clamp(u / 0.28), 2).toFixed(4)})`;
      e.lastChild.style.transform = `scale(${(1 + 0.12 * Math.sin(t * 6 + i)).toFixed(3)})`;
    });
  };
}

/** kartu FOLLOW di tengah layar, tetap ada sampai film selesai */
export function buatFollow(layer, a) {
  const e = buat(layer, "follow", "<em>FOLLOW</em><strong>OFFSIDE</strong><strong class=\"kecil\">TIAP HARI</strong>"), tombol = e.firstChild;
  return (t) => {
    e.style.display = t >= a ? "block" : "none";
    const u = t - a, k = outBack(clamp(u / 0.38), 1.5);
    e.style.transform = `translateY(${(lerp(900, 0, k) + 6 * Math.sin(u * 1.8)).toFixed(1)}px) rotate(${(lerp(-9, 0, k) + 0.8 * Math.sin(u * 1.4)).toFixed(2)}deg)`;
    tombol.style.transform = `scale(${(1 + 0.05 * Math.max(0, Math.sin(u * 5)) ** 2).toFixed(4)})`;
  };
}
