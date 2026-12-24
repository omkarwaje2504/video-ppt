// Home page links, full screen and page address. node tools/links.mjs
import { chromium } from "playwright-core";
const base = process.env.SITE ?? "http://localhost:3040";
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1500, height: 940 } }), log = []; p.on("pageerror", (e) => log.push(String(e)));
await p.goto(base + "/"); const hrefs = await p.locator("a.card").evaluateAll((a) => a.map((x) => x.getAttribute("href"))); console.log(hrefs.length, "product links:", hrefs.join(" "));
await p.getByRole("link", { name: "Open project" }).click(); await p.waitForSelector(".canvas[data-ready]", { timeout: 40000 }); console.log("open project ->", p.url(), "|", await p.locator(".about h2").innerText());
await p.goto(base + "/"); await p.locator("a.card").nth(4).click(); await p.waitForSelector(".canvas[data-ready]", { timeout: 40000 }); console.log("fifth card ->", await p.locator(".about h2").innerText());
await p.getByRole("button", { name: "Full screen" }).click(); await p.waitForTimeout(800); console.log("full screen on:", await p.evaluate(() => !!document.fullscreenElement));
console.log("errors:", log.join(" | ") || "none"); await b.close();
