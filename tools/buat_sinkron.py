"""Sinkron audio: voice.wav + naskah.txt -> captions.json dan scenes.json.

faster-whisper (small) memberi waktu per kata; ejaan selalu dari naskah.txt. Kata diselaraskan
urut (DP kemiripan huruf), lalu awal/akhir frasa ditempelkan ke batas hening yang terukur.
Pakai: python tools/buat_sinkron.py [--ulang]   (--ulang = transkripsi lagi)
"""
import difflib, json, os, re, subprocess, sys
import numpy as np

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SR, CACHE, EKOR = 16000, "temp/whisper.json", 1.5
os.makedirs("temp", exist_ok=True)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "voice.wav", "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
au = np.frombuffer(raw, dtype=np.float32)
DUR = len(au) / SR

if "--ulang" in sys.argv or not os.path.exists(CACHE):
    from faster_whisper import WhisperModel
    seg, _ = WhisperModel("small", device="cpu", compute_type="int8").transcribe(
        au, language="id", word_timestamps=True, beam_size=5, condition_on_previous_text=False,
        initial_prompt="Manchester United, meriam, Bruno, moncong, juru kunci, Ipswich, Crystal Palace, Nottingham Forest, Offside Tiap Hari.")
    json.dump([[w.word.strip(), round(float(w.start), 3), round(float(w.end), 3)] for g in seg for w in g.words], open(CACHE, "w", encoding="utf-8"), ensure_ascii=False)
W = [w[:3] for w in json.load(open(CACHE, encoding="utf-8"))]

