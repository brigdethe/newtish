// Makes lighter WebP copies of every photo in public/images, at full size and smaller, so pages load quickly.
// Runs by itself before `npm run dev` and `npm run build`. Only new or replaced photos are redone.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const source = "public/images";
const output = path.join(source, "sized");
const manifestFile = "src/content/photo-sizes.json";
fs.mkdirSync(output, { recursive: true });

const photos = fs.readdirSync(source).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f) && !/^(favicon|og)\./.test(f)).sort();
const sizes = {};
let made = 0;

async function resize(file) {
  const input = path.join(source, file);
  const { width, height } = await sharp(input).metadata();
  // Same steps as the original: fit the longer side to 512, 1024, 2048, 4096 and skip anything under 512 wide.
  const widths = [512, 1024, 2048, 4096].map((s) => (width >= height ? s : Math.round((s * width) / height))).filter((w) => w >= 512 && w < width);
  const name = path.parse(file).name;
  for (const w of [...widths, width]) {
    const target = path.join(output, `${name}-${w}.webp`);
    if (fs.existsSync(target) && fs.statSync(target).mtimeMs >= fs.statSync(input).mtimeMs) continue;
    await sharp(input).resize(w).webp({ quality: 82 }).toFile(target);
    made++;
  }
  sizes[`/images/${file}`] = { widths, full: width };
}

for (const file of photos) await resize(file);
const json = JSON.stringify(Object.fromEntries(Object.entries(sizes).sort()), null, 1) + "\n";
if (!fs.existsSync(manifestFile) || fs.readFileSync(manifestFile, "utf8") !== json) fs.writeFileSync(manifestFile, json);
console.log(`photos: ${photos.length} checked, ${made} resized`);
