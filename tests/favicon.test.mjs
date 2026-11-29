import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const publicDir = join(root, "public");
const brandingDir = join(root, "assets/branding");

test("published site icon files match assets/branding/sha256.txt and exact dimensions", async () => {
  const checksumLines = readFileSync(join(brandingDir, "sha256.txt"), "utf8").trim().split(/\r?\n/);
  assert.equal(checksumLines.length, 5);

  for (const line of checksumLines) {
    const [expectedHash, relPath] = line.split(/\s+/);
    const bytes = readFileSync(join(root, relPath));
    const actualHash = createHash("sha256").update(bytes).digest("hex");
    assert.equal(actualHash, expectedHash, `${relPath} checksum matches sha256.txt`);
  }

  const svg = readFileSync(join(publicDir, "favicon.svg"), "utf8");
  assert.equal(svg, readFileSync(join(brandingDir, "floppy-sakura.svg"), "utf8"));
  assert.match(svg, /viewBox="0 0 16 16"/);
  assert.match(svg, /shape-rendering="crispEdges"/);
  assert.doesNotMatch(svg, /<text\b/i, "SVG favicon uses deterministic geometry, not system fonts");

  const meta16 = await sharp(join(publicDir, "favicon-16.png")).metadata();
  assert.deepEqual([meta16.width, meta16.height, meta16.hasAlpha], [16, 16, true]);

  const meta32 = await sharp(join(publicDir, "favicon-32.png")).metadata();
  assert.deepEqual([meta32.width, meta32.height, meta32.hasAlpha], [32, 32, true]);

  const metaApple = await sharp(join(publicDir, "apple-touch-icon.png")).metadata();
  assert.deepEqual([metaApple.width, metaApple.height, metaApple.hasAlpha], [180, 180, false]);

  // Verify ICO header: reserved=0, type=1 (ICO), count=6 (16, 32, 48, 64, 128, 256)
  const ico = readFileSync(join(publicDir, "favicon.ico"));
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 6);
  const sizes = [];
  for (let i = 0; i < 6; i++) {
    const w = ico.readUInt8(6 + i * 16);
    sizes.push(w === 0 ? 256 : w);
  }
  assert.deepEqual(sizes, [16, 32, 48, 64, 128, 256]);
});

test("SiteIcons.astro points every icon link at the floppy-sakura cache version", () => {
  const component = readFileSync(join(root, "src/core/components/SiteIcons.astro"), "utf8");
  for (const href of [
    "/favicon.ico?v=floppy-sakura",
    "/favicon.svg?v=floppy-sakura",
    "/favicon-32.png?v=floppy-sakura",
    "/favicon-16.png?v=floppy-sakura",
    "/apple-touch-icon.png?v=floppy-sakura",
  ]) {
    assert.ok(component.includes(`href="${href}"`), `SiteIcons.astro includes ${href}`);
  }
  assert.ok(!component.includes("b-mark"), "SiteIcons.astro no longer references legacy b-mark");
});
