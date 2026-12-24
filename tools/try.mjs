// Uses every control like a visitor would. node tools/try.mjs <outDir>
import { chromium } from "playwright-core";
const out = process.argv[2], base = process.env.SITE ?? "http://localhost:3040";
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const open = async (id) => { const p = await b.newPage({ viewport: { width: 1500, height: 940 } }); p.log = []; p.on("console", (m) => { if (m.type() === "error") p.log.push(m.text().slice(0, 200)); }); p.on("pageerror", (e) => p.log.push("PAGE " + e)); await p.goto(`${base}/projects/glyreebrandplan#${id}`); await p.waitForSelector(".canvas[data-ready]", { timeout: 40000 }); return p; };
const btn = (p, n) => p.getByRole("button", { name: n, exact: true }).click();
const shot = (p, n) => p.locator(".canvas").screenshot({ path: `${out}/${n}.png` });
const slide = (p, n, v) => p.getByLabel(n, { exact: true }).fill(String(v));
const same = async (p, f) => { const a = await p.locator(".canvas").screenshot(); await f(); return !a.equals(await p.locator(".canvas").screenshot()); };
const fps = (p) => p.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => { n++; performance.now() - t > 2000 ? r(Math.round(n / 2)) : requestAnimationFrame(f); }; f(); }));
const run = async (name, id, f) => { const p = await open(id); try { console.log(name, await f(p), "errors:", p.log.join(" | ") || "none"); } catch (e) { console.log(name, "FAILED", String(e).slice(0, 260)); } await p.close(); };
const jobs = [
  ["rotate", "first-dream", async (p) => { const c = await p.locator(".canvas canvas").boundingBox(), x = c.x + c.width / 2, y = c.y + c.height / 2; await btn(p, "PPT view"); await p.waitForTimeout(1300); return "turned: " + await same(p, async () => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 330, y + 20, { steps: 12 }); await p.mouse.up(); await p.mouse.wheel(0, -300); await p.waitForTimeout(900); await shot(p, "t-rotate"); }); }],
  ["tablet", "talking-tablet", async (p) => { await btn(p, "Next-patient bell"); await p.waitForTimeout(2500); await btn(p, "Ring the bell"); await slide(p, "Drawer", 0); await p.waitForTimeout(1500); await shot(p, "t-bell"); await btn(p, "Doctor caricature"); await p.waitForTimeout(2500); await slide(p, "Take apart", 1); await p.waitForTimeout(1800); await shot(p, "t-apart"); return "ok"; }],
  ["cards", "card-holder", async (p) => { await btn(p, "Vision"); await btn(p, "Lift and turn it over"); await p.waitForTimeout(2600); await shot(p, "t-card"); return "ok"; }],
  ["lamp", "sugar-lamp", async (p) => { await p.getByLabel("Write your own reminder").fill("Walk 30 minutes with me today"); await btn(p, "PPT view"); await p.waitForTimeout(1500); await shot(p, "t-lamp"); return "ok"; }],
  ["spinner", "spinner", async (p) => { await btn(p, "PPT view"); await btn(p, "Spin it"); await p.waitForSelector(".pair", { timeout: 15000 }); const t = (await p.locator(".pair").innerText()).replace(/\n/g, " / "); await p.waitForTimeout(500); await shot(p, "t-spin"); return t; }],
  ["mug", "magic-mug", async (p) => { await btn(p, "PPT view"); await btn(p, "Let it go cold"); await p.waitForTimeout(500); await shot(p, "t-mug"); await btn(p, "One mug"); await p.waitForTimeout(1500); await btn(p, "Pour hot coffee"); return "ok"; }],
  ["tent", "tent-card", async (p) => { await btn(p, "Pull one strip"); await btn(p, "Back"); await p.waitForTimeout(1500); await shot(p, "t-tent"); return "ok"; }],
  ["days", "special-days", async (p) => { await btn(p, "14 Nov Diabetes"); await p.waitForTimeout(2500); await slide(p, "Fold the plaque", 0.6); await btn(p, "PPT background"); await p.waitForTimeout(1500); await shot(p, "t-days"); await p.locator(".cards .card").nth(2).click(); await p.waitForTimeout(2500); return p.url().split("#")[1] + " / " + await p.locator(".about h2").innerText(); }],
];
await Promise.all([0, 1].map(async () => { while (jobs.length) await run(...jobs.shift()); }));
for (const id of ["sugar-lamp", "talking-tablet", "spinner"]) await run("speed", id, async (p) => id + " " + await fps(p) + " pictures a second");
await b.close();
