import { readFileSync, writeFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const versions = JSON.parse(readFileSync("versions.json", "utf8"));

// Sync metadata from package.json to manifest.json
// Note: manifest.json "id" is the Obsidian plugin identifier and is NOT synced
// from package.json "name" — they serve different purposes.
manifest.version = pkg.version;
manifest.author = pkg.author;
manifest.description = pkg.description;

// Only add a versions.json entry when the version actually changed
if (!versions[pkg.version]) {
  versions[pkg.version] = manifest.minAppVersion;
}

writeFileSync("manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
writeFileSync("versions.json", `${JSON.stringify(versions, null, 2)}\n`);

// Keep package-lock.json root version in sync (npm version does this, manual bumps don't)
const lockPath = "package-lock.json";
const lock = JSON.parse(readFileSync(lockPath, "utf8"));
if (lock.version !== pkg.version || lock.packages?.[""]?.version !== pkg.version) {
  lock.version = pkg.version;
  if (lock.packages?.[""]) lock.packages[""].version = pkg.version;
  writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
  console.log(`package-lock.json: synced version to ${pkg.version}`);
}

// Sync version badges in READMEs from manifest.json.
// Static shields.io badges avoid the 5-minute CDN cache lag of the dynamic
// GitHub Releases endpoint right after a release is published.
for (const readme of ["README.md", "README_zh-CN.md"]) {
  const original = readFileSync(readme, "utf8");
  const updated = original
    .replace(
      /https:\/\/img\.shields\.io\/(?:github\/v\/release\/nightfall-yl\/obsidian-astra\?label=version|badge\/version-[^()\s"'<>]+)/gi,
      `https://img.shields.io/badge/version-${manifest.version}-blue`
    )
    .replace(
      /(img\.shields\.io\/badge\/Obsidian-)[^()\s"'<>]+(%2B-[a-z]+\))/gi,
      `$1${manifest.minAppVersion}$2`
    );
  if (updated !== original) {
    writeFileSync(readme, updated);
    console.log(`${readme}: synced badges to ${manifest.version} / Obsidian ${manifest.minAppVersion}+`);
  }
}

// Sync the version table in docs/CODE_WIKI.md
const wikiPath = "docs/CODE_WIKI.md";
const wikiOriginal = readFileSync(wikiPath, "utf8");
const wikiUpdated = wikiOriginal
  .replace(/^(\|\s*版本\s*\|\s*)\d+\.\d+\.\d+/m, `$1${manifest.version}`)
  .replace(/^(\|\s*最低 Obsidian 版本\s*\|\s*)\d+\.\d+\.\d+/m, `$1${manifest.minAppVersion}`);
if (wikiUpdated !== wikiOriginal) {
  writeFileSync(wikiPath, wikiUpdated);
  console.log(`docs/CODE_WIKI.md: synced version table to ${manifest.version} / ${manifest.minAppVersion}`);
}