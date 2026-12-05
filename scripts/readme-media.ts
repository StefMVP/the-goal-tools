// README media from the public sample data: banner, app captures in light and dark frames, and the dice game demo.
// Usage: bun scripts/readme-media.ts   -> docs/readme/
// Needs Bun (installs playwright-core on first run), Chromium (CHROMIUM, default /usr/bin/chromium), ImageMagick and ffmpeg with libwebp.
import { chromium, type Locator, type Page } from "playwright-core";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const ROOT = join(import.meta.dir, "..");
const OUT = join(ROOT, "docs/readme");
const tmp = mkdtempSync(join(tmpdir(), "goal-media-"));
mkdirSync(OUT, { recursive: true });

const run = (cmd: string[], opts: { tty?: boolean } = {}) => {
  // tty: run under a pseudo-terminal, so the CLI prints its text output and not JSON.
  const full = opts.tty ? ["python3", "-c", "import pty,sys; pty.spawn(sys.argv[1:])", ...cmd] : cmd;
  const r = Bun.spawnSync(full, { cwd: ROOT });
  if (r.exitCode) throw new Error(`${cmd.join(" ")}: ${r.stderr}`);
  return r.stdout.toString().replace(/\r/g, "");
};
const goal = (...args: string[]) => JSON.parse(run(["python3", "bin/goal", "--json", ...args]));

// Serve app/ and local/runs.js. Private cases (local/cases.js) are never served.
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch(req) {
    const path = decodeURIComponent(new URL(req.url).pathname);
    const js = { headers: { "content-type": "text/javascript" } };
    if (path === "/local/cases.js") return new Response("", js);
    if (path === "/local/runs.js") return new Response(existsSync(join(ROOT, path)) ? Bun.file(join(ROOT, path)) : "", js);
    if (!path.startsWith("/app/") || path.includes("..")) return new Response("not found", { status: 404 });
    return new Response(Bun.file(join(ROOT, path)));
  },
});
const base = `http://127.0.0.1:${server.port}`;
const appUrl = (fileUrl: string) => `${base}/app/index.html#${fileUrl.split("#")[1]}`;

// Real results from the CLI on the sample data.
const finder = goal("--show", "analyze", "examples/demo-crm/inputs/deals.csv", "--unit", "deal");
const flow = goal("--show", "flow", "--stages", "examples/demo-crm/stages.json");
const mix = goal("--show", "mix", "examples/pq.json");
const cloudDoc = join(tmp, "cloud.json");
writeFileSync(cloudDoc, run(["python3", "bin/goal", "cloud", "new"]));
const cloudSvg = run(["python3", "bin/goal", "cloud", "render", cloudDoc, "--format", "svg"]);
const term = run(["bin/goal", "analyze", "examples/demo-crm/inputs/deals.csv", "--unit", "deal"], { tty: true });

