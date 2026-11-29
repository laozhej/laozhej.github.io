import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// The favorite-character portraits are third-party art: ASSETS.json is their record, so it has to
// describe the files that are actually served (2026-11-30 reframing of the "喜欢的角色" wall).
const publicDir = new URL("../public/", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("characters/ASSETS.json", publicDir), "utf8"));

function webpSize(bytes) {
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  const chunk = bytes.toString("ascii", 12, 16);
  if (chunk === "VP8X") return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
  if (chunk === "VP8L") {
    const bits = bytes.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  if (chunk === "VP8 ") return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  throw new Error(`unknown WebP chunk ${chunk}`);
}

test("every portrait file matches its recorded checksum, size and dimensions", () => {
  assert.equal(manifest.assets.length, 67);
  for (const asset of manifest.assets) {
    const bytes = readFileSync(new URL("." + asset.path, publicDir));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256, `${asset.key}: sha256`);
    assert.equal(bytes.length, asset.bytes, `${asset.key}: bytes`);
    assert.deepEqual(webpSize(bytes), asset.dimensions, `${asset.key}: dimensions`);
    assert.equal(asset.generative_ai_used, false, `${asset.key}: no generative AI`);
  }
});

test("reframed portraits are square crops inside their source, at most 256px", () => {
  for (const asset of manifest.assets) {
    if (!asset.crop) continue; // the two owner-marked circular crops are kept byte-for-byte
    const [left, top, right, bottom] = asset.crop.box;
    const [width, height] = asset.crop.sourceSize;
    assert.equal(right - left, bottom - top, `${asset.key}: square crop`);
    assert.ok(left >= 0 && top >= 0 && right <= width && bottom <= height, `${asset.key}: crop inside the source`);
    assert.deepEqual(asset.crop.outputSize, asset.dimensions, `${asset.key}: output size recorded`);
    assert.ok(asset.dimensions[0] === asset.dimensions[1] && asset.dimensions[0] <= 256, `${asset.key}: square, at most 256px`);
  }
});
