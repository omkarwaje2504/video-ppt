// Photographs every slide, first as in the PPT, then with 3D open. node tools/slides.mjs <outDir> [slide numbers]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const [out, ...only] = process.argv.slice(2), base = process.env.SITE ?? "http://localhost:3040", url = base + "/projects/glyreebrandplan"; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--force-color-profile=srgb"] });
const one = async (n) => {
  const p = await b.newPage({ viewport: { width: 1728, height: 972 } }), log = []; p.on("console", (m) => { if (m.type() === "error") log.push(m.text().slice(0, 200)); }); p.on("pageerror", (e) => log.push("PAGE " + e)); p.on("response", (r) => { if (r.status() >= 400) log.push(r.status() + " " + r.url()); });
  await p.goto(`${url}#${n}`); await p.waitForLoadState("networkidle"); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/s${n}.png` });
  let ms = "no 3D on this slide"; const o = p.locator(".open3d");
  if (await o.count()) { const t = Date.now(); await o.click(); try { await p.waitForFunction(() => { const m = [...document.querySelectorAll(".model")]; return m.length && m.every((x) => x.dataset.ready !== undefined); }, null, { timeout: 40000 }); ms = `3D open in ${Date.now() - t} ms`; } catch { ms = "3D NOT READY"; } await p.waitForTimeout(n === 10 ? 4500 : 2200); await p.screenshot({ path: `${out}/o${n}.png` }); }
  console.log(n, ms, "| errors:", [...new Set(log)].join(" | ") || "none"); await p.close();
};
const q = only.length ? only.map(Number) : Array.from({ length: 16 }, (_, i) => i + 1); await one(q.shift());
await Promise.all([0, 1, 2].map(async () => { while (q.length) await one(q.shift()); })); await b.close();
