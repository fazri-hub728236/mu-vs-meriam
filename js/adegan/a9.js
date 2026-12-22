// Adegan 9: panel klasemen dengan sorotan baris, lalu Ipswich dan Palace (kaos polos) melambai dari anak tangga atas.
import { ADEGAN, KATA } from "../data.js";
import { muka, pose, TURUN_L, TURUN_R } from "../masfans.js";
import { createCard } from "../evidence.js";
import { ANAK } from "../latar.js";
import { lerp, seg, smooth } from "../util.js";

const K = (re, a) => KATA.find(([s, d]) => d >= a && re.test(s))[1];
export const T9 = { mulai: ADEGAN[8][0], panel: 94.75, peringkat: K(/^peringkat/i, 94), menang: 99.2, ipswich: K(/^Ipswich/, 98), palace: K(/^Crystal/, 98), tangga: K(/^dari/, 104) - 0.08, akhir: ADEGAN[8][1] };

/** melambai dengan tangan kanan */
export const lambai = (t, f = 0) => pose({ tR: [-0.36 + 0.07 * Math.sin(t * 9 + f), -0.12, 1.02, 0.1 * Math.sin(t * 9 + f), 0, 1, -0.1, 1, 0, 0.05, 0.5], tL: TURUN_L, sikuR: [-0.35, 0, -0.1], dada: [0, 0, 4 * Math.sin(t * 9 + f)], kepala: [8, 0, 5 * Math.sin(t * 4.5 + f)], cog: [0, 0, 0.02 * Math.abs(Math.sin(t * 4.5 + f))], ...muka({ gembira: 1 }) });

export function buat(D, { panel, gbr }) {
  const { stadion, stage, pemain } = D;
  D.panel.push(panel9(createCard(panel, "02_klasemen", gbr["02_klasemen"])));
  return (t) => {
    stadion.fokus([0, 0, 0], { rad: 5, arah: 0 });
    D.tangga.visible = true;
    const a = t >= T9.tangga, u = t - T9.tangga;
    stadion.set(t, { heboh: 0.04, tamu: 0.04 });
    const br = pose({ tL: TURUN_L, tR: TURUN_R, bahu: -6, dada: [7, 0, 0], kepala: a ? [-16, 24 * seg(u, 0.1, 0.5, smooth), 0] : [14, 0, 0], mata: a ? [8, 10] : [0, -6], ...muka({ pasrah: 0.7, sedih: 0.5, kedip: (t * 0.4) % 1 > 0.96 ? 1 : 0 }) });
    D.pasangPemain(pemain.bruno, br, { pos: [ANAK[0][0], ANAK[0][1], 0.1], ry: 0.12 });
    D.pasangPemain(pemain.biru, lambai(t, 0), { pos: [ANAK[1][0], ANAK[1][1], 0], ry: -0.3 });
    D.pasangPemain(pemain.birumerah, lambai(t, 1.7), { pos: [ANAK[2][0], ANAK[2][1], 0], ry: -0.38 });
    stage.aim([0.25, 1.5, 8.3 - 0.35 * Math.max(0, u)], [0, 1.28, 0], { fov: 38, turun: -0.12 });
    return { focus: 8.2, range: 2.5, lembut: 14, bloom: 0.42, dark: 0.62 * (1 - seg(t, T9.tangga - 0.1, T9.tangga + 0.2)), whip: 0.6 * (1 - seg(t, T9.mulai, T9.mulai + 0.12)) };
  };
}
/** panel digambar terpisah supaya hilang di luar adegan ini */
const panel9 = (kartu) => (t) => kartu.set(t, { a: T9.panel, b: T9.tangga + 0.25, zoom: [95.4, 97.2], tilt: -0.8, marks: { mu: [T9.peringkat, 99.1], menang: [T9.menang, T9.ipswich - 0.05], ipswich: [T9.ipswich, T9.palace - 0.03], palace: [T9.palace, T9.tangga] } });
