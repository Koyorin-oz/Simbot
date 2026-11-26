/**
 * Résout le vrai point d'entrée selon l'arborescence du container :
 * - Pebble option 2 : code sous ./Simbot-main/src/
 * - Dépôt plat : ./src/
 *
 * Avant chargement de l'app : .env (sans dotenv) + prisma generate si le CLI est présent
 * (Pebble lance parfois `node index.js` sans `npm start`, donc sans postinstall / sans && dans start).
 */
const fs = require("fs");
const path = require("path");

require("./load-env.js");

try {
  require("./prisma-boot.js").ensurePrismaGenerated();
} catch (e) {
  console.error("[BOOT]", e?.message || e);
  throw e;
}

const candidates = [
  path.join(__dirname, "Simbot-main", "src", "index.js"),
  path.join(__dirname, "src", "index.js"),
];

const entry = candidates.find((p) => fs.existsSync(p));
if (!entry) {
  throw new Error(
    `SimBot: entrypoint not found. Looked for: ${candidates.join(", ")}`
  );
}

require(entry);
