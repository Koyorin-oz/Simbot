/**
 * Exécute prisma generate une fois par process (utile si l'hébergeur lance node src/index.js sans load-app.js).
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

let ran = false;

function ensurePrismaGenerated() {
  if (ran) return;
  ran = true;
  const win = process.platform === "win32";
  const bin = path.join(__dirname, "node_modules", ".bin", win ? "prisma.cmd" : "prisma");
  if (!fs.existsSync(bin)) {
    console.warn("[BOOT] Prisma CLI introuvable — exécute `npm install` à la racine du container.");
    return;
  }
  const r = spawnSync(bin, ["generate"], {
    cwd: __dirname,
    stdio: "inherit",
    env: process.env,
    shell: win
  });
  if (r.error) throw r.error;
  if (r.status !== 0) {
    throw new Error(`prisma generate a échoué (code ${r.status})`);
  }
}

module.exports = { ensurePrismaGenerated };
