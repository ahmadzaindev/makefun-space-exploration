// Headless playtest: drives the real game to a win (5 artifacts + dock),
// exercises tutorial, rover upgrades and every random event kind.
// Run: node tools/test-win.mjs
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { readdirSync, existsSync } from "node:fs";
import { homedir } from "node:os";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const gameUrl = "file://" + join(root, "game", "index.html");

async function loadChromium() {
  try { const pw = await import("playwright"); return { chromium: pw.chromium, launchOpts: {} }; } catch (e) {}
  const core = await import("playwright-core");
  let exe = process.env.CHROMIUM_PATH || "";
  if (!exe) {
    const cache = join(homedir(), ".cache", "ms-playwright");
    if (existsSync(cache)) for (const d of readdirSync(cache)) {
      const cand = join(cache, d, "chrome-linux", "chrome");
      if (d.startsWith("chromium") && existsSync(cand)) { exe = cand; break; }
    }
  }
  if (!exe) throw new Error("No Chromium found");
  return { chromium: core.chromium, launchOpts: { executablePath: exe } };
}

let failures = 0;
function check(name, ok, extra = "") {
  console.log((ok ? "PASS" : "FAIL") + "  " + name + (extra ? "  — " + extra : ""));
  if (!ok) failures++;
}

const { chromium, launchOpts } = await loadChromium();
const browser = await chromium.launch(launchOpts);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on("pageerror", e => errors.push("pageerror: " + e.message));
page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });

await page.goto(gameUrl, { waitUntil: "load" });
await page.waitForFunction(() => window.__VOIDWARD__ && window.__VOIDWARD__.ready);
const ev = (fn, arg) => page.evaluate(fn, arg);
const waitState = (expr, timeout = 8000) =>
  page.waitForFunction(new Function("const G=window.__VOIDWARD__.state; return (" + expr + ");"), null, { timeout });

await ev(() => { window.__VOIDWARD__.start(); window.__VOIDWARD__.state.eventT = 99999; });
check("start: mode space", await ev(() => window.__VOIDWARD__.state.mode === "space"));
check("start: auto-target Verdania", await ev(() => window.__VOIDWARD__.state.target && window.__VOIDWARD__.state.target.name === "Verdania"));
check("start: coach step 1 visible", await ev(() => document.getElementById("coach").style.display === "block" && document.getElementById("coach").textContent.includes("Step 1")));
check("start: mission tracker rendered", await ev(() => document.getElementById("mission-list").children.length === 5));

await page.keyboard.down("w"); await page.waitForTimeout(450); await page.keyboard.up("w");
check("tutorial: thrust advances to step 2", await ev(() => window.__VOIDWARD__.state.tutorial.step >= 1));

const ARTIFACT_WORLDS = ["Verdania", "Cindral", "Glaciem", "Aurelia", "Nyxara"];
for (const name of ARTIFACT_WORLDS) {
  await ev((n) => {
    const G = window.__VOIDWARD__.state;
    const p = G.planets.find(q => q.name === n);
    G.ship.x = p.x + p.r + 70; G.ship.y = p.y; G.ship.vx = 0; G.ship.vy = 0;
    G.fuel = Math.max(G.fuel, 60); G.hull = Math.max(G.hull, 80); G.energy = 100;
  }, name);
  await ev(() => window.__VOIDWARD__.api.scan());
  await page.waitForTimeout(150);
  check(name + ": scanned", await ev((n) => window.__VOIDWARD__.state.planets.find(q => q.name === n).scanned, name));
  await ev(() => window.__VOIDWARD__.api.interact());
  await waitState("G.mode==='surface'");
  check(name + ": landed", true);
  if (name === "Verdania") {
    await ev(() => { const G = window.__VOIDWARD__.state; G.surface.roverX = G.surface.pod.x; });
    await waitState("G.upgrades.siphon===true", 4000);
    check("upgrade pod: Crystal Siphon collected", true);
    check("upgrade chip lit", await ev(() => document.getElementById("up-siphon").classList.contains("on")));
  }
  await ev(() => { const G = window.__VOIDWARD__.state; G.surface.roverX = G.surface.artifactX; });
  await waitState("G.planets.find(q=>q.name==='" + name + "').artifactTaken===true", 4000);
  check(name + ": artifact recovered", true);
  await ev(() => window.__VOIDWARD__.api.interact());
  await waitState("G.mode==='space'");
}
check("all 5 artifacts aboard", await ev(() => window.__VOIDWARD__.api.artifactCount() === 5));
check("tutorial: final dock step", await ev(() => window.__VOIDWARD__.state.tutorial.step === 5));

for (const kind of ["ion", "signal", "supply", "meteors"]) {
  await ev((k) => window.__VOIDWARD__.api.triggerEvent(k), kind);
  await page.waitForTimeout(500);
  check("event runs: " + kind, errors.length === 0, errors.join("; "));
}
await ev(() => window.__VOIDWARD__.api.triggerEvent("comet"));
await ev(() => {
  const G = window.__VOIDWARD__.state;
  const p = G.planets.find(q => q.name === "Ferrum");
  G.ship.x = p.x + p.r + 70; G.ship.y = p.y; G.ship.vx = 0; G.ship.vy = 0; G.energy = 40;
});
await ev(() => window.__VOIDWARD__.api.scan());
await page.waitForTimeout(200);
check("comet bonus: energy refilled by scan", await ev(() => window.__VOIDWARD__.state.energy >= 99 && window.__VOIDWARD__.state.comet.scanned));

await ev(() => { const G = window.__VOIDWARD__.state; G.ship.x = 0; G.ship.y = 170; G.ship.vx = 0; G.ship.vy = 0; });
await ev(() => window.__VOIDWARD__.api.interact());
await waitState("G.mode==='win'", 8000);
check("WIN: docked with 5 artifacts", true);
await page.waitForTimeout(1200);
check("WIN: end screen shown", await ev(() => !document.getElementById("end-screen").classList.contains("hidden")));
check("WIN: score positive", await ev(() => window.__VOIDWARD__.state.score > 3000), await ev(() => "score=" + window.__VOIDWARD__.state.score));
check("WIN: mission tracker complete", await ev(() => document.querySelectorAll("#mission-list li.done").length === 5));

for (const [stage, mode] of [["map", "space"], ["surface", "surface"], ["artifact", "surface"], ["log", "space"]]) {
  await page.goto(gameUrl + "?stage=" + stage, { waitUntil: "load" });
  await page.waitForFunction(() => window.__VOIDWARD__ && window.__VOIDWARD__.ready);
  await page.waitForTimeout(400);
  check("stage " + stage + ": mode " + mode, await ev((m) => window.__VOIDWARD__.state.mode === m, mode));
}
check("no page errors overall", errors.length === 0, errors.join("; "));

await browser.close();
console.log(failures === 0 ? "\nALL TESTS PASSED" : "\n" + failures + " FAILURE(S)");
process.exit(failures === 0 ? 0 : 1);
