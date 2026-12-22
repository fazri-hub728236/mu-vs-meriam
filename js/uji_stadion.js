// Halaman uji: detik 0-1 = seluruh stadion dari atas, 1-2 = bagian luar. Tanpa grafis berita.
import { createStage } from "./stage.js";
import { loadMasFans } from "./masfans.js";
import { createDunia } from "./dunia.js";

window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
let gambar = null, waktu = 0;
window.addEventListener("hf-seek", (e) => ((waktu = e.detail.time), gambar?.(waktu)));
const siap = (async () => {
  await Promise.all([loadMasFans(), document.fonts.load("40px 'Lilita One'")]);
  const stage = createStage(document.getElementById("c3d")), D = createDunia(stage);
  gambar = (t) => {
    D.bersih();
    D.stadion.skor.set({ menit: "7'", a: 1, b: 0 });
    let fx;
    if (t < 1) {
      D.stadion.set(t, { tempat: "semua", kabut: 0.0011, rumput: false, heboh: 0.4 });
      D.stadion.fokus([0, 0, 0], { rad: 34 });
      D.meriam.forEach((m, i) => D.pasangMeriam(m, { pos: [(i - 5) * 3.2, 0, -4] }));
      stage.aim([46, 160, 212], [0, 0, 4], { fov: 47 });
      fx = { focus: 260, range: 400, bloom: 0.5 };
    } else {
      D.stadion.set(t, { tempat: "luar", kabut: 0.0026 });
      D.stadion.fokus([0, 0, 85], { rad: 15 });
      D.pajangan.forEach((m, i) => D.pasangMeriam(m, { ry: i ? -0.35 : 0.35, laras: 0.22 }));
      stage.aim([-13, 3.2, 120], [0.5, 9.2, 72], { fov: 52 });
      fx = { focus: 42, range: 90, bloom: 0.5 };
    }
    D.asap.selesai();
    D.percik.selesai();
    stage.draw(fx);
  };
  gambar(waktu);
})();
window.__hf.buildReady.film = siap;
siap.catch((e) => console.error(e.stack || e));
