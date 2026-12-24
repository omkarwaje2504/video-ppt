// Screens of the site itself. node tools/pages.mjs <outDir>
import { chromium } from "playwright-core";
const out = process.argv[2], base = process.env.SITE ?? "http://localhost:3040";
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const go = async (name, url, w, h, full = false, act) => {
  const p = await b.newPage({ viewport: { width: w, height: h } }), log = []; p.on("console", (m) => { if (m.type() === "error") log.push(m.text().slice(0, 200)); }); p.on("pageerror", (e) => log.push("PAGE " + e)); p.on("response", (r) => { if (r.status() >= 400) log.push(r.status() + " " + r.url()); });
  await p.goto(base + url); if (url !== "/") await p.waitForSelector("[data-ready]", { timeout: 40000 }); await p.waitForTimeout(900); if (act) await act(p);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: full }); console.log(name, "sideways overflow:", over, "errors:", log.join(" | ") || "none"); await p.close();
};
await Promise.all([
  go("home", "/", 1600, 1000), go("project", "/projects/glyreebrandplan", 1600, 1000, true),
  go("compare", "/projects/glyreebrandplan#talking-tablet", 1600, 900, false, async (p) => { await p.getByRole("button", { name: "Compare with PPT" }).click(); await p.waitForTimeout(1800); }),
  go("phone", "/projects/glyreebrandplan#spinner", 390, 844, true),
]);
await b.close();
