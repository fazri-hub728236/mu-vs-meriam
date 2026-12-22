// Mempercepat render HyperFrames di Windows: Chrome diberi --disable-gpu-compositing supaya pengambilan gambar tidak menunggu ~1 detik per frame.
// WebGL tetap memakai GPU. Pakai: NODE_OPTIONS="--require ./tools/render_cepat.cjs" npx hyperframes render ...
const cp = require("node:child_process"), { syncBuiltinESMExports } = require("node:module"), asli = cp.spawn;
cp.spawn = function (berkas, arg, opsi) {
  if (/chrome/i.test(String(berkas)) && Array.isArray(arg) && !arg.includes("--disable-gpu-compositing")) arg = ["--disable-gpu-compositing", ...arg];
  return asli.call(this, berkas, arg, opsi);
};
syncBuiltinESMExports();
