// Thermal Skiff hand-in for make.fun (Node 22, standard library
// only). The grader runs this file twice; both runs copy the
// playable game and its screenshots into the output folder and
// write dossier.json with the vendored make.fun helper, byte for
// byte the same each time. Locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// To play, open game/index.html in a desktop browser.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(out, "screenshots"), {
    recursive: true,
  });
}

// The caps the make.fun scorer applies to a game dossier: how
// much source text it reads, how many screenshots and how large
// each may be, and the size of the whole game tree.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
console.log("Thermal Skiff dossier ready:", join(out, "dossier.json"));
console.log("Three valleys, brass hoops, sun motes, rising air,");
console.log("storm clouds, rock spires and one gentle landing strip.");
