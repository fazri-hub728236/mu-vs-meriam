// Halaman uji penonton: 0 tribun dekat, 1 sedang, 2 gol meriam, 3 gol MU, 4 dentuman, 5 tertawa, 6 stadion lebar dari dalam.
import { createStage } from "./stage.js";
import { loadMasFans } from "./masfans.js";
import { createDunia } from "./dunia.js";
import { GERAK } from "./pemain.js";

window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
let gambar = null, waktu = 0;
window.addEventListener("hf-seek", (e) => ((waktu = e.detail.time), gambar?.(waktu)));
const siap = (async () => {
  await Promise.all([loadMasFans(), document.fonts.load("40px 'Lilita One'")]);
  const stage = createStage(document.getElementById("c3d")), D = createDunia(stage), [x, y, z] = D.tempat.pos, r = D.tempat.ry;
  gambar = (t) => {
    D.bersih();
    const i = Math.floor(t), R = [null, null, "gol", "golMU", "dentum", "tawa"][i], u = t - i;
    D.stadion.set(t, { heboh: 0.3, rumput: i > 5, reaksi: R ? [{ jenis: R, mulai: i - 0.4, lama: 4, asal: [x, z] }] : [] });
    let fx;
    if (i < 6) {
      const d = i === 0 ? 3.4 : i === 1 ? 13 : 6.5;
      D.stadion.fokus([x, 0, z], { rad: 9, arah: r, utama: 0.5 });
      D.fans.visible = true;
      D.masFans.apply(GERAK.pede(t));
      stage.aim([x + Math.sin(r + 0.1) * d, y + 1.2, z + Math.cos(r + 0.1) * d], [x, y + 0.9, z], { fov: 40 });
      fx = { focus: d, range: 3, lembut: 12 };
    } else {
      D.stadion.fokus([0, 0, -6], { rad: 12 });
      D.meriam.forEach((m, k) => D.pasangMeriam(m, { pos: [(k - 5) * 1.95, 0, -6] }));
      stage.aim([0, 6, 27], [0, 5.5, -10], { fov: 62 });
      fx = { focus: 33, range: 60 };
    }
    D.asap.selesai();
    D.percik.selesai();
    stage.draw(fx);
    window.__hitung = { ...D.stadion.penonton.hitung };
    void u;
  };
  gambar(waktu);
})();
window.__hf.buildReady.film = siap;
siap.catch((e) => console.error(e.stack || e));