const VW = 1440, VH = 900;
const CHROME = {
  light: { bar: "#eef0f3", border: "#d0d4da", pill: "#ffffff", text: "#4b5361", dot: "#c5cad1" },
  dark: { bar: "#24292f", border: "#3d444d", pill: "#161b22", text: "#9198a1", dot: "#4b535d" },
};
type Theme = keyof typeof CHROME;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// A browser window around an iframe at the real app viewport.
const frameHtml = (theme: Theme, label: string, body: string) => {
  const c = CHROME[theme];
  return `<!doctype html><style>
  *{margin:0;box-sizing:border-box}html,body{background:transparent}
  body{padding:24px;font:13px system-ui,sans-serif}
  .win{width:${VW + 2}px;border:1px solid ${c.border};border-radius:12px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,.22)}
  .bar{height:40px;background:${c.bar};border-bottom:1px solid ${c.border};display:flex;align-items:center;padding:0 14px;gap:8px;position:relative}
  .dot{width:12px;height:12px;border-radius:50%;background:${c.dot}}
  .pill{position:absolute;left:50%;transform:translateX(-50%);min-width:360px;text-align:center;padding:5px 16px;border-radius:8px;background:${c.pill};color:${c.text}}
  .view{width:${VW}px;height:${VH}px;background:#fff;display:block;border:0}
  </style><div class="win"><div class="bar"><i class="dot"></i><i class="dot"></i><i class="dot"></i><span class="pill">${esc(label)}</span></div>${body}</div>`;
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium" });
const page = await browser.newPage({ viewport: { width: VW + 50, height: VH + 92 }, deviceScaleFactor: 1.5 });

const showApp = async (page: Page, theme: Theme, url: string) => {
  const tab = url.split("#")[1].split("?")[0];
  await page.setContent(frameHtml(theme, `the-goal/app/index.html#${tab}`, `<iframe class="view" src="${url}"></iframe>`));
  const f = page.frameLocator("iframe");
  await f.locator("main#view h1, main#view .verdict, main#view svg").first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(1500);
};
const shot = async (name: string) => {
  const f = join(OUT, `${name}.png`);
  await page.screenshot({ path: f, omitBackground: true });
  run(["magick", f, "-strip", f]);
};

// ---------- stills, both themes ----------
const stills: [string, string][] = [["finder", appUrl(finder.url)], ["flow", appUrl(flow.url)], ["mix", appUrl(mix.url)]];
for (const theme of ["light", "dark"] as Theme[]) {
  for (const [name, url] of stills) {
    await showApp(page, theme, url);
    await shot(`${name}-${theme}`);
  }
  await page.setContent(frameHtml(theme, "goal cloud render cloud.json --format svg",
    `<div class="view" style="display:flex;align-items:center;justify-content:center;padding:40px">${cloudSvg.replace("<svg ", '<svg style="width:100%;height:auto" ')}</div>`));
  await page.waitForTimeout(300);
  await shot(`cloud-${theme}`);
}

// ---------- demo: the dice game, play 20 rounds, then add the rope ----------
const dice = "/dice?n=5&rounds=20&seed=7&init=4&slow=1&hp=3&lo=1&hi=4&r=1";
const demo = await browser.newPage({ viewport: { width: VW + 50, height: VH + 92 }, deviceScaleFactor: 1 });
await showApp(demo, "dark", `${base}/app/index.html#${dice}`);
const app = demo.frameLocator("iframe");
const ring = async (target: Locator) => {
  // A click mark that shows where the demo clicks.
  await target.evaluate((el: HTMLElement) => {
    const r = el.getBoundingClientRect(), d = document.createElement("div");
    d.style.cssText = `position:fixed;left:${r.left + r.width / 2 - 22}px;top:${r.top + r.height / 2 - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(37,99,235,.18);border:2px solid rgba(37,99,235,.7);z-index:9999;pointer-events:none;transition:transform .4s,opacity .4s`;
    document.body.append(d);
    setTimeout(() => { d.style.transform = "scale(1.5)"; d.style.opacity = "0"; }, 250);
    setTimeout(() => d.remove(), 800);
  });
  await demo.waitForTimeout(300);
};
const frames: { f: string; t: number }[] = [];
let recording = true;
const recorder = (async () => {
  while (recording) {
    const f = join(tmp, `f${String(frames.length).padStart(4, "0")}.png`);
    await demo.screenshot({ path: f, omitBackground: true });
    frames.push({ f, t: performance.now() });
  }
})();
await demo.waitForTimeout(1500);
const play = app.locator(".dc-play");
await ring(play);
await play.click();
await app.locator(".dc-play", { hasText: "Play" }).waitFor({ timeout: 20000 });
await demo.waitForTimeout(1500);
const rope = app.locator("label", { hasText: /^rope$/ }).locator("input");
await ring(rope);
await rope.check();
await demo.waitForTimeout(2500);
recording = false;
await recorder;

const list = frames.map((x, i) => `file '${x.f}'\nduration ${(((frames[i + 1]?.t ?? x.t + 1500) - x.t) / 1000).toFixed(3)}`).join("\n");
writeFileSync(join(tmp, "frames.txt"), `${list}\nfile '${frames.at(-1)!.f}'\n`);
run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(tmp, "frames.txt"),
  "-vf", "fps=20,scale=1000:-1:flags=lanczos", "-c:v", "libwebp_anim", "-lossless", "0", "-quality", "82", "-loop", "0", join(OUT, "demo.webp")]);

