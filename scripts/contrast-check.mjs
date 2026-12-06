// Cek kontras WCAG untuk pasangan warna teks/border yang benar-benar dipakai UI.
// Sumber token: src/app/globals.css (@theme). Jalankan: npm run check:contrast
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(root, "src/app/globals.css"), "utf8");
const tokens = {
  white: "#ffffff",
  ...Object.fromEntries([...css.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]])),
};

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const relativeLuminance = (hex) => {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const blend = (fg, bg, alpha) => {
  const f = hexToRgb(fg);
  const b = hexToRgb(bg);
  return "#" + f.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha)).toString(16).padStart(2, "0")).join("");
};
const resolve = (name) => {
  if (typeof name !== "string") throw new Error(`Warna tidak dikenal: ${name}`);
  if (name.startsWith("#")) return name;
  const value = tokens[name];
  if (!value) throw new Error(`Token --color-${name} tidak ada di globals.css`);
  return value;
};

// min 4.5 = teks normal; 3 = komponen UI/border/ring fokus.
const pairs = [
  ["brand-800", "brand-50", 4.5, "teks body"],
  ["brand-500", "brand-50", 4.5, "teks sekunder di kertas"],
  ["brand-500", "white", 4.5, "teks sekunder di kartu"],
  ["brand-400", "brand-50", 4.5, "teks muted di kertas"],
  ["brand-400", "white", 4.5, "teks muted di kartu"],
  ["brand-300", "brand-900", 4.5, "teks muted di panel gelap"],
  ["brand-200", "brand-900", 4.5, "paragraf di hero gelap"],
  ["brand-100", "brand-900", 4.5, "tautan footer"],
  ["brand-50", "brand-900", 4.5, "teks utama di panel gelap"],
  ["brand-900", "accent-400", 4.5, "label tombol aksen"],
  ["accent-500", "white", 4.5, "aksen sebagai teks"],
  ["accent-500", "brand-50", 4.5, "aksen sebagai teks di kertas"],
  ["accent-500", { blend: ["accent-400", 0.15, "white"] }, 4.5, "badge status menunggu"],
  ["brand-800", "brand-100", 4.5, "badge status disetujui"],
  ["brand-600", "brand-100", 4.5, "badge status netral"],
  ["white", "brand-600", 4.5, "tab aktif"],
  ["brand-300", "white", 3, "border input di kartu"],
  ["brand-300", "brand-100", 3, "border di permukaan kertas"],
  ["accent-500", "brand-50", 3, "ring fokus"],
];

let failed = 0;
for (const [fg, bg, min, label] of pairs) {
  const fgHex = resolve(fg);
  const bgHex = typeof bg === "object" ? blend(resolve(bg.blend[0]), resolve(bg.blend[2]), bg.blend[1]) : resolve(bg);
  const ratio = contrast(fgHex, bgHex);
  const ok = ratio >= min;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${ratio.toFixed(2)} (min ${min}) ${label}: ${fgHex} on ${bgHex}`);
}
if (failed) {
  console.error(`\n${failed} pasangan kontras gagal.`);
  process.exit(1);
}
console.log("\nSemua pasangan kontras lolos.");
