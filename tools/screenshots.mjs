// Captures the 4 entry screenshots from the real built game in headless
// Chromium. The game exposes ?stage=map|surface|artifact|log hooks that place
// it in representative gameplay states; screenshots are genuine renders of
// game/index.html, not mockups.
// Run: node tools/screenshots.mjs   (uses playwright, or playwright-core +
// a Chromium from CHROMIUM_PATH / ~/.cache/ms-playwright)
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { readdirSync, existsSync } from "node:fs";
import { homedir } from "node:os";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const gameUrl = "file://" + join(root, "game", "index.html");
const shots = [
  ["map", "01-star-map.jpg"],
  ["surface", "02-planet-landing.jpg"],
  ["log", "03-hud-discovery-log.jpg"],
  ["artifact", "04-artifact-secured.jpg"],
];

async function loadChromium() {
  try {
    const pw = await import("playwright");
    return { chromium: pw.chromium, launchOpts: {} };
  } catch (e) { /* fall through to playwright-core */ }
  const core = await import("playwright-core");
  let exe = process.env.CHROMIUM_PATH || "";
  if (!exe) {
    const cache = join(homedir(), ".cache", "ms-playwright");
    if (existsSync(cache)) {
      for (const d of readdirSync(cache)) {
        const cand = join(cache, d, "chrome-linux", "chrome");
        if (d.startsWith("chromium") && existsSync(cand)) { exe = cand; break; }
      }
    }
  }
  if (!exe) throw new Error("No Chromium found. Install playwright, or set CHROMIUM_PATH.");
  return { chromium: core.chromium, launchOpts: { executablePath: exe } };
}

const { chromium, launchOpts } = await loadChromium();
const browser = await chromium.launch(launchOpts);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
for (const [stage, file] of shots) {
  await page.goto(gameUrl + "?stage=" + stage, { waitUntil: "load" });
  await page.waitForFunction(() => window.__VOIDWARD__ && window.__VOIDWARD__.ready);
  await page.waitForTimeout(1300);
  const out = join(root, "screenshots", file);
  await page.screenshot({ path: out, type: "jpeg", quality: 84 });
  console.log("captured", file, "(stage=" + stage + ")");
}
await browser.close();
console.log("done");
