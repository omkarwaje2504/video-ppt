// Photographs the 3D products in the real site. node tools/shoot.mjs <outDir> name[:set[:view[:bg[:WxH]]]] ...
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const [out, ...jobs] = process.argv.slice(2), base = process.env.SITE ?? "http://localhost:3040";
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--force-color-profile=srgb"] });
let gpu = "";
const one = async (j) => {
  const [name, set = "", view = "", bg = "light", wh = "1100x900", apart = "0"] = j.split(":"), [id, tag = ""] = name.split("@"), [w, h] = wh.split("x").map(Number);
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }), log = [];
  p.on("console", (m) => { if (m.type() === "error" || (m.type() === "warning" && /THREE|shader/i.test(m.text()))) log.push(m.text().slice(0, 300)); }); p.on("pageerror", (e) => log.push("PAGE " + String(e).slice(0, 400)));
  const t = Date.now();
  await p.goto(`${base}/projects/glyreebrandplan?still=1&product=${id}&bg=${bg}&set=${encodeURIComponent(set)}&apart=${apart}${view ? "&view=" + view : ""}`);
  try { await p.waitForSelector(".still[data-ready]", { timeout: 45000 }); await p.waitForTimeout(500); } catch { log.push("NOT READY"); }
  gpu ||= await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"), e = g?.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?"; });
  await p.screenshot({ path: `${out}/${id}${tag ? "@" + tag : ""}.png`, omitBackground: bg === "none" }); console.log(id, tag, Date.now() - t, "ms", [...new Set(log)].join(" | ")); await p.close();
};
const q = [...jobs]; await one(q.shift()); await Promise.all([0, 1, 2].map(async () => { while (q.length) await one(q.shift()); }));
console.log("GPU:", gpu); await b.close();