# hening: jendela 10 ms di bawah -42 dB selama >= 0,18 detik
n = SR // 100
db = 20 * np.log10(np.sqrt((au[: len(au) // n * n].reshape(-1, n) ** 2).mean(1)) + 1e-7)
hening, a = [], None
for i, q in enumerate(list(db < -42) + [False]):
    if q and a is None: a = i
    if not q and a is not None:
        if i - a >= 18: hening.append((a / 100, i / 100))
        a = None

ANGKA = {"ga": "nggak", "enggak": "nggak", "emu": "emyu", "sampe": "sampai", "0": "nol", "1": "satu", "2": "dua", "3": "tiga", "11": "sebelas", "16": "enambelas", "20": "duapuluh", "22": "puluhdua", "mu": "emyu"}
def norm(s):
    s = re.sub(r"[^a-z0-9]", "", s.lower())
    return ANGKA.get(s, s)

par = [p.split() for p in open("naskah.txt", encoding="utf-8").read().split("\n\n") if p.strip()]
kata = [(k, i) for i, p in enumerate(par) for k in p]
A, B = [norm(k) for k, _ in kata], [norm(w[0]) for w in W]
# DP: satu kata naskah boleh memakan 1-2 kata whisper, satu kata whisper boleh berisi 1-3 kata naskah
sim = lambda x, y: difflib.SequenceMatcher(None, x, y, autojunk=False).ratio()
N, M = len(A), len(B)
best = np.full((N + 1, M + 1), -1e9); best[0, 0] = 0; dari = {}
LANGKAH = [(1, 1), (1, 2), (2, 1), (3, 1), (2, 2), (1, 3), (1, 0), (0, 1)]
for i in range(N + 1):
    for j in range(max(0, i * M // N - 25), min(M, i * M // N + 25) + 1):
        if best[i, j] < -1e8: continue
        for p, q in LANGKAH:
            if i + p > N or j + q > M: continue
            s = -0.6 if 0 in (p, q) else (sim("".join(A[i:i+p]), "".join(B[j:j+q])) - 0.35) * (p + q) / 2 - 0.12 * (p + q - 2)
            if best[i, j] + s > best[i + p, j + q]:
                best[i + p, j + q] = best[i, j] + s; dari[i + p, j + q] = (i, j)
blok, ij = [], (N, M)
while ij != (0, 0): blok.append((dari[ij], ij)); ij = dari[ij]
T = [None] * N
for (i0, j0), (i1, j1) in reversed(blok):
    if i1 == i0 or j1 == j0: continue
    s, e = W[j0][1], W[j1 - 1][2]
    L = np.cumsum([0] + [len(x) + 1 for x in A[i0:i1]]) / sum(len(x) + 1 for x in A[i0:i1])
    for k in range(i1 - i0): T[i0 + k] = [s + (e - s) * L[k], s + (e - s) * L[k + 1]]
kosong = [i for i in range(N) if T[i] is None]
for i in kosong:
    l, r = T[i - 1], next(T[k] for k in range(i + 1, N) if T[k])
    m = (l[0] + r[0]) / 2
    T[i] = [m, r[0]]; l[1] = m

# tempelkan ke hening: tidak ada kata yang mulai atau selesai di dalam jeda
for i, w in enumerate(T):
    for a, b in hening:
        if a - 0.08 <= w[0] < b: w[0] = b if w[1] > b - 0.05 or b - w[0] < 0.35 else w[0]
        if a < w[1] <= b + 0.03 and w[0] < a: w[1] = a
        if w[0] < a - 0.12 and w[1] > b + 0.05:  # kata melintasi jeda: ikut sisi yang lebih panjang
            if a - w[0] > w[1] - b: w[1] = a
            else: w[0] = b
# awal frasa: kata pertama sesudah hening mulai tepat di ujung hening
for a, b in hening:
    k = min(range(N), key=lambda i: abs(T[i][0] - b))
    if 0 < abs(T[k][0] - b) < 0.3 and (k == 0 or T[k - 1][0] < a): T[k][0] = b
for i in range(1, N): T[i][0] = max(T[i][0], T[i - 1][0] + 0.06)
for i in range(N):
    T[i][1] = max(T[i][1], T[i][0] + 0.06)
    if i + 1 < N: T[i][1] = min(T[i][1], T[i + 1][0])

# koreksi dari gelombang voice.wav: whisper menaruh awal kata ini di dalam jeda sebelumnya
KOREKSI = {("Langsung", 17.9): (18.42, 18.82), ("Menit", 19.28): (19.98, 20.2), ("tujuh,", 20.02): (20.23, 20.6),
           ("minggu", 132.46): (133.22, 133.66), ("depan", 133.28): (133.66, 133.94)}
for i, (k, _) in enumerate(kata):
    for (nama, t), baru in KOREKSI.items():
        if k == nama and abs(T[i][0] - t) < 0.05: T[i] = list(baru)

words = [{"kata": k, "mulai": round(T[i][0], 3), "selesai": round(T[i][1], 3), "adegan": p + 1} for i, (k, p) in enumerate(kata)]
# baris caption: 2-4 kata, putus di tanda baca / jeda, tidak pernah menyeberang adegan
baris, b = [], []
for i, w in enumerate(words):
    b.append(i)
    nx = words[i + 1] if i + 1 < N else None
    huruf = sum(len(words[k]["kata"]) + 1 for k in b)
    if (nx is None or nx["adegan"] != w["adegan"] or re.search(r"[.?!]\W*$", w["kata"]) or re.search(r"[.?!:,]\W*$", w["kata"]) and (len(b) > 1 or nx["mulai"] - w["selesai"] > 0.3)
            or len(b) == 4 or huruf + len(nx["kata"]) > 19 or nx["mulai"] - w["selesai"] > 0.3):
        baris.append(b); b = []
json.dump({"durasi_narasi": round(DUR, 3), "kata": words, "baris": baris}, open("captions.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
NAMA = ["Pembuka", "Kick-off", "Sundulan moncong", "Penalti", "BOOM", "Serangan MU", "Kartu kuning", "Peluit panjang", "Klasemen", "Bruno", "Forest", "Penutup"]
mulai = [next(w["mulai"] for w in words if w["adegan"] == i + 1) for i in range(len(par))]
mulai[0] = 0.0
total = round(DUR + EKOR, 3)
sc = [{"adegan": i + 1, "nama": NAMA[i], "mulai": m, "selesai": (mulai + [total])[i + 1], "durasi": round((mulai + [total])[i + 1] - m, 3), "kata_pertama": par[i][0]} for i, m in enumerate(mulai)]
json.dump({"durasi_total": total, "fps": 30, "adegan": sc}, open("scenes.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
open("js/data.js", "w", encoding="utf-8").write("// Dibuat tools/buat_sinkron.py dari captions.json dan scenes.json; jangan diedit tangan.\nexport const KATA = %s;\nexport const BARIS = %s;\nexport const ADEGAN = %s;\nexport const TOTAL = %s;\n" % (
    json.dumps([[w["kata"], w["mulai"], w["selesai"]] for w in words], ensure_ascii=False), json.dumps(baris), json.dumps([[s["mulai"], s["selesai"]] for s in sc]), total))
print("tanpa pasangan:", [kata[i][0] for i in kosong], "| kata", N, "| total", total)
for s in sc: print(f'{s["adegan"]:2} {s["nama"]:17} {s["mulai"]:7.2f} {s["selesai"]:7.2f} {s["durasi"]:6.2f}  {s["kata_pertama"]}')
if "-v" in sys.argv: print(" ".join(f'{w["kata"]}@{w["mulai"]:.2f}-{w["selesai"]:.2f}' for w in words))