// ---------- banner ----------
const img = (f: string) => `data:image/png;base64,${readFileSync(join(OUT, f)).toString("base64")}`;
const lines = term.trimEnd().split("\n").slice(0, 6).map(esc).join("\n");
const bpage = await browser.newPage({ viewport: { width: 1280, height: 560 }, deviceScaleFactor: 2 });
await bpage.setContent(`<!doctype html><style>
  *{margin:0;box-sizing:border-box}body{width:1280px;height:560px;overflow:hidden;background:#0f1216;color:#f3f4f6;font-family:system-ui,sans-serif;position:relative}
  .glow{position:absolute;inset:0;background:radial-gradient(640px 420px at 85% 20%,rgba(194,53,42,.20),transparent 70%),radial-gradient(560px 380px at 0% 100%,rgba(31,138,76,.14),transparent 70%)}
  .copy{position:absolute;left:72px;top:128px;width:470px}
  .mark{display:flex;align-items:center;gap:12px;font:600 22px Georgia,serif;color:#d1d5db}
  .bars{display:flex;align-items:flex-end;gap:4px;height:30px}.bars i{width:8px;border-radius:2px;background:#6b7280}.bars i.c{background:#e5483b}
  h1{font:700 54px/1.06 Georgia,serif;letter-spacing:-.02em;margin:26px 0 18px}h1 span{color:#f0614f}
  p{font-size:20px;line-height:1.45;color:#a1a7b0}
  .shot{position:absolute;left:590px;top:44px;width:660px;filter:drop-shadow(0 24px 40px rgba(0,0,0,.5))}
  .term{position:absolute;left:556px;top:366px;width:560px;background:#161b22;border:1px solid #3d444d;border-radius:10px;box-shadow:0 24px 40px rgba(0,0,0,.55);overflow:hidden}
  .term .bar{height:24px;display:flex;align-items:center;gap:6px;padding:0 10px;background:#24292f;border-bottom:1px solid #3d444d}.term .bar i{width:9px;height:9px;border-radius:50%;background:#4b535d}
  pre{padding:10px 14px 12px;font-family:"DejaVu Sans Mono",Menlo,monospace;font-size:10px;line-height:1.6;color:#d1d5db;white-space:pre}pre b{color:#7ee2a8;font-weight:600}
  </style><div class="glow"></div>
  <div class="copy"><div class="mark"><span class="bars"><i style="height:22px"></i><i style="height:30px"></i><i class="c" style="height:12px"></i><i style="height:26px"></i></span>The Goal toolkit</div>
  <h1>Find the <span>constraint</span>.<br>Then fix it.</h1>
  <p>Theory of Constraints as a CLI, an agent skill and a browser app with visual reports.</p></div>
  <img class="shot" src="${img("finder-dark.png")}">
  <div class="term"><div class="bar"><i></i><i></i><i></i></div><pre><b>$ goal analyze deals.csv</b>\n${lines}</pre></div>`);
await bpage.waitForTimeout(500);
const bannerRaw = join(tmp, "banner.png");
await bpage.screenshot({ path: bannerRaw });
run(["magick", bannerRaw, "(", "+clone", "-alpha", "extract", "-fill", "black", "-colorize", "100", "-fill", "white", "-draw", "roundrectangle 0,0 %[fx:w-1],%[fx:h-1] 36,36", ")",
  "-alpha", "off", "-compose", "CopyOpacity", "-composite", "-strip", join(OUT, "banner.png")]);

await browser.close();
server.stop(true);
console.log(`${frames.length} demo frames -> ${OUT}`);
