// Halaman uji meriam: 0-1 dari dekat, 1-2 sebelas berjejer, 2-3 menembak (meledak di 2.4), 3-4 meriam kiper melintang di gawang.
import { createStage } from "./stage.js";
import { loadMasFans } from "./masfans.js";
import { createDunia } from "./dunia.js";
import { tembak } from "./meriam.js";
import { LAP } from "./stadion.js";

window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
let gambar = null, waktu = 0;
window.addEventListener("hf-seek", (e) => ((waktu = e.detail.time), gambar?.(waktu)));
const siap = (async () => {
  await Promise.all([loadMasFans(), document.fonts.load("40px 'Lilita One'")]);
  const stage = createStage(document.getElementById("c3d")), D = createDunia(stage);
  const { stadion, meriam: M } = D;
  gambar = (t) => {
    D.bersih();
    D.stadion.skor.set({ menit: "7'", a: 0, b: 0 });
    stadion.set(t, { heboh: 0.2 });
    let fx;
    if (t < 1) {
      stadion.fokus([0, 0, 0], { rad: 4, arah: 0.5 });
      D.pasangMeriam(M[0], { ry: 0.55, laras: 0.1 });
      stage.aim([1.5, 1.15, 5.2], [0.05, 0.72, 0], { fov: 34 });
      fx = { focus: 4.7, range: 1.7, lembut: 8, bloom: 0.42 };
    } else if (t < 2) {
      stadion.fokus([0, 0, 0], { rad: 11, arah: 0.3 });
      M.forEach((m, i) => D.pasangMeriam(m, { pos: [(i - 5) * 1.85 + Math.sign(i - 5) * 0.5, 0, 0], laras: 0.1 }));
      stage.aim([-19.8, 5, 7.6], [-4.9, 0.2, 0.75], { fov: 47 });
      fx = { focus: 17, range: 13, lembut: 30, bloom: 0.5 };
    } else if (t < 3) {
      const u = t - 2.4, letak = { ry: 0.75, laras: 0.1 };
      stadion.fokus([0, 0, 0], { rad: 5, arah: 0.5 });
      D.pasangMeriam(M[1], letak);
      const p = M[1].moncong(), d = M[1].arah();
      M[1].apply({ ...letak, ...tembak(u) });
      D.asap.tembak(u, p, d, { benih: 7 });
      D.kilat(u, p, 1.2, d);
      stage.aim([1.6, 1.25, 9.6], [0.95, 1.05, 0], { fov: 38 });
      fx = { focus: 9.2, range: 3, lembut: 10, bloom: 0.5 };
    } else {
      stadion.fokus([0, 0, -LAP.z + 1], { rad: 6, arah: 0.3 });
      D.pasangMeriam(M[5], { pos: [0.45, 0, -LAP.z + 1.05], ry: Math.PI / 2, laras: 0.05 });
      stage.aim([1.8, 2.0, -LAP.z + 14], [0, 1.2, -LAP.z], { fov: 43 });
      fx = { focus: 13, range: 3, lembut: 12, bloom: 0.45 };
    }
    D.asap.selesai();
    D.percik.selesai();
    stage.draw(fx);
  };
  gambar(waktu);
})();
window.__hf.buildReady.film = siap;
siap.catch((e) => console.error(e.stack || e));
