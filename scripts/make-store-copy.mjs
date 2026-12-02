#!/usr/bin/env node
// Builds the folder the Store receives.
//
// `ray publish` copies the working folder verbatim: no .gitignore, no `files`
// filtering. Publishing from the repo root therefore carries the tests, docs,
// scripts and Finder droppings into `extensions/proxy-manager/`, which is a
// Store review finding (raycast/extensions#32837). Publish from this copy
// instead.
//
// usage: node scripts/make-store-copy.mjs [output-directory]

import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(process.argv[2] ?? join(root, ".store-copy", "proxy-manager"));

// Everything below is either read by Raycast at runtime or shown in the Store.
const FILES = [
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "eslint.config.js",
  ".prettierrc",
  "README.md",
  "CHANGELOG.md",
];
const DIRS = ["assets", "metadata", "src"];

// The review wants the Store folder to keep only the standard Raycast scripts.
const SCRIPTS = ["build", "dev", "lint", "fix-lint"];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const file of FILES) {
  await cp(join(root, file), join(out, file));
}
for (const dir of DIRS) {
  await cp(join(root, dir), join(out, dir), { recursive: true });
}

await stripFinderDroppings(out);

const manifest = JSON.parse(await readFile(join(out, "package.json"), "utf8"));
const missing = SCRIPTS.filter((name) => typeof manifest.scripts?.[name] !== "string");
if (missing.length > 0) {
  throw new Error(`package.json is missing the scripts: ${missing.join(", ")}`);
}
manifest.scripts = Object.fromEntries(SCRIPTS.map((name) => [name, manifest.scripts[name]]));
await writeFile(join(out, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);

const readme = await readFile(join(out, "README.md"), "utf8");
const pruned = readme.replace(/^## Development\n[\s\S]*?(?=^## )/m, "");
if (pruned === readme) {
  throw new Error("README.md has no ## Development section to strip");
}
await writeFile(join(out, "README.md"), pruned);

const expected = [...FILES, ...DIRS].sort();
const actual = (await readdir(out)).sort();
if (JSON.stringify(actual) !== JSON.stringify(expected)) {
  throw new Error(`unexpected Store folder contents:\n  expected ${expected}\n  actual   ${actual}`);
}

console.log(out);

async function stripFinderDroppings(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await stripFinderDroppings(path);
    } else if (entry.name === ".DS_Store") {
      await rm(path);
    }
  }
}
