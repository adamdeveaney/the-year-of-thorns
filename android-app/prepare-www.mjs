import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const wwwDir = path.join(__dirname, "www");

const ASSET_EXTS = new Set([".png", ".jpg", ".jpeg", ".jfif", ".webp", ".gif", ".svg", ".mp3", ".ogg", ".wav"]);
const SKIP_DIRS = new Set(["v6_backup", ".git", "node_modules", "Archive", "Band_Concepts"]);

fs.rmSync(wwwDir, { recursive: true, force: true });
fs.mkdirSync(wwwDir, { recursive: true });

const mobileHtml = path.join(repoRoot, "mobile.html");
if (!fs.existsSync(mobileHtml)) {
  throw new Error("mobile.html not found at repo root!");
}
fs.copyFileSync(mobileHtml, path.join(wwwDir, "index.html"));

let fileCount = 1;
let totalBytes = fs.statSync(mobileHtml).size;

// 1. Copy all root-level media/image assets (sprites, taprooms, courtyards, maps, etc.)
for (const entry of fs.readdirSync(repoRoot, { withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const ext = path.extname(entry.name).toLowerCase();
  if (!ASSET_EXTS.has(ext)) continue;
  const src = path.join(repoRoot, entry.name);
  const dst = path.join(wwwDir, entry.name);
  fs.copyFileSync(src, dst);
  fileCount++;
  totalBytes += fs.statSync(src).size;
}

// 2. Recursively copy required asset subdirectories
function copyDir(relDir) {
  const srcRoot = path.join(repoRoot, relDir);
  if (!fs.existsSync(srcRoot)) return;
  const dstRoot = path.join(wwwDir, relDir);
  fs.mkdirSync(dstRoot, { recursive: true });
  for (const entry of fs.readdirSync(srcRoot, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const src = path.join(srcRoot, entry.name);
    const dst = path.join(dstRoot, entry.name);
    if (entry.isDirectory()) {
      copyDir(path.join(relDir, entry.name));
    } else if (entry.isFile()) {
      fs.copyFileSync(src, dst);
      fileCount++;
      totalBytes += fs.statSync(src).size;
    }
  }
}

for (const dir of ["src/ui", "Audio", "Hero_Variants", "Band_Sheets"]) {
  copyDir(dir);
}

const mb = (totalBytes / (1024 * 1024)).toFixed(1);
console.log(`Prepared android-app/www: ${fileCount} files (${mb} MB) bundled for 100% offline APK.`);
