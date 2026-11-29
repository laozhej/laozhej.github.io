import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { cloudherdGallery, frostbloomGallery, projectEntries, projectJournals, projectTechLines } from "../src/core/data/projects.ts";
import { messages } from "../src/core/i18n/messages.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(root, rel), "utf8");
const locales = ["zh-CN", "zh-TW", "ja", "en"];

test("both three.js game articles exist in all four languages with matching translationKeys and valid inline screenshots", () => {
  const manifest = new Map(JSON.parse(read("public/projects/ASSETS.json")).assets.map((asset) => [asset.path, asset]));
  for (const slug of ["frostbloom-log", "cloudherd-log"]) {
    for (const locale of locales) {
      const rel = locale === "zh-CN" ? `src/content/blog/${slug}.md` : `src/content/blog/${locale}/${slug}.md`;
      assert.ok(existsSync(join(root, rel)), `${rel} exists`);
      const text = read(rel);
      assert.match(text, /^category:\s*creative$/m, `${rel} uses creative category`);
      if (locale !== "zh-CN") {
        assert.match(text, new RegExp(`^locale:\\s*${locale}$`, "m"), `${rel} declares locale`);
        assert.match(text, new RegExp(`^translationKey:\\s*${slug}$`, "m"), `${rel} shares translationKey`);
      }
      const images = [...text.matchAll(/!\[[^\]]+\]\((\/projects\/[^)]+)\)/g)].map((m) => m[1]);
      assert.equal(images.length, 2, `${rel} includes 2 inline screenshots`);
      for (const img of images) {
        assert.ok(existsSync(join(root, "public", img.slice(1))), `${img} exists in public/`);
        assert.ok(manifest.has(img), `${img} is recorded in public/projects/ASSETS.json`);
      }
    }
  }
});

test("both three.js games appear in all four locales with registered screenshots, repository link labels, and linked journals", () => {
  const manifest = new Map(JSON.parse(read("public/projects/ASSETS.json")).assets.map((asset) => [asset.path, asset]));
  for (const shot of [...cloudherdGallery, ...frostbloomGallery]) {
    assert.ok(existsSync(join(root, "public", shot.src.slice(1))), `${shot.src} exists`);
    const asset = manifest.get(shot.src);
    assert.ok(asset, `${shot.src} is recorded in public/projects/ASSETS.json`);
    assert.ok(asset.sourceSha256 && asset.sha256, `${shot.src} records source and output sha256`);
  }

  assert.deepEqual(projectTechLines.map((line) => line.key), ["web", "game"]);
  assert.deepEqual(projectEntries.map((item) => item.id), ["blank-personal-site", "cloudherd", "frostbloom"]);

  for (const id of ["cloudherd", "frostbloom"]) {
    const entry = projectEntries.find((item) => item.id === id);
    assert.equal(entry.line, "game");
    assert.equal(entry.linkKey, "projects.repository");
    assert.equal(entry.gallery.length, 6, `${id} has 6 gallery captures`);
    for (const shot of entry.gallery) {
      assert.ok(manifest.has(shot.src), `${shot.src} in ASSETS.json`);
      assert.match(shot.meta, /\d{4}-\d{2}-\d{2}/, `${id} shot meta includes date for Endfield grouping`);
      assert.match(shot.meta, /1600×900/, `${id} shot meta includes size`);
    }
  }

  // Every translated locale block in content.ts defines the game line and both games with 6 captioned shots each.
  const contentSrc = read("src/core/i18n/content.ts");
  assert.equal([...contentSrc.matchAll(/key:\s*"game"/g)].length, 3, "zh-TW, ja, en define game tech line");
  assert.equal([...contentSrc.matchAll(/id:\s*"cloudherd"/g)].length, 3, "zh-TW, ja, en define cloudherd");
  assert.equal([...contentSrc.matchAll(/id:\s*"frostbloom"/g)].length, 3, "zh-TW, ja, en define frostbloom");
  assert.equal([...contentSrc.matchAll(/projects\.cloudherdGallery\[/g)].length, 18, "zh-TW, ja, en caption all 6 cloudherd shots");
  assert.equal([...contentSrc.matchAll(/projects\.frostbloomGallery\[/g)].length, 18, "zh-TW, ja, en caption all 6 frostbloom shots");

  for (const locale of locales) {
    assert.ok(messages[locale]["projects.repository"]?.trim(), `${locale} has projects.repository`);
  }

  assert.deepEqual(projectJournals, [
    { projectId: "blank-personal-site", articles: ["dev-log-01", "dev-log-02"] },
    { projectId: "cloudherd", articles: ["cloudherd-log"] },
    { projectId: "frostbloom", articles: ["frostbloom-log"] },
  ]);
});
