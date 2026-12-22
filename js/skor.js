// Skor pertandingan menurut waktu film; satu sumber untuk semua adegan.
import { KATA } from "./data.js";

const w = (i) => KATA[i][1];
/** [detik, menit, gol meriam, gol MU, gol baru?] */
export const SKOR = [
  [0, "0'", 0, 0], [w(21), "1'", 0, 0], [w(29) + 0.96, "7'", 0, 0], [w(33) + 0.13, "7'", 1, 0, 1],
  [w(39), "32'", 1, 0], [w(49) - 0.02, "32'", 2, 0, 1],
  [w(57), "45+4'", 2, 0], [w(65) - 0.02, "45+4'", 2, 1, 1],
  [w(76), "49'", 2, 1], [w(82) - 0.02, "49'", 3, 1, 1],
  [w(92), "53'", 3, 1], [w(95) - 0.02, "53'", 3, 2, 1],
  [w(96), "71'", 3, 2], [w(102), "78'", 3, 2], [w(112), "84'", 3, 2], [w(119), "88'", 3, 2],
  [w(126), "90+6'", 3, 2], [w(128) - 0.02, "SELESAI", 3, 2, 1],
];
export function skorPada(t) {
  let s = SKOR[0];
  for (const q of SKOR) if (t >= q[0]) s = q;
  const u = t - s[0];
  return { menit: s[1], a: s[2], b: s[3], nyala: s[4] ? (0.5 + 0.5 * Math.cos(u * 14)) * Math.exp(-u * 0.5) : 0 };
}
