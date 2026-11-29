/**
 * Deterministically generate the shared 16x16 pixel-art Floppy & Sakura site icons (Variant 3C).
 * Zero generative AI, zero external font dependencies; integer-scale nearest-neighbor rasterization
 * so every pixel stays razor-sharp at 16px, 32px, ICO sizes and 180px apple-touch-icon.
 *
 * Usage: PATH=/usr/local/bin:/usr/bin:/bin node assets/branding/build-icons.mjs
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const brandingDir = join(root, "assets/branding");
const publicDir = join(root, "public");
mkdirSync(publicDir, { recursive: true });

// 16x16 hand-plotted pixel map (3C: Retro Cream Hardware Floppy + Falling Sakura Petal)
const GRID = [
  ".KKKKKKKKKKKK...",
  "KHHKMMMMMMKHHK..",
  "KHBKMMSSMMKBBBK.",
  "KBBKMMSSMMKBBDDK",
  "KBBKMGGGGMKBBDDK",
  "KBBKKKKKKKKBBDDK",
  "KBBBBBBBBBBBBDDK",
  "KBBKKKKKKKKKKDDK",
  "KBBKPPPPPPPPKDDK",
  "KBBKWWWWWWWWKDDK",
  "KBBKWWLLLLWKKQ.Q",
  "KBBKWWWWWWWKQPPP",
  "KBBKWWLLLLWKPPPZ",
  "KBBKWWWWWWWKPPZ.",
  "KDDKKKKKKKKKKZ..",
  ".KKKKKKKKKKKK...",
];

const PALETTE = {
  K: "#2b2833", // warm charcoal outline
  H: "#ffffff", // top-left highlight
  B: "#ebe6dc", // retro cream/beige plastic body
  D: "#cfc8ba", // body shadow
  M: "#8da2c4", // muted steel-blue shutter
  G: "#6d82a6", // shutter mid-shade
  S: "#384661", // shutter slot
  W: "#ffffff", // white paper label
  L: "#d6d0c6", // label ruled lines
  P: "#f57ea9", // sakura pink
  Q: "#ffd6e6", // sakura highlight
  Z: "#c24b78", // sakura shade
};

const APPLE_BG = "#1a1c24";

function hexToRgba(hex) {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
    255,
  ];
}

// Run-length encode horizontal spans per row for a compact, exact 16x16 SVG
function buildSvg() {
  const rects = [];
  for (let y = 0; y < 16; y++) {
    let x = 0;
    while (x < 16) {
      const ch = GRID[y][x];
      if (!ch || ch === ".") {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < 16 && GRID[y][x + w] === ch) w++;
      rects.push(`  <rect x="${x}" y="${y}" width="${w}" height="1" fill="${PALETTE[ch]}"/>`);
      x += w;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges" role="img" aria-label="Floppy disk and sakura petal">\n${rects.join("\n")}\n</svg>\n`;
}

// Render exact integer-scaled RGBA buffer (nearest neighbor, zero blur)
function renderScaledRgba(scale) {
  const size = 16 * scale;
  const buf = Buffer.alloc(size * size * 4, 0);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const ch = GRID[y][x];
      if (!ch || ch === ".") continue;
      const [r, g, b, a] = hexToRgba(PALETTE[ch]);
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const offset = ((y * scale + dy) * size + (x * scale + dx)) * 4;
          buf[offset] = r;
          buf[offset + 1] = g;
          buf[offset + 2] = b;
          buf[offset + 3] = a;
        }
      }
    }
  }
  return buf;
}

async function encodePng(rgba, width, height, opaque = false) {
  let img = sharp(rgba, { raw: { width, height, channels: 4 } });
  if (opaque) img = img.removeAlpha();
  return img.png({ compressionLevel: 9, palette: false }).toBuffer();
}

// Assemble a standard multi-size PNG-in-ICO binary buffer
function buildIco(entries) {
  const count = entries.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(count, 4);

  const dirEntries = [];
  let offset = 6 + count * 16;
  for (const { size, png } of entries) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // width (0 means 256)
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
    entry.writeUInt8(0, 2); // palette
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += png.length;
  }
  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.png)]);
}

// 1. Write crisp SVG master & published copy
const svg = buildSvg();
writeFileSync(join(brandingDir, "floppy-sakura.svg"), svg);
writeFileSync(join(publicDir, "favicon.svg"), svg);

// 2. Write exact integer-scaled PNGs for 16, 32 and ICO layers (16, 32, 48, 64, 128, 256)
const icoSizes = [16, 32, 48, 64, 128, 256];
const icoEntries = [];
for (const size of icoSizes) {
  const scale = size / 16;
  const png = await encodePng(renderScaledRgba(scale), size, size, false);
  icoEntries.push({ size, png });
  if (size === 16 || size === 32) {
    writeFileSync(join(publicDir, `favicon-${size}.png`), png);
  }
}

// 3. Write multi-size favicon.ico
writeFileSync(join(publicDir, "favicon.ico"), buildIco(icoEntries));

// 4. Write opaque 180x180 RGB apple-touch-icon.png (8x = 128x128 centered on #1a1c24 with 26px safe margin)
const appleSize = 180;
const appleScale = 8; // 16 * 8 = 128px, margin = (180 - 128) / 2 = 26px
const margin = (appleSize - 16 * appleScale) / 2;
const [bgR, bgG, bgB] = hexToRgba(APPLE_BG);
const appleBuf = Buffer.alloc(appleSize * appleSize * 4);
for (let i = 0; i < appleSize * appleSize; i++) {
  appleBuf[i * 4] = bgR;
  appleBuf[i * 4 + 1] = bgG;
  appleBuf[i * 4 + 2] = bgB;
  appleBuf[i * 4 + 3] = 255;
}
for (let y = 0; y < 16; y++) {
  for (let x = 0; x < 16; x++) {
    const ch = GRID[y][x];
    if (!ch || ch === ".") continue;
    const [r, g, b] = hexToRgba(PALETTE[ch]);
    for (let dy = 0; dy < appleScale; dy++) {
      for (let dx = 0; dx < appleScale; dx++) {
        const px = margin + x * appleScale + dx;
        const py = margin + y * appleScale + dy;
        const offset = (py * appleSize + px) * 4;
        appleBuf[offset] = r;
        appleBuf[offset + 1] = g;
        appleBuf[offset + 2] = b;
        appleBuf[offset + 3] = 255;
      }
    }
  }
}
const applePng = await encodePng(appleBuf, appleSize, appleSize, true);
writeFileSync(join(publicDir, "apple-touch-icon.png"), applePng);

// 5. Record SHA-256 checksums for all published icon assets
const published = [
  "public/favicon.svg",
  "public/favicon-16.png",
  "public/favicon-32.png",
  "public/favicon.ico",
  "public/apple-touch-icon.png",
];
const lines = published.map((rel) => {
  const digest = createHash("sha256").update(readFileSync(join(root, rel))).digest("hex");
  return `${digest}  ${rel}`;
});
writeFileSync(join(brandingDir, "sha256.txt"), `${lines.join("\n")}\n`);
console.log(lines.join("\n"));
