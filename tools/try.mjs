// Uses the site like a visitor: opens 3D, drags, turns pages, uses a phone. node tools/try.mjs <outDir>
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const out = process.argv[2], base = process.env.SITE ?? "http://localhost:3040", url = base + "/projects/glyreebrandplan"; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = async (to, opt = {}) => {
  const c = await b.newContext({ viewport: { width: 1536, height: 864 }, ...opt }), p = await c.newPage(); p.log = [];
  p.on("console", (m) => { if (m.type() === "error") p.log.push(m.text().slice(0, 200)); }); p.on("pageerror", (e) => p.log.push("PAGE " + e)); p.on("response", (r) => { if (r.status() >= 400) p.log.push(r.status() + " " + r.url()); });
  await p.goto(to); await p.waitForLoadState("networkidle"); p.setDefaultTimeout(12000); return p;
};
const open3d = async (p, wait = 1500) => { await p.getByRole("button", { name: "Open in 3D" }).click(); await p.waitForFunction(() => { const m = [...document.querySelectorAll(".model")]; return m.length && m.every((x) => x.dataset.ready !== undefined); }, null, { timeout: 40000 }); await p.waitForTimeout(wait); };
const drag = async (p, i, dx, dy) => { const r = await p.locator(".grab").nth(i).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx * r.width, y + dy * r.height, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(1100); };
const pic = (p) => p.locator(".model").first().screenshot();
const models = (p) => p.locator(".model").count(), num = (p) => p.evaluate(() => location.hash);
const jobs = {
  drag: async () => {
    const p = await page(url + "#2"); await open3d(p, 4200); const a = await pic(p); await p.waitForTimeout(700); const still = a.equals(await pic(p));
    await drag(p, 0, 0, 0.45); const upDown = a.equals(await pic(p)); await p.mouse.wheel(0, 500); await p.waitForTimeout(400); const wheel = a.equals(await pic(p));
    await drag(p, 0, -0.4, 0); const side = !a.equals(await pic(p)); await p.screenshot({ path: `${out}/drag.png` });
    return `stands still by itself: ${still} | up-down drag ignored: ${upDown} | wheel ignored: ${wheel} | left-right drag turns: ${side}`;
  },
  close: async (r = []) => {
    const p = await page(url + "#2"); await open3d(p, 300); r.push(`open ${await models(p)}`); await p.getByRole("button", { name: "Next" }).click(); await p.waitForTimeout(400); r.push(`next page ${await num(p)}: ${await models(p)} models, picture back`);
    await p.getByRole("button", { name: "Back" }).click(); await p.waitForTimeout(400); r.push(`back on ${await num(p)}: ${await models(p)} models, gone pictures ${await p.locator(".gone").count()}`); await open3d(p, 300); await p.getByRole("button", { name: "Close 3D" }).click(); await p.waitForTimeout(300); r.push(`Close 3D: ${await models(p)}`);
    await p.keyboard.press("End"); await p.waitForTimeout(200); r.push(`End ${await num(p)}`); await p.keyboard.press("PageDown"); r.push(`stays ${await num(p)}`); await p.keyboard.press("Home"); await p.waitForTimeout(200); r.push(`Home ${await num(p)}, 3D button there: ${await p.locator(".open3d").count()}`); return r.join(" | ") + errs(p);
  },
  side: async () => { const p = await page(url + "#13"); await open3d(p, 600); const a = await pic(p); const r = await p.locator(".grab").first().boundingBox(); await p.mouse.move(r.x + r.width * 0.97, r.y + r.height * 0.5); await p.mouse.down(); await p.mouse.move(r.x + r.width * 0.5, r.y + r.height * 0.5, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(900); return `edge next to the second product can be dragged: ${!a.equals(await pic(p))}` + errs(p); },
  all: async (r = []) => {                                              // every product turned a quarter and a half
    const p = await page(url + "#2");
    for (const n of [2, 3, 4, 7, 11, 12]) { await p.evaluate((n) => { location.hash = n; }, n); await p.waitForTimeout(300); await open3d(p, 500); const k = await p.locator(".grab").count(); for (let i = 0; i < k; i++) await drag(p, i, -0.27, 0); await p.screenshot({ path: `${out}/q${n}.png` }); r.push(n); }
    return "turned on slides " + r.join(" ") + errs(p);
  },
  home: async () => { const p = await page(base + "/"); await p.screenshot({ path: `${out}/home.png` }); await p.locator("a.card").nth(4).click(); await p.waitForSelector(".slide:not([hidden]) h1"); await p.waitForTimeout(500); const a = `${await num(p)} ${await p.locator(".slide:not([hidden]) h1").innerText()}`; return "fifth card opens " + a + errs(p); },
  phone: async () => {
    const p = await page(url + "#13", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await open3d(p, 900); await p.screenshot({ path: `${out}/phone.png` });
    const c = await p.context().newCDPSession(p), sw = async (x0, x1, y) => { const t = (type, x) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] }); await t("touchStart", x0); for (let i = 1; i <= 8; i++) await t("touchMove", x0 + ((x1 - x0) * i) / 8); await t("touchEnd"); await p.waitForTimeout(700); };
    const r = await p.locator(".grab").first().boundingBox(), a = await pic(p); await sw(r.x + r.width * 0.8, r.x + r.width * 0.3, r.y + r.height / 2); const turned = !a.equals(await pic(p)), same = await num(p); await p.screenshot({ path: `${out}/phone2.png` });
    await sw(320, 120, r.y - 60); const next = await num(p), left = await models(p); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/phone-wide.png` });
    return `finger turns the model: ${turned}, stays on ${same} | swipe on the slide: ${next}, models ${left} | sideways overflow ${await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)}` + errs(p);
  },
};
const errs = (p) => " | errors: " + ([...new Set(p.log)].join(" / ") || "none");
const q = Object.keys(jobs).filter((k) => !process.argv[3] || process.argv.slice(3).includes(k));
await Promise.all([0, 1].map(async () => { while (q.length) { const k = q.shift(); try { console.log(k + ":", await jobs[k]()); } catch (e) { console.log(k + ": FAILED", String(e).slice(0, 400)); } } })); await b.close();
