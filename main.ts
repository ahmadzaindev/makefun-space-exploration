// VOIDWARD — build entry point (Node 22+/24, erasable TypeScript only).
// Reads src/index.html and writes the static, fully-offline game to game/,
// plus a compact dossier.json describing the entry.
// Run:  node main.ts        (Node >= 22.18 strips types natively;
//                             older 22.x: node --experimental-strip-types main.ts)
import { readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

interface Dossier {
  title: string;
  subtitle: string;
  author: string;
  version: string;
  entry: string;
  offline: boolean;
  externalRequests: number;
  objective: string;
  controls: Record<string, string>;
  features: string[];
  screenshots: string[];
  build: { command: string; node: string; source: string; outputBytes: number; builtAt: string };
}

const root: string = dirname(fileURLToPath(import.meta.url));
const srcPath: string = join(root, "src", "index.html");
const outDir: string = join(root, "game");
const outPath: string = join(outDir, "index.html");

const html: string = readFileSync(srcPath, "utf8");

// Safety net: the shipped game must stay fully offline (no CDN / network).
const externalRefs: string[] = [];
const refPattern = /(?:src|href)\s*=\s*["'](https?:)?\/\//gi;
let match: RegExpExecArray | null;
while ((match = refPattern.exec(html)) !== null) externalRefs.push(match[0]);
if (externalRefs.length > 0) {
  throw new Error("External resource references found (game must be offline): " + externalRefs.join(", "));
}
if (/\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(html)) {
  throw new Error("Network API usage found (game must be offline).");
}

mkdirSync(outDir, { recursive: true });
const banner: string =
  "<!-- VOIDWARD — Deep Space Artifact Survey · built by `node main.ts` from src/index.html · fully offline, no external assets -->\n";
writeFileSync(outPath, banner + html, "utf8");

const dossier: Dossier = {
  title: "VOIDWARD",
  subtitle: "Deep Space Artifact Survey",
  author: "Ahmad Zain",
  version: "1.0.0",
  entry: "index.html",
  offline: true,
  externalRequests: 0,
  objective:
    "Pilot the survey ship KV-1 Wanderer across the Meridian Reach: chart 8 worlds, land on alien surfaces, recover 5 lost artifacts, then dock at Meridian Station to win. Running out of hull — or drifting fuel-less with no tow left — ends the survey.",
  controls: {
    thrust: "W / ArrowUp / hold Mouse (Space also works)",
    steer: "Mouse aim, or A/D / ArrowLeft/ArrowRight",
    brake: "S / ArrowDown",
    boost: "Shift (drains energy)",
    interact: "E — land / dock / board derelict / take off",
    scan: "F — scan nearest planet (10 energy)",
    chart: "Tab — planet chart, click a world to set target",
    zoom: "Mouse wheel",
    tow: "T — emergency tow when out of fuel (2 uses, -250 score)",
    pauseMuteRestart: "P pause · M mute · R restart",
    surface: "A/D drive rover · Shift boost · E take off",
  },
  features: [
    "Free-flight space exploration across a 7000-unit star system with 8 procedurally painted planets",
    "Planet landings with driveable rover surface exploration, ruins, fuel crystals and hazard vents",
    "Fuel / energy / hull management, station docking, pickups, solar flares, asteroid field",
    "5 artifacts to recover + hidden derelict and shadow cache bonus discoveries",
    "Discovery log, planet chart with targets, live minimap, edge-of-screen navigation arrows",
    "Win screen with score breakdown and surveyor rating; lose screens for hull loss and stranding",
    "Procedural Canvas 2D art (starfields, nebulae, gradient planets, particles) and WebAudio synth sound",
    "Single static HTML file — works offline from file:// with zero network requests",
  ],
  screenshots: [
    "screenshots/01-star-map.png",
    "screenshots/02-planet-landing.png",
    "screenshots/03-hud-discovery-log.png",
    "screenshots/04-artifact-secured.png",
  ],
  build: {
    command: "node main.ts",
    node: ">=22.18 (type stripping) or 24",
    source: "src/index.html",
    outputBytes: statSync(outPath).size,
    builtAt: new Date().toISOString(),
  },
};
writeFileSync(join(outDir, "dossier.json"), JSON.stringify(dossier, null, 2) + "\n", "utf8");

console.log("VOIDWARD build complete");
console.log("  source : " + srcPath);
console.log("  output : " + outPath + " (" + dossier.build.outputBytes + " bytes)");
console.log("  dossier: " + join(outDir, "dossier.json"));
console.log("  offline check: PASS (no external refs, no network APIs)");
