// Bingkai berita olahraga: lower-third "BERITA TERKINI", judul berita per adegan, dan ticker berjalan. Tanpa logo stasiun TV.
import { clamp, lerp, out3, outBack, seg } from "./util.js";

const TICKER = ["11 MERIAM TURUN TANPA KAKI DAN TANPA PEMANASAN", "WASIT DIMINTA JAGA JARAK DARI MONCONG", "PENONTON DIIMBAU BAWA PENUTUP TELINGA", "SUMBU MERIAM DILAPORKAN MAKIN PENDEK", "FANS MU MASIH OPTIMIS, SEMENTARA INI"];
const LAJU = 170; // px per detik

/** berita: [[detik mulai, jam/menit, judul], ...] terurut */
export function buatBerita(layer, berita, { masuk = 0.3, keluar = Infinity } = {}) {
  const el = document.createElement("div");
  el.className = "berita";
  el.innerHTML = `<div class="label"><i></i>BERITA TERKINI</div><div class="jam"></div><div class="isi"><span></span></div><div class="ticker"><div></div></div>`;
  layer.append(el);
  const [titik, jam, isi, teks, tick] = ["i", ".jam", ".isi", ".isi span", ".ticker div"].map((q) => el.querySelector(q));
  const satu = TICKER.map((t) => `${t}<b>&#9679;</b>`).join("");
  tick.innerHTML = satu;
  const lebar = tick.offsetWidth;
  tick.innerHTML = satu + satu;
  const muat = berita.map(([, , j]) => ((teks.textContent = j), Math.min(1, 830 / teks.offsetWidth)));
  return (t) => {
    const a = seg(t, masuk, masuk + 0.45), z = seg(t, keluar, keluar + 0.3);
    el.style.display = a > 0 && z < 1 ? "block" : "none";
    if (!(a > 0 && z < 1)) return;
    el.style.transform = `translateX(${lerp(-980, 0, outBack(a, 0.9)) - 1000 * z * z}px)`;
    let i = 0;
    berita.forEach(([s], k) => t >= s && (i = k));
    const u = i ? seg(t, berita[i][0], berita[i][0] + 0.3, out3) : 1;
    jam.textContent = berita[i][1];
    teks.textContent = berita[i][2];
    teks.style.transform = `translateY(${lerp(80, 0, u).toFixed(2)}px) scale(${muat[i].toFixed(4)})`;
    isi.style.width = `${900 * out3(seg(t, masuk + 0.15, masuk + 0.55))}px`;
    titik.style.opacity = (0.55 + 0.45 * Math.cos(t * Math.PI * 2)).toFixed(3);
    tick.style.transform = `translateX(${(-((t * LAJU) % lebar)).toFixed(2)}px)`;
  };
}

/** judul pembuka: MU vs 11 MERIAM; saat = [MU, vs, 11 MERIAM, keluar] */
export function buatJudul(layer, [t0, t1, t2, akhir]) {
  const el = document.createElement("div");
  el.className = "judul-kartu";
  el.innerHTML = `<div class="atas"><span>MU</span><span class="vs">vs</span></div><div class="bawah">11 MERIAM</div>`;
  layer.append(el);
  const [mu, vs] = el.querySelectorAll("span"), bawah = el.querySelector(".bawah");
  const pop = (e, u, r) => ((e.style.opacity = clamp(u * 5).toFixed(3)), (e.style.transform = `scale(${lerp(r, 1, outBack(clamp(u), 1.8)).toFixed(4)})`));
  return (t) => {
    const z = seg(t, akhir - 0.25, akhir);
    el.style.display = t >= t0 && z < 1 ? "block" : "none";
    pop(mu, (t - t0) / 0.32, 0.4);
    pop(vs, (t - t1) / 0.3, 0.2);
    pop(bawah, (t - t2) / 0.34, 2.1);
    const g = t > t2 + 0.1 ? 9 * Math.exp(-(t - t2 - 0.1) * 9) : 0;
    el.style.transform = `translate(${(10 + g * Math.sin(t * 90)).toFixed(2)}px,${(g * Math.cos(t * 77) - 700 * z * z).toFixed(2)}px) rotate(${(-2 + 0.5 * Math.sin(t * 1.6)).toFixed(3)}deg)`;
  };
}
