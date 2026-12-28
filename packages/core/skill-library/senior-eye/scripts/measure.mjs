#!/usr/bin/env node
// senior-eye measurement engine. Renders a page in headless Chrome (never the developer's own window),
// measures it, and writes numbers the review judges against. Needs Node 22+ and Google Chrome or Chromium.
//
// Measure:   node measure.mjs <url-or-html-file> [--out DIR] [--widths 1440,390]
//            -> DIR/measure-<w>.json, DIR/shot-<w>.png, and a one-screen summary on stdout
// Signals:   node measure.mjs <url> --signals findings.json [--out DIR] -> DIR/signals.json (designer arm)
// Annotate:  node measure.mjs <url-or-html-file> --annotate findings.json [--out DIR]
//            findings.json: [{"id":"F1","selector":".hero h1","label":"Italic headline part","width":1440}]
//            -> DIR/slop-report-visual.html with one marked crop per finding
//
//            reads the page's name from DIR/page.json ({"name": "..."}), never from the command line
//
// Exit codes: 0 ok, 1 bad input or unexpected error, 2 no Chrome found, 3 page did not load, 4 the page took too long.

import { renderVisual, agentParts, fillFromReport, noticesFrom } from "./report.mjs";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const target = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!target) { console.error("usage: node measure.mjs <url-or-html-file> [--out DIR] [--widths 1440,390] [--annotate findings.json]"); process.exit(1); }
const url = /^https?:|^file:/.test(target) ? target : pathToFileURL(resolve(target)).href;
const outDir = resolve(opt("--out", ".slop"));
const widths = opt("--widths", "1440,390").split(",").map(Number);
const annotate = opt("--annotate", null);
const signalsArg = opt("--signals", null);
const agentArg = opt("--agent", "slop-report.md");
mkdirSync(outDir, { recursive: true });
// screenshots may show private screens: keep them out of the project's git; decisions.md is meant to be shared
if (basename(outDir) === ".slop" && !existsSync(join(outDir, ".gitignore"))) writeFileSync(join(outDir, ".gitignore"), "*\n!decisions.md\n");
// ids become file names
const readFindings = (file) => {
  const list = JSON.parse(readFileSync(resolve(file), "utf8"));
  const bad = list.find((f) => !/^[\w.-]+$/.test(String(f.id)));
  if (bad) { console.error(`invalid finding id ${JSON.stringify(bad.id)}: use letters, numbers, ".", "_" or "-"`); process.exit(1); }
  return list;
};
const findings = annotate || signalsArg ? readFindings(signalsArg || annotate) : [];

const CHROMES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].filter(Boolean);
const chromePath = CHROMES.find((p) => existsSync(p));
if (!chromePath) { console.log(JSON.stringify({ error: "no-chrome", hint: "review from code and mark findings code-read" })); process.exit(2); }

const profile = mkdtempSync(join(tmpdir(), "senior-eye-"));
const chrome = spawn(chromePath, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio", "--no-first-run",
  "--no-default-browser-check", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });

// "exit" also fires on process.exit and uncaught errors, so only a SIGKILL can leave Chrome or its profile behind
process.on("exit", () => {
  chrome.kill("SIGKILL");
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch {}
});
for (const [sig, code] of [["SIGINT", 130], ["SIGTERM", 143], ["SIGHUP", 129]]) process.on(sig, () => process.exit(code));
const tooLong = (detail) => { console.log(JSON.stringify({ error: "timeout", detail })); process.exit(4); };
const TOTAL_MS = 300000, CALL_MS = 60000, MAX_SCROLL_STEPS = 120;
setTimeout(() => tooLong(`the whole run passed ${TOTAL_MS / 1000}s`), TOTAL_MS).unref();

const wsUrl = await new Promise((res, rej) => {
  let buf = "";
  const t = setTimeout(() => rej(new Error("chrome did not start")), 15000);
  chrome.stderr.on("data", (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); res(m[1]); } });
});

const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0; const pending = new Map(); const listeners = [];
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { const { res, rej } = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(msg.error.message)) : res(msg.result); }
  else listeners.forEach((l) => l(msg));
});
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const id = ++seq; const t = setTimeout(() => tooLong(`${method} got no answer in ${CALL_MS / 1000}s`), CALL_MS); pending.set(id, { res: (v) => { clearTimeout(t); res(v); }, rej: (e) => { clearTimeout(t); rej(e); } }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const waitEvent = (name, sessionId, ms = 20000) => new Promise((res) => {
  const t = setTimeout(() => res(null), ms);
  const l = (m) => { if (m.method === name && m.sessionId === sessionId) { clearTimeout(t); listeners.splice(listeners.indexOf(l), 1); res(m); } };
  listeners.push(l);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId: S } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Page.enable", {}, S);
await send("Runtime.enable", {}, S);
await send("Browser.setDownloadBehavior", { behavior: "deny" });
// an alert() would freeze every later call
listeners.push((m) => { if (m.method === "Page.javascriptDialogOpening" && m.sessionId === S) send("Page.handleJavaScriptDialog", { accept: m.params.type === "beforeunload" }, S).catch(() => {}); });
// measurements run in an isolated world, where the page cannot replace the functions they call
const { frameTree } = await send("Page.getFrameTree", {}, S);
let world = null;
listeners.push((m) => { if (m.sessionId === S && (m.method === "Runtime.executionContextsCleared" || (m.method === "Runtime.executionContextDestroyed" && m.params.executionContextId === world))) world = null; });
const evaluate = async (fn, arg) => {
  world ??= (await send("Page.createIsolatedWorld", { frameId: frameTree.frame.id, worldName: "senior-eye" }, S)).executionContextId;
  const r = await send("Runtime.evaluate", { contextId: world, expression: `(${fn})(${JSON.stringify(arg ?? null)})`, returnByValue: true, awaitPromise: true }, S);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};

async function load(width) {
  await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 }, S);
  const loaded = waitEvent("Page.loadEventFired", S);
  const nav = await send("Page.navigate", { url }, S);
  if (nav.errorText) return { error: nav.errorText };
  await loaded; await sleep(1200);
  return {};
}

// killed outright, Chrome's helpers can still write to the profile while it is being deleted
async function closeChrome() {
  if (chrome.exitCode !== null || chrome.signalCode !== null) return;
  const exited = new Promise((r) => chrome.once("exit", r));
  send("Browser.close").catch(() => {});
  await Promise.race([exited, sleep(3000)]);
}

// ---------------------------------------------------------------- in-page measurement
function MEASURE(phase) {
  const R = (n) => Math.round(n * 100) / 100;
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"; };
  const path = (el) => {
    const part = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + [...e.classList].slice(0, 2).map((c) => "." + CSS.escape(c)).join("");
    const out = []; let e = el;
    for (let i = 0; e && e !== document.body && i < 4; i++, e = e.parentElement) out.unshift(part(e));
    return out.join(" > ");
  };
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: R(r.left + scrollX), y: R(r.top + scrollY), w: R(r.width), h: R(r.height) }; };
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").replace(/\s+/g, " ").trim();
  const snip = (s) => (s.length > 70 ? s.slice(0, 67) + "…" : s);
  // computed colors come as rgb() in older CSS and as lab()/oklab()/oklch()/color() in Tailwind 4 and modern CSS: the canvas converts any of them to sRGB
  const COLOR_RE = /(?:rgba?|hsla?|lab|lch|oklab|oklch|color)\([^()]*\)|#[0-9a-fA-F]{3,8}\b/;
  const cvx = (window.__slopCvx ||= document.createElement("canvas").getContext("2d", { willReadFrequently: true }));
  const colorCache = (window.__slopColors ||= new Map());
  const parseColor = (c) => {
    const m = c && c.match(COLOR_RE); if (!m) return null; const str = m[0];
    const rgb = str.match(/^rgba?\(([^)]+)\)$/); if (rgb) { const p = rgb[1].split(/[ ,/]+/).filter(Boolean).map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : Number(v))); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; }
    if (colorCache.has(str)) return colorCache.get(str);
    cvx.clearRect(0, 0, 1, 1); cvx.fillStyle = "rgba(0,0,0,0)"; cvx.fillStyle = str; cvx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = cvx.getImageData(0, 0, 1, 1).data; const out = { r, g, b, a: Math.round((a / 255) * 100) / 100 };
    colorCache.set(str, out); return out;
  };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contrast = (a, b) => { const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x); return (l1 + 0.05) / (l2 + 0.05); };
  const sat = ({ r, g, b }) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; };
  const overMedia = (el) => {
    const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let a = el.parentElement, d = 0; a && d < 8; a = a.parentElement, d++) {
      for (const k of a.querySelectorAll(":scope > img, :scope > picture, :scope > video, :scope > canvas, :scope > svg, :scope > div, :scope > span")) {
        if (k.contains(el)) continue; const cs = getComputedStyle(k); if (cs.position !== "absolute" && cs.position !== "fixed" && !/^(IMG|PICTURE|VIDEO|CANVAS)$/.test(k.tagName)) continue;
        const kr = k.getBoundingClientRect(); if (cx < kr.left || cx > kr.right || cy < kr.top || cy > kr.bottom) continue;
        if (/^(IMG|PICTURE|VIDEO|CANVAS|svg)$/.test(k.tagName) || cs.backgroundImage !== "none") return true;
      }
      if (/url\(/.test(getComputedStyle(a).backgroundImage)) return true;
    }
    return false;
  };
  const bgOf = (el) => {
    if (overMedia(el)) return { color: null, image: true };
    let e = el; const layers = [];
    while (e) { const cs = getComputedStyle(e); if (cs.backgroundImage !== "none" && /url\(/.test(cs.backgroundImage)) return { color: null, image: true };
      if (/gradient\(/.test(cs.backgroundImage) && !/^repeating/.test(cs.backgroundImage) && !/\dpx/.test(cs.backgroundSize) && !/\)\s+(1|1\.\d+|2)px/.test(cs.backgroundImage) && e !== document.body && e !== document.documentElement && e.getBoundingClientRect().height <= 1200) {
        // only a card-, tile- or band-sized surface counts: a page-wide glow, a tiled pattern or 1–2px lines are not the surface behind the text
        const stops = (cs.backgroundImage.match(/(?:rgba?|hsla?|lab|lch|oklab|oklch|color)\([^()]*\)|#[0-9a-f]{3,8}\b/gi) || []).map(parseColor).filter((c) => c && c.a >= 0.5); if (stops.length) return { color: null, image: false, stops, host: path(e) }; }
      const c = parseColor(cs.backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 0.99) break; } e = e.parentElement; }
    let out = { r: 255, g: 255, b: 255 };
    for (const c of layers.reverse()) out = { r: c.r * c.a + out.r * (1 - c.a), g: c.g * c.a + out.g * (1 - c.a), b: c.b * c.a + out.b * (1 - c.a) };
    return { color: out, image: false };
  };
  const MOCK_RE = /(^|[-_\s])(mock|mockup|demo|showcase|shot|screenshot|screen|window|phone|device|illustration|illus|art|iso|stage|preview)([-_\s]|$)/i;
  const mockCache = new Map();
  const inMock = (el) => {
    if (mockCache.has(el)) return mockCache.get(el);
    let r = false;
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (e.getAttribute("aria-hidden") === "true" || e.hasAttribute("inert") || e.getAttribute("role") === "img" || e.tagName === "svg") { r = true; break; }
      if (MOCK_RE.test(e.className?.toString?.() || "")) { r = true; break; }
      const tf = getComputedStyle(e).transform;
      if (tf && tf !== "none") { const m = tf.match(/matrix\(([^)]+)\)/); if (m) { const [a, b] = m[1].split(",").map(Number); const sc = Math.hypot(a, b); if (Math.abs(sc - 1) > 0.05 || Math.abs(b) > 0.02) { r = true; break; } } else if (/matrix3d/.test(tf)) { r = true; break; } }
    }
    mockCache.set(el, r); return r;
  };
  const everything = [...document.body.querySelectorAll("*")].filter((e) => !["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "META", "LINK"].includes(e.tagName));
  const all = everything.filter((e) => !inMock(e));
  const mockCount = everything.length - all.length;

  if (phase === "pre") {
    // before any scroll: what is invisible on load and waiting for an animation
    const hidden = all.filter((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 10 && cs.display !== "none" && (+cs.opacity < 0.05) && e.textContent.trim().length > 0; });
    return { hiddenOnLoad: hidden.length, hiddenSamples: hidden.slice(0, 8).map((e) => ({ sel: path(e), text: snip(e.textContent.trim()) })) };
  }

  const LOGO_RE = /(^|[-_\s])(logo|logos|clients?|partners?|brands|customers|marquee)([-_\s]|$)/i;
  const inLogo = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) if (LOGO_RE.test(e.className?.toString?.() || "")) return true; return false; };
  const texts = all.filter((e) => vis(e) && ownText(e).length > 0 && !(inLogo(e) && ownText(e).trim().split(/\s+/).length <= 2));
  const headings = all.filter((e) => /^H[1-3]$/.test(e.tagName) && vis(e));
  const C = {};
  const N = {}; // true counts: the samples stop at the cap, the count does not
  const push = (k, v, cap = 40) => { (C[k] ||= []); N[k] = (N[k] || 0) + 1; if (C[k].length < cap) C[k].push(v); };

  // typography
  const fonts = {}; const lowEls = [];
  for (const el of texts) {
    const cs = getComputedStyle(el); const fs = parseFloat(cs.fontSize); const t = ownText(el);
    const fam = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim(); fonts[fam] = (fonts[fam] || 0) + 1;
    const ls = cs.letterSpacing === "normal" ? 0 : parseFloat(cs.letterSpacing) / fs;
    const lh = cs.lineHeight === "normal" ? null : parseFloat(cs.lineHeight) / fs;
    const upper = cs.textTransform === "uppercase" || (/[A-ZÀ-Ý]{3}/.test(t) && t === t.toUpperCase() && /[A-Za-zÀ-ÿ]/.test(t));
    const words = t.split(/\s+/).length;
    const b = box(el);
    const rec = { sel: path(el), text: snip(t), fontSize: R(fs), letterSpacingEm: R(ls), lineHeight: lh && R(lh), box: b };
    if (upper) {
      const near = headings.find((h) => { if (h === el || h.contains(el)) return false; const hb = box(h); const gapAbove = hb.y - (b.y + b.h); const gapBelow = b.y - (hb.y + hb.h); const overlapX = Math.min(b.x + b.w, hb.x + hb.w) - Math.max(b.x, hb.x) > 0; const beside = Math.abs((b.y + b.h / 2) - (hb.y + hb.h / 2)) < hb.h && Math.abs(b.x - (hb.x + hb.w)) < 64; return (overlapX && ((gapAbove >= -2 && gapAbove <= 56) || (gapBelow >= -2 && gapBelow <= 24))) || beside; });
      push(near ? "uppercaseOnHeading" : "uppercaseElsewhere", { ...rec, words, heading: near ? snip(near.textContent.trim()) : null });
    }
    if ((upper || fs <= 14) && ls > 0.05) push("wideTracking", rec);
    if (fs <= 24 && parseInt(cs.fontWeight) >= 600 && !(el.matches("strong, b, em, mark") && el.parentElement && ownText(el.parentElement).length > t.length + 20)) push("smallBold", { ...rec, weight: parseInt(cs.fontWeight) });
    if ((fs >= 48 && ls < -0.04) || (fs >= 28 && fs < 48 && ls < -0.03)) push("crushedTracking", rec);
    if (/(^|[\s\[(#/>])0\d(?=$|[\s\])/·.:—–_-])/.test(t) && !/\b\d{1,2}[/:.]0\d|0\d[/:]\d{2}|\b0\d\s*(de\s+)?(jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec)/i.test(t)) push("zeroOrdinals", rec);
    if (/\[[^\]]{1,48}\]/.test(t)) push("placeholderText", rec);
    if (t.length >= 60 && el.closest("p, li, dd, blockquote")) { const lines = b.h / (parseFloat(cs.lineHeight) || fs * 1.4); if (fs < 14 || (fs < 16 && lines >= 3)) push("smallBodyText", { ...rec, lines: Math.round(lines) }); }
    if (t.length >= 60 && lh && (lh < 1.35 || lh > 1.9) && fs < 24 && b.h - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) > fs * lh * 1.5) push("bodyLeading", rec);
    if (t.length >= 120 && fs < 24) { const cpl = b.w / (fs * 0.5); if (cpl > 90 || cpl < 40) push("lineLength", { ...rec, approxCharsPerLine: Math.round(cpl) }); }
    // contrast
    const fg = parseColor(cs.color); const clipText = /text/.test(cs.webkitBackgroundClip || cs.backgroundClip || "") || el.closest("h1,h2,h3") && /text/.test(getComputedStyle(el.closest("h1,h2,h3")).webkitBackgroundClip || ""); const bg = fg && fg.a < 0.5 || clipText ? { color: null, image: false } : bgOf(el);
    // punctuation alone (a decorative quote mark) has no reading floor
    if (fg && bg.stops && /[\p{L}\p{N}]/u.test(t)) { const rs = bg.stops.map((s) => contrast(fg, s)); const ratio = Math.min(...rs); const large = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700); if (ratio < (large ? 3 : 4.5)) lowEls.push([el, { ...rec, ratio: Math.floor(ratio * 100) / 100, needs: large ? 3 : 4.5, fg: cs.color, overGradient: Math.floor(ratio * 100) / 100 + "–" + Math.floor(Math.max(...rs) * 100) / 100, gradientOn: bg.host }]); }
    else if (fg && bg.color && /[\p{L}\p{N}]/u.test(t)) { const ratio = contrast(fg, bg.color); const large = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700); if (ratio < (large ? 3 : 4.5)) lowEls.push([el, { ...rec, ratio: Math.floor(ratio * 100) / 100, needs: large ? 3 : 4.5, fg: cs.color }]); }
    else if (fg && bg.image) push("contrastOverImage", { sel: rec.sel, text: rec.text }, 15);
  }

  // contrast: confirm nothing painted behind the text (image, canvas, video) before reporting
  const painters = everything.filter((b) => { if (/^(IMG|PICTURE|VIDEO|CANVAS)$/.test(b.tagName)) return true; for (const ps of [null, "::before", "::after"]) { const bi = getComputedStyle(b, ps).backgroundImage; if (bi && /url\(/.test(bi)) return true; } return false; }).map((b) => [b, b.getBoundingClientRect()]);
  for (const [el, rec] of lowEls) {
    const r = el.getBoundingClientRect(); const cx = r.left + Math.min(r.width / 2, 40), cy = r.top + r.height / 2;
    const behind = painters.some(([b, br]) => !b.contains(el) && !el.contains(b) && cx >= br.left && cx <= br.right && cy >= br.top && cy <= br.bottom);
    if (behind) push("contrastOverImage", { sel: rec.sel, text: rec.text }, 15); else push("lowContrast", rec);
  }
  // decorative page backgrounds, including ::before/::after on html, body, sections
  for (const host of [document.documentElement, document.body, ...document.querySelectorAll("section, header, main, footer")].filter((e) => !inMock(e))) {
    for (const pseudo of [null, "::before", "::after"]) {
      const cs = getComputedStyle(host, pseudo); const bi = cs.backgroundImage; if (!bi || bi === "none") continue;
      if (pseudo && cs.content === "none") continue;
      const where = path(host) + (pseudo || "");
      if (/radial-gradient/.test(bi)) push("radialBackground", { sel: where, image: snip(bi) });
      const flat = bi.replace(/(?:rgba?|hsla?|lab|lch|oklab|oklch|color)\([^()]*\)/g, "C");
      if (/linear-gradient[^)]*1px[\s\S]*linear-gradient[^)]*1px/.test(flat)) push("gridLines", { sel: where, size: cs.backgroundSize });
      if (/repeating-(linear|radial)-gradient/.test(bi)) push("stripes", { sel: where });
    }
  }
  // headings: italic part and flat gradient text (a part in another solid color is not a pattern)
  const hueOf = (c) => { const r = c.r / 255, g = c.g / 255, b = c.b / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.08) return null; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return Math.round((h * 60 + 360) % 360); };
  const gradInfo = (cs) => { const bi = cs.backgroundImage || ""; const layers = (bi.match(/(linear|radial|conic)-gradient|url\(/g) || []).length; const stops = (bi.match(/(?:rgba?|hsla?|lab|lch|oklab|oklch|color)\([^()]*\)|#[0-9a-f]{3,8}\b/gi) || []).map(parseColor).filter(Boolean); const hues = stops.map(hueOf).filter((h) => h !== null); const distinct = new Set(stops.map((c) => `${c.r},${c.g},${c.b}`)).size; const animated = cs.animationName && cs.animationName !== "none"; const flat = layers === 1 && /^linear-gradient/.test(bi.trim()) && stops.length <= 3 && !animated && !/url\(/.test(bi); return { solid: distinct < 2, flat, layers, stops: stops.length, animated: !!animated, violet: hues.some((h) => h >= 250 && h <= 300), image: snip(bi) }; };
  for (const h of headings) {
    const hcs = getComputedStyle(h);
    const clipOf = (cs) => /text/.test(cs.webkitBackgroundClip || cs.backgroundClip || "");
    const grad = (el, cs, part) => { const g = gradInfo(cs); if (g.solid) return; push(g.flat ? "flatGradientText" : "designedGradientText", { sel: path(h), part: part && snip(part), text: snip(h.textContent.trim()), ...g }); };
    if (clipOf(hcs)) grad(h, hcs, null);
    for (const d of h.querySelectorAll("*")) {
      const cs = getComputedStyle(d);
      if (clipOf(cs)) { grad(d, cs, d.textContent.trim()); break; }
      if (cs.fontStyle === "italic" && hcs.fontStyle !== "italic") { push("italicHeadlinePart", { sel: path(h), part: snip(d.textContent.trim()), text: snip(h.textContent.trim()), fontFamily: hcs.fontFamily.split(",")[0] }); break; }
    }
  }
  const levels = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) => +h.tagName[1]);
  for (let i = 1; i < levels.length; i++) if (levels[i] - levels[i - 1] > 1) push("skippedHeading", { from: "h" + levels[i - 1], to: "h" + levels[i] });
  // large text with a small short text beside or under it: any visible size jump (>= 1.5x) counts; prices are flagged apart
  const priceRe = /(R\$|US\$|\$|€|£)\s?\d|\d\s?(€|£)|\/\s?(mês|mes|ano|mo|month|yr|year|user|usuário|seat)\b|\bpor (mês|ano|usuário)\b|one[- ]time|pagamento único|lifetime|vitalício/i;
  const words = (t) => t.split(/\s+/).filter(Boolean).length;
  const big = texts.filter((e) => parseFloat(getComputedStyle(e).fontSize) >= 28);
  for (const e of big) {
    const fs = parseFloat(getComputedStyle(e).fontSize); const b = box(e);
    const mate = texts.find((o) => { if (o === e || e.contains(o) || o.contains(e)) return false; const ot = ownText(o); if (!ot || words(ot) > 4) return false; const ob = box(o); const ofs = parseFloat(getComputedStyle(o).fontSize); const dy = Math.max(ob.y - (b.y + b.h), b.y - (ob.y + ob.h)); const dx = Math.max(ob.x - (b.x + b.w), b.x - (ob.x + ob.w)); const overlapY = Math.min(ob.y + ob.h, b.y + b.h) - Math.max(ob.y, b.y) > 0; return fs / ofs >= 1.5 && ((dy < 16 && dx < 24) || (overlapY && dx >= 0 && dx < 64)); });
    if (mate) { const t = ownText(e), mt = ownText(mate); push("sizePair", { sel: path(e), text: snip(t), big: R(fs), small: R(parseFloat(getComputedStyle(mate).fontSize)), smallText: snip(mt), ratio: R(fs / parseFloat(getComputedStyle(mate).fontSize)), price: priceRe.test(t + " " + mt) }); }
  }

  // dots, badges
  for (const el of all) {
    if (!vis(el)) continue;
    const cs = getComputedStyle(el); const b = box(el);
    const bgc = parseColor(cs.backgroundColor);
    if (b.w <= 12 && b.h <= 12 && Math.abs(b.w - b.h) < 1 && parseFloat(cs.borderRadius) >= b.w / 2 - 0.5 && bgc && bgc.a > 0.3 && el.textContent.trim() === "") {
      const animated = cs.animationName !== "none"; const halo = /\d/.test(cs.boxShadow) && cs.boxShadow !== "none";
      // rule 12 is a dot in front of a text, or a glowing/pulsing one; a lone dot is part of a drawing, not this pattern
      if (!halo && !animated && !(el.parentElement?.textContent || "").trim()) continue;
      push("dots", { sel: path(el), box: b, color: cs.backgroundColor, halo, animated, nextText: snip((el.parentElement?.textContent || "").trim()) });
    }
    const t = el.textContent.replace(/\s+/g, " ").trim();
    const pill = b.h <= 36 && b.h >= 14 && t.length > 0 && t.length <= 48 && parseFloat(cs.borderRadius) >= b.h / 2 - 1 && ((bgc && bgc.a > 0.05) || parseFloat(cs.borderTopWidth) > 0);
    if (pill && !el.parentElement?.closest("[data-slop-pill]")) {
      el.setAttribute("data-slop-pill", "");
      const h1 = document.querySelector("h1"); let where = "inline";
      if (h1) { const hb = box(h1); if (b.y + b.h <= hb.y && hb.y - (b.y + b.h) < 72) where = "above-h1"; }
      const card = el.parentElement?.closest("div, article, section, li");
      if (where === "inline" && card) { const cb = box(card); const inCorner = (b.y - cb.y < 28) && ((cb.x + cb.w) - (b.x + b.w) < 28 || b.x - cb.x < 28) && cb.w > b.w * 2.5; if (inCorner) where = "card-corner"; }
      const isControl = !!el.closest("button, a, [role=button], input, select, label");
      push("pills", { sel: path(el), text: snip(t), where, isControl, border: cs.borderTopWidth, box: b });
    }
  }
  document.querySelectorAll("[data-slop-pill]").forEach((e) => e.removeAttribute("data-slop-pill"));

  // surfaces
  const strokeByType = {}; let surfaces = 0, stroked = 0;
  for (const el of all) {
    if (!vis(el)) continue; const b = box(el); if (b.w * b.h < 400) continue;
    const cs = getComputedStyle(el);
    const bw = Math.max(...["Top", "Right", "Bottom", "Left"].map((s) => parseFloat(cs["border" + s + "Width"]) || 0));
    const bc = parseColor(cs.borderTopColor || cs.borderBottomColor);
    const hasBg = (parseColor(cs.backgroundColor)?.a || 0) > 0.05; const shadow = cs.boxShadow !== "none";
    if (hasBg || bw > 0 || shadow) surfaces++;
    if (bw >= 1 && bc && bc.a > 0.1) { stroked++; const k = el.tagName.toLowerCase() + ([...el.classList][0] ? "." + [...el.classList][0] : ""); strokeByType[k] = (strokeByType[k] || 0) + 1; }
    if (shadow) {
      const layers = cs.boxShadow.split(/,(?![^(]*\))/);
      for (const sh of layers) {
        const col = parseColor(sh); const nums = (sh.replace(/(?:rgba?|hsla?|lab|lch|oklab|oklch|color)\([^()]*\)/, "").match(/-?\d+(\.\d+)?px/g) || []).map(parseFloat);
        const [ox = 0, oy = 0, blur = 0, spread = 0] = nums; const inset = /inset/.test(sh);
        if (inset || !col || col.a < 0.05) continue;
        if (layers.length <= 2 && blur === 0 && (Math.abs(ox) >= 4 || Math.abs(oy) >= 4)) push("hardOffsetShadow", { sel: path(el), shadow: sh.trim() });
        const isButton = el.matches("button, a[class*=btn], a[class*=button], [role=button], .btn, .button");
        const light = (Math.max(col.r, col.g, col.b) + Math.min(col.r, col.g, col.b)) / 510;
        // a colored glow under a button, or under a card-sized surface (pricing card, feature card) in place of a shadow
        const isCard = !isButton && hasBg && b.w >= 160 && b.h >= 120;
        if ((isButton || isCard) && sat(col) > 0.25 && light > 0.25 && col.a >= 0.25 && blur >= (isButton ? 8 : 16)) push("glowUnderButton", { sel: path(el), under: isButton ? "button" : "card", shadow: sh.trim(), text: snip(el.textContent.trim()) });
        const ring = layers.some((l) => { const n = (l.replace(/(?:rgba?|hsla?|lab|lch|oklab|oklch|color)\([^()]*\)/, "").match(/-?\d+(\.\d+)?px/g) || []).map(parseFloat); return n.length >= 4 && n[0] === 0 && n[1] === 0 && n[2] === 0 && n[3] >= 0.5 && n[3] <= 2; });
        if ((bw >= 1 || ring) && blur >= 24) push("borderPlusWideShadow", { sel: path(el), border: bw >= 1 ? cs.borderTopWidth : "ring via box-shadow", shadow: sh.trim() });
        if (!isButton && sat(col) > 0.35 && light > 0.3 && blur >= 24 && col.a >= 0.2) push("coloredGlow", { sel: path(el), shadow: sh.trim() });
      }
    }
    for (const ps of ["::before", "::after"]) { const pcs = getComputedStyle(el, ps); if (pcs.content === "none" || !/radial-gradient/.test(pcs.backgroundImage)) continue; const pw = parseFloat(pcs.width) || b.w; if (pw > 300 && !/^repeating/.test(pcs.backgroundImage)) push("radialBackground", { sel: path(el) + ps, box: b, image: snip(pcs.backgroundImage.slice(pcs.backgroundImage.indexOf("radial-gradient"))) }); }
    const bi = cs.backgroundImage;
    if (bi !== "none") {
      if (/radial-gradient/.test(bi) && b.w > 300) push("radialBackground", { sel: path(el), box: b, image: snip(bi.slice(bi.indexOf("radial-gradient"))) });
      if (/repeating-(linear|radial)-gradient/.test(bi)) push("stripes", { sel: path(el), box: b });
      if (/linear-gradient[^)]*1px[^)]*\)[\s\S]*linear-gradient[^)]*1px/.test(bi.replace(/(?:rgba?|hsla?|lab|lch|oklab|oklch|color)\([^()]*\)/g, "C"))) push("gridLines", { sel: path(el), box: b });
    }
    const blur = (cs.filter.match(/blur\(([\d.]+)px\)/) || [])[1];
    if (blur && +blur >= 40 && b.w > 150) push("blurBlob", { sel: path(el), blur: +blur, box: b, color: cs.backgroundColor });
    if (parseFloat(cs.borderLeftWidth) >= 3 && parseFloat(cs.borderRightWidth) < 1 && bc && sat(parseColor(cs.borderLeftColor) || { r: 0, g: 0, b: 0 }) > 0.3) push("sideAccentBorder", { sel: path(el) });
    if (/blur/.test(cs.backdropFilter || "")) { let pinned = false; for (let a = el; a; a = a.parentElement) { const p2 = getComputedStyle(a).position; if (p2 === "fixed" || p2 === "sticky") { pinned = true; break; } } if (!pinned) push("glassCard", { sel: path(el) }); }
  }

  // plain ordinals: 3+ sibling items numbered 1, 2, 3… (number-only elements sharing a selector, or <ol> showing its markers)
  const numGroups = {};
  for (const el of texts) {
    const t = ownText(el); const m = t.match(/^(\d{1,2})[.)]?$/);
    if (!m || el.closest("[aria-label*=pagina], [aria-label*=pagination], nav.pagination, .pagination, time, table")) continue;
    const key = path(el).replace(/:nth-[^ >]+/g, "").replace(/#[\w-]+/g, "");
    (numGroups[key] ||= []).push(+m[1]);
  }
  for (const [sel, ns] of Object.entries(numGroups)) if (ns.length >= 3 && [1, 2, 3].every((n) => ns.includes(n))) push("plainOrdinals", { sel, count: ns.length, kind: "number element" });
  for (const ol of document.querySelectorAll("ol")) {
    if (inMock(ol) || !vis(ol) || ol.children.length < 3) continue;
    const ls = getComputedStyle(ol.children[0]).listStyleType;
    if (ls !== "none" && ls !== "disc" && ls !== "circle" && ls !== "square") push("plainOrdinals", { sel: path(ol), count: ol.children.length, kind: "ol markers", text: snip(ol.textContent.trim()) });
  }

  // panel scrollbars: a scrolling panel (sidebar, index, dropdown list, chat pane) left with the system scrollbar
  const sbStyled = [];
  const walkRules = (rs) => { for (const r of rs) { if (r.cssRules) walkRules(r.cssRules); if (r.selectorText && /::-webkit-scrollbar/.test(r.selectorText)) r.selectorText.split(",").forEach((s) => sbStyled.push(s.replace(/::-webkit-scrollbar[\w-]*/g, "").trim() || "*")); } };
  for (const sh of document.styleSheets) { try { walkRules(sh.cssRules); } catch {} }
  for (const el of all) {
    if (el === document.documentElement || el === document.body) continue;
    const cs = getComputedStyle(el);
    const vert = /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 4;
    const horiz = /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 4;
    if (!vert && !horiz) continue;
    const b = box(el);
    if (b.h < 120 || b.w < 120 || b.w > innerWidth * 0.6) continue; // the page's own content area is not a panel
    if (el.matches("pre, code, textarea, table, [class*=table], [class*=code]") || el.querySelector(":scope > table")) continue;
    if ((cs.scrollbarWidth && cs.scrollbarWidth !== "auto") || (cs.scrollbarColor && cs.scrollbarColor !== "auto")) continue;
    if (sbStyled.some((s) => { try { return el.matches(s); } catch { return false; } })) continue;
    push("panelScrollbar", { sel: path(el), axis: vert ? "vertical" : "horizontal", box: b });
  }

  // shadow on a panel that does not cover content: fixed or sticky panels, side navigation, repeated cards
  const overlay = "dialog, [role=dialog], [role=alertdialog], [role=menu], [role=listbox], [role=tooltip], [popover], [class*=dropdown], [class*=popover], [class*=tooltip], [class*=modal], [class*=toast]";
  for (const el of all) {
    if (el.closest(overlay) || el.matches("button, a, input, select, textarea, [role=button]") || !vis(el)) continue;
    const cs = getComputedStyle(el); if (cs.boxShadow === "none") continue;
    const soft = cs.boxShadow.split(/,(?![^(]*\))/).some((l) => { if (/inset/.test(l)) return false; const n = (l.replace(/(?:rgba?|hsla?|lab|lch|oklab|oklch|color)\([^()]*\)/, "").match(/-?\d+(\.\d+)?px/g) || []).map(parseFloat); const c = parseColor(l); return n.length >= 3 && n[2] >= 6 && (!c || c.a >= 0.04); });
    if (!soft) continue;
    const b = box(el); if (b.w < 120 || b.h < 60) continue;
    const pinned = cs.position === "fixed" || cs.position === "sticky";
    const side = el.matches("aside, nav, [class*=sidebar], [class*=side-nav], [class*=sidenav]");
    const twins = el.parentElement ? [...el.parentElement.children].filter((x) => x !== el && x.className === el.className && getComputedStyle(x).boxShadow === cs.boxShadow).length : 0;
    if (pinned || side || twins >= 2) push("panelShadow", { sel: path(el), kind: pinned ? "pinned panel" : side ? "side panel" : "card", shadow: snip(cs.boxShadow), box: b }, 15);
  }

  // alignment: near-miss left/right edges among blocks in the same section
  const sections = [...document.querySelectorAll("main > *, body > section, body > header, body > footer, section")].filter(vis);
  const seen = new Set();
  for (const sec of sections) {
    const blocks = [...sec.querySelectorAll("*")].filter((e) => !inMock(e) && vis(e) && e.getBoundingClientRect().width > 40 && !/^inline/.test(getComputedStyle(e).display) && (ownText(e).length > 0 || e.matches("img, button, a, input, video, canvas, picture")));
    for (const edge of ["left", "right"]) {
      const xs = blocks.map((e) => Math.round(e.getBoundingClientRect()[edge]));
      const counts = {}; xs.forEach((x) => (counts[x] = (counts[x] || 0) + 1));
      const lines = Object.entries(counts).filter(([, n]) => n >= 3).map(([x]) => +x);
      blocks.forEach((e, i) => {
        const x = xs[i]; if (lines.includes(x)) return;
        const line = lines.find((l) => Math.abs(l - x) >= 2 && Math.abs(l - x) <= 6);
        if (line !== undefined && !seen.has(e)) { seen.add(e); push("nearMissAlignment", { sel: path(e), text: snip(e.textContent.trim()), edge, x, line, offBy: Math.abs(line - x) }, 30); }
      });
    }
  }
  // corner action buttons vs container padding and title center
  for (const btn of all.filter((e) => vis(e) && e.matches("button, [role=button], a") && e.getBoundingClientRect().width <= 48 && e.getBoundingClientRect().height <= 48)) {
    const card = btn.parentElement?.closest("div, article, section, li"); if (!card) continue;
    const cb = card.getBoundingClientRect(), bb = btn.getBoundingClientRect(); if (cb.width < 160 || cb.height < 100) continue;
    const top = bb.top - cb.top, right = cb.right - bb.right; if (top > 48 || right > 48) continue;
    const ccs = getComputedStyle(card); const pt = parseFloat(ccs.paddingTop), pr = parseFloat(ccs.paddingRight);
    const title = [...card.querySelectorAll("h1,h2,h3,h4,h5,h6,p,span,strong")].find((t) => ownText(t).length > 2 && t.getBoundingClientRect().left < bb.left - 40);
    const tc = title ? title.getBoundingClientRect() : null;
    const centerOff = tc ? Math.abs((tc.top + tc.height / 2) - (bb.top + bb.height / 2)) : null;
    const padOk = Math.abs(top - pt) <= 2 && Math.abs(right - pr) <= 2;
    if (!padOk && !(centerOff !== null && centerOff <= 2)) push("cornerButtonOff", { sel: path(btn), card: path(card), top: R(top), right: R(right), paddingTop: pt, paddingRight: pr, titleCenterOffBy: centerOff === null ? null : R(centerOff) });
  }
  // icon box vs adjacent text center
  for (const ic of all.filter((e) => vis(e) && (e.tagName === "svg" || (e.children.length === 1 && e.firstElementChild?.tagName === "svg")))) {
    const r = ic.getBoundingClientRect(); if (r.width > 64 || r.width < 10) continue;
    const sib = ic.nextElementSibling; if (!sib || !ownText(sib)) continue;
    const s = sib.getBoundingClientRect(); const lh = parseFloat(getComputedStyle(sib).lineHeight) || s.height;
    const off = Math.abs((r.top + r.height / 2) - (s.top + Math.min(lh, s.height) / 2));
    if (off >= 2 && off <= 6 && Math.abs(r.top - s.top) < 30) push("iconTextOff", { sel: path(ic), text: snip(ownText(sib)), offBy: R(off) }, 25);
  }

  // spacing
  const vals = {};
  for (const el of all) {
    if (!vis(el)) continue; const cs = getComputedStyle(el);
    for (const p of ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight", "marginTop", "marginBottom", "rowGap", "columnGap"]) { const v = parseFloat(cs[p]); if (v > 0 && v < 400) vals[Math.round(v)] = (vals[Math.round(v)] || 0) + 1; }
  }
  const total = Object.values(vals).reduce((a, b) => a + b, 0);
  const on4 = Object.entries(vals).filter(([v]) => v % 4 === 0).reduce((a, [, n]) => a + n, 0);
  const offScale = Object.entries(vals).filter(([v]) => v % 4 !== 0 && +v > 2).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([v, n]) => ({ px: +v, uses: n }));
  const topVal = Object.entries(vals).sort((a, b) => b[1] - a[1])[0];
  // heading spacing: space above vs below
  for (const h of [...document.querySelectorAll("h2")].filter((e) => vis(e) && !inMock(e))) {
    const prev = h.previousElementSibling, next = h.nextElementSibling; if (!prev || !next || !vis(prev) || !vis(next)) continue;
    const above = h.getBoundingClientRect().top - prev.getBoundingClientRect().bottom, below = next.getBoundingClientRect().top - h.getBoundingClientRect().bottom;
    if (above >= 0 && below > 0 && above < below - 4) push("headingCloserToPrevious", { sel: path(h), text: snip(h.textContent.trim()), above: R(above), below: R(below) });
  }

  // interaction: hover rules from CSSOM, transitions on toggles, infinite animations
  const hoverSelectors = []; const hoverBorderOnly = []; const hoverRules = [];
  const walk = (rules, parentSel = "") => { for (const r of rules) { if (r.cssRules && !r.selectorText) { try { walk(r.cssRules, parentSel); } catch {} continue; } const full = r.selectorText ? (parentSel && r.selectorText.includes("&") ? r.selectorText.replace(/&/g, parentSel) : parentSel && r.parentRule?.selectorText ? parentSel + " " + r.selectorText : r.selectorText) : ""; if (r.cssRules && r.selectorText) { try { walk(r.cssRules, full); } catch {} } if (full && /:hover/.test(full)) { const base = full.split(",").filter((s) => s.includes(":hover")).map((s) => s.split(":hover")[0].replace(/:(is|where)\(\s*\)/g, "").trim() || "*"); hoverSelectors.push(...base); const props = [...r.style].filter((p) => !/^--/.test(p)); hoverRules.push({ base, rule: full, style: r.style, props }); if (props.length && props.every((p) => /^border/.test(p) || /outline/.test(p))) hoverBorderOnly.push(full); } } };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch {} }
  const interactive = all.filter((e) => vis(e) && e.matches("button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button]"));
  const noHover = interactive.filter((e) => { if ([...e.classList].some((c) => c.startsWith("hover:"))) return false; return !hoverSelectors.some((s) => { try { return e.matches(s) || e.closest(s); } catch { return false; } }); });
  noHover.slice(0, 25).forEach((e) => push("noHover", { sel: path(e), text: snip(e.textContent.trim() || e.getAttribute("aria-label") || e.tagName) }));
  hoverBorderOnly.slice(0, 10).forEach((s) => push("hoverBorderOnly", { rule: s }));
  // a bordered component whose hover keeps the border and changes something else (form fields excluded: their border is the field)
  const removesBorder = (st) => [...st].some((p) => /^border/.test(p) && /(^|\s)(0|0px|none|transparent)(\s|$)|rgba\([^)]*,\s*0\)|\/\s*0\)/.test(st.getPropertyValue(p)));
  for (const e of interactive) {
    if (e.matches("input, select, textarea")) continue;
    const cs = getComputedStyle(e); const bw = Math.max(...["Top", "Right", "Bottom", "Left"].map((sd) => parseFloat(cs["border" + sd + "Width"]) || 0)); const bc = parseColor(cs.borderTopColor);
    if (bw < 1 || !bc || bc.a < 0.1) continue;
    const mine = hoverRules.filter((hr) => hr.base.some((sel) => { try { return e.matches(sel); } catch { return false; } }));
    if (!mine.length) continue;
    if (mine.some((hr) => removesBorder(hr.style))) continue;
    push("hoverKeepsBorder", { sel: path(e), text: snip(e.textContent.trim() || e.getAttribute("aria-label") || e.tagName), border: R(bw) + "px", hoverChanges: [...new Set(mine.flatMap((hr) => hr.props))].slice(0, 6) }, 15);
  }
  for (const d of document.querySelectorAll("details")) {
    let dc = null; try { dc = getComputedStyle(d, "::details-content"); } catch {}
    const panel = d.querySelector(":scope > :not(summary)"); const pcs = panel && getComputedStyle(panel);
    const dur = (x) => (x ? Math.max(...x.transitionDuration.split(",").map(parseFloat)) : 0);
    const anim = (pcs && pcs.animationName !== "none") || dur(dc) > 0 || dur(pcs) > 0;
    if (!anim) push("toggleNoTransition", { sel: path(d), text: snip(d.querySelector("summary")?.textContent.trim() || "") });
    else if (dc && dur(dc) > 0) push("toggleTransitionNote", { sel: path(d), via: "::details-content (no Safari/Firefox support)" }, 3);
  }
  // tabs and segmented views: the panel swap itself must move (fade, blur, slide), or the content flashes
  for (const tl of document.querySelectorAll("[role=tablist]")) {
    if (inMock(tl)) continue;
    const panels = [...tl.querySelectorAll("[role=tab][aria-controls]")].map((t) => document.getElementById(t.getAttribute("aria-controls"))).filter(Boolean);
    if (panels.length < 2) continue;
    const moves = panels.some((p) => { const c = getComputedStyle(p); return c.animationName !== "none" || Math.max(...c.transitionDuration.split(",").map(parseFloat)) > 0; });
    if (!moves) push("tabNoTransition", { sel: path(tl), tabs: panels.length, text: snip(tl.textContent.trim()) }, 10);
  }
  for (const t of all.filter((e) => e.matches("[aria-expanded], [aria-haspopup], [popovertarget]"))) push("toggleCheckInCode", { sel: path(t), text: snip(t.textContent.trim()), note: "open it in code: does its panel have a transition?" }, 10);
  for (const el of all) { const cs = getComputedStyle(el); if (cs.animationName !== "none" && cs.animationIterationCount === "infinite" && vis(el)) push("infiniteAnimation", { sel: path(el), name: cs.animationName, duration: cs.animationDuration, text: snip(el.textContent.trim()) }); }
  for (const el of all) { const cs = getComputedStyle(el); if (/caret|cursor|blink/i.test(cs.animationName) || (/blink/i.test(el.className?.toString?.() || "") && cs.animationName !== "none")) push("blinkingCursor", { sel: path(el) }); }

  // hero template as a set
  const h1 = document.querySelector("h1");
  if (h1 && !inMock(h1)) {
    const hb = box(h1); const hcs = getComputedStyle(h1);
    const centered = hcs.textAlign === "center" || Math.abs((hb.x + hb.w / 2) - innerWidth / 2) < 24;
    const pillAbove = (C.pills || []).some((p) => p.where === "above-h1");
    const hero = h1.closest("section, header, main > div") || h1.parentElement;
    const ctas = [...hero.querySelectorAll("a, button")].filter((a) => vis(a) && box(a).y > hb.y + hb.h && box(a).y < hb.y + hb.h + 260 && box(a).h >= 36);
    const hr = hero.getBoundingClientRect(); const inHero = (x) => { const bx = x.box; return bx ? bx.y < hr.bottom + scrollY && bx.y + bx.h > hr.top + scrollY : hero.matches(x.sel?.split(" > ").pop()?.replace(/::(before|after)$/, "") || "x"); };
    const glowBehind = [...(C.radialBackground || []), ...(C.blurBlob || [])].some(inHero);
    push("heroTemplate", { centered, pillAbove, ctaCount: ctas.length, glowBehind, matches: [centered, pillAbove, ctas.length === 2, glowBehind].filter(Boolean).length });
  }
  // identical sibling cards (3+ same size and same structure)
  const parents = new Set(all.filter((e) => e.children.length >= 3).map((e) => e));
  for (const p of parents) {
    const kids = [...p.children].filter((k) => vis(k) && !inMock(k)); if (kids.length < 3) continue;
    const sig = (k) => [...k.querySelectorAll("*")].slice(0, 12).map((x) => x.tagName).join(",");
    const r0 = kids[0].getBoundingClientRect(); if (r0.width < 160 || r0.height < 120) continue;
    const same = kids.filter((k) => { const r = k.getBoundingClientRect(); return Math.abs(r.width - r0.width) < 2 && Math.abs(r.height - r0.height) < 2 && sig(k) === sig(kids[0]); });
    if (same.length >= 3 && same.length === kids.length) push("identicalCards", { sel: path(p), count: same.length, cardSize: R(r0.width) + "×" + R(r0.height), hasIconTile: !!kids[0].querySelector("svg, img") }, 10);
  }
  // emoji standing in for an icon (an element whose own text is only emoji), or opening a heading, button or list item
  const EMO = /\p{Extended_Pictographic}/u, ONLY_EMO = /^[\p{Extended_Pictographic}️‍\s]+$/u;
  for (const el of all) { if (!vis(el) || inMock(el)) continue; const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim(); if (!own || !EMO.test(own)) continue;
    if (ONLY_EMO.test(own) || (el.matches("h1,h2,h3,h4,h5,h6,button,a,li") && EMO.test([...own][0]))) push("emojiIcon", { sel: path(el), text: snip(own) }, 20); }
  // a card shadow that grows heavy on hover (blur jumps to 10px or more and at least doubles)
  const blurOf = (sh) => Math.max(0, ...(sh || "").split(/,(?![^(]*\))/).map((l) => { const n = l.replace(/rgba?\([^)]*\)|oklch\([^)]*\)|#[0-9a-f]+|inset/gi, "").trim().split(/\s+/).map(parseFloat).filter((x) => !isNaN(x)); return n[2] || 0; }));
  for (const hr of hoverRules) { const hs = hr.style.getPropertyValue("box-shadow"); if (!hs || /var\(/.test(hs)) continue; const hb = blurOf(hs);
    for (const sel of hr.base) { let els = []; try { els = [...document.querySelectorAll(sel)].filter((e) => vis(e) && !inMock(e)); } catch {} if (!els.length) continue;
      const b0 = blurOf(getComputedStyle(els[0]).boxShadow === "none" ? "" : getComputedStyle(els[0]).boxShadow); const r = els[0].getBoundingClientRect();
      if (hb >= 10 && hb >= 2 * Math.max(b0, 1) && r.width >= 160 && !(C.hoverHeavyShadow || []).some((x) => x.sel === path(els[0]))) push("hoverHeavyShadow", { sel: path(els[0]), count: els.length, blur: R(b0) + "px → " + R(hb) + "px" }, 10); } }
  // sibling cards in one row whose title or action sits at a different height from the neighbors'
  for (const p of parents) {
    const kids = [...p.children].filter((k) => vis(k) && !inMock(k) && k.getBoundingClientRect().width >= 160 && k.getBoundingClientRect().height >= 120); if (kids.length < 3) continue;
    const rows = {}; for (const k of kids) { const t = Math.round(k.getBoundingClientRect().top / 8); (rows[t] ||= []).push(k); }
    const all3 = Object.values(rows).filter((r) => r.length >= 2); const cards = kids;
    const off = (k, q) => { const e = k.querySelector(q); return e ? e.getBoundingClientRect().top - k.getBoundingClientRect().top : null; };
    for (const q of ["h2,h3,h4,h5,h6,strong", "a.btn, button, a[class*=btn], a[class*=button]"]) {
      const vals = cards.map((k) => off(k, q)).filter((v) => v !== null); if (vals.length < 3) continue;
      const mode = vals.sort((a, b) => vals.filter((v) => Math.abs(v - a) < 3).length - vals.filter((v) => Math.abs(v - b) < 3).length).pop();
      const odd = cards.filter((k) => { const v = off(k, q); return v !== null && Math.abs(v - mode) > 6; });
      if (odd.length && odd.length < cards.length / 2) push("cardOffRhythm", { sel: path(odd[0]), parent: path(p), what: q.startsWith("h") ? "title" : "action", offset: R(off(odd[0], q)) + "px vs " + R(mode) + "px" }, 10); } }
  // the framework's default indigo/violet on buttons (Q6, AI palette; a documented brand color moves it out)
  const INDIGO = ["#6366f1", "#4f46e5", "#4338ca", "#7c3aed", "#8b5cf6"];
  for (const e of interactive) { const c = parseColor(getComputedStyle(e).backgroundColor); if (!c || c.a < 0.5) continue; const hx = "#" + [c.r, c.g, c.b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join(""); if (INDIGO.includes(hx)) push("defaultIndigo", { sel: path(e), color: hx, text: snip(e.textContent.trim()) }, 10); }
  // scales: font sizes, radii, transitions; page craft: motion curves the framework does not ship
  const PRESET = /cubic-bezier\((0\.4, 0, 0\.2, 1|0\.4, 0, 1, 1|0, 0, 0\.2, 1|0\.25, 0\.1, 0\.25, 1|0\.42, 0, 1, 1|0, 0, 0\.58, 1|0\.42, 0, 0\.58, 1)\)/g;
  const sizes = {}, radii = {}; let transitionAll = 0, customEasing = 0; const transitionAllSamples = [], customEasingSamples = [];
  for (const el of all) { if (!vis(el)) continue; const cs = getComputedStyle(el); if (ownText(el)) sizes[Math.round(parseFloat(cs.fontSize))] = (sizes[Math.round(parseFloat(cs.fontSize))] || 0) + 1; const br = parseFloat(cs.borderTopLeftRadius); if (br > 0) radii[Math.round(br)] = (radii[Math.round(br)] || 0) + 1; if (/(^|,\s*)all\b/.test(cs.transitionProperty) && parseFloat(cs.transitionDuration) > 0) { transitionAll++; if (transitionAllSamples.length < 5) transitionAllSamples.push(path(el)); }
    const moving = Math.max(...cs.transitionDuration.split(",").map(parseFloat)) > 0 || cs.animationName !== "none";
    if (moving && /cubic-bezier|linear\(/.test((cs.transitionTimingFunction + " " + cs.animationTimingFunction).replace(PRESET, ""))) { customEasing++; if (customEasingSamples.length < 5) customEasingSamples.push(path(el)); } }

  // radius: a pill control next to a small-radius control in the same row (within 24px)
  const ctrls = interactive.filter((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return r.height >= 24 && r.height <= 64 && ((parseColor(cs.backgroundColor)?.a || 0) > 0.05 || parseFloat(cs.borderTopWidth) >= 1); });
  const ratio = (e) => Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, e.getBoundingClientRect().height / 2) / e.getBoundingClientRect().height;
  const seenPair = new Set();
  for (const a of ctrls) for (const b2 of ctrls) {
    if (a === b2 || a.contains(b2) || b2.contains(a)) continue; const ra = a.getBoundingClientRect(), rb = b2.getBoundingClientRect();
    if (Math.abs((ra.top + ra.height / 2) - (rb.top + rb.height / 2)) > 4 || rb.left - ra.right < 0 || rb.left - ra.right > 24) continue;
    const [pa, pb] = [ratio(a), ratio(b2)];
    if ((pa >= 0.5 && pb < 0.3) || (pb >= 0.5 && pa < 0.3)) { const k = path(a) + "|" + path(b2); if (seenPair.has(k)) continue; seenPair.add(k);
      push("radiusMismatch", { pill: snip((pa >= 0.5 ? a : b2).textContent.trim()), other: snip((pa >= 0.5 ? b2 : a).textContent.trim()), pillSel: path(pa >= 0.5 ? a : b2), otherSel: path(pa >= 0.5 ? b2 : a), otherRadiusPx: R(parseFloat(getComputedStyle(pa >= 0.5 ? b2 : a).borderTopLeftRadius) || 0) }, 10); }
  }
  // radius: an inner surface inset from a rounded parent whose corner is rounder than the parent's corner minus the gap
  for (const p of all) {
    if (!vis(p)) continue; const pcs = getComputedStyle(p); const ro = parseFloat(pcs.borderTopLeftRadius) || 0; if (ro < 8) continue;
    const pr = p.getBoundingClientRect(); if (pr.width < 120 || pr.height < 80) continue;
    for (const c of p.querySelectorAll(":scope > *, :scope > * > *")) {
      if (!vis(c) || inMock(c)) continue; const ccs = getComputedStyle(c); const ri = parseFloat(ccs.borderTopLeftRadius) || 0; if (ri <= 0) continue;
      const surface = /^(IMG|VIDEO|PICTURE)$/.test(c.tagName) || (parseColor(ccs.backgroundColor)?.a || 0) > 0.05 || ccs.backgroundImage !== "none" || parseFloat(ccs.borderTopWidth) >= 1; if (!surface) continue;
      // only a surface that sits in a corner of the parent, with little room around it ("no breathing room")
      const cr = c.getBoundingClientRect(); const dx = Math.min(cr.left - pr.left, pr.right - cr.right), dy = Math.min(cr.top - pr.top, pr.bottom - cr.bottom); const d = Math.max(dx, dy);
      if (Math.min(dx, dy) < 2 || d > 12 || cr.width < pr.width * 0.5) continue;
      const expected = Math.max(0, ro - d);
      if (ri > expected + 4) { push("nestedRadius", { sel: path(c), parent: path(p), outerPx: R(ro), innerPx: R(ri), gapPx: R(d), expectedPx: R(expected) }, 10); break; }
    }
  }
  // skeleton placeholders: 3+ empty gray bars or boxes inside one container, standing where content should be
  const skel = new Map();
  for (const e of all) {
    if (!vis(e) || e.children.length || e.textContent.trim()) continue; const cs = getComputedStyle(e); const c = parseColor(cs.backgroundColor); if (!c || c.a < 0.3 || sat(c) > 0.12) continue;
    const r = e.getBoundingClientRect(); if (r.height < 6 || r.height > 24 || r.width < 40) continue;
    const host = e.parentElement?.parentElement || e.parentElement; skel.set(host, [...(skel.get(host) || []), e]);
  }
  for (const [host, bars] of skel) if (bars.length >= 3) push("skeletonPlaceholder", { sel: path(host), bars: bars.length }, 10);
  // targets under 24×24px that are not links inside a sentence (WCAG 2.5.8)
  // spacing exception: a 24px circle on the target's center touches no other target
  const tRects = interactive.map((e) => e.getBoundingClientRect());
  const spaced = (r) => { const cx = r.left + r.width / 2, cy = r.top + r.height / 2; return tRects.every((o) => o === r || Math.hypot(Math.max(o.left - cx, 0, cx - o.right), Math.max(o.top - cy, 0, cy - o.bottom)) >= 12); };
  for (const e of interactive) { const r = e.getBoundingClientRect(); if (r.width >= 24 && r.height >= 24) continue; if (e.matches("a") && e.closest("p, li") && ownText(e.closest("p, li")).length > 20) continue; if (spaced(tRects[interactive.indexOf(e)])) continue; push("smallTarget", { sel: path(e), size: R(r.width) + "×" + R(r.height), text: snip(e.textContent.trim() || e.getAttribute("aria-label") || e.tagName) }, 15); }

  return {
    excludedAsProductMockOrIllustration: mockCount,
    scales: { fontSizes: Object.entries(sizes).sort((a, b) => a[0] - b[0]), radii: Object.entries(radii).sort((a, b) => b[1] - a[1]).slice(0, 10), transitionAll, transitionAllSamples },
    craft: { customEasing, customEasingSamples },
    page: { title: document.title, width: innerWidth, docHeight: document.documentElement.scrollHeight, horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1 },
    identity: (() => {
      const hex = (c) => c ? "#" + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("") : null;
      const bgOf = (el) => { for (let a = el; a; a = a.parentElement) { const c = parseColor(getComputedStyle(a).backgroundColor); if (c && c.a > 0.5) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
      const h1 = document.querySelector("h1") || headings[0] || document.body;
      const p = [...document.querySelectorAll("p")].find((e) => vis(e) && ownText(e).length > 40) || document.body;
      const acc = {};
      for (const e of document.querySelectorAll("button, a, [role=button]")) { if (inMock(e) || !vis(e)) continue; for (const prop of ["backgroundColor", "color"]) { const c = parseColor(getComputedStyle(e)[prop]); const L = (Math.max(c?.r || 0, c?.g || 0, c?.b || 0) + Math.min(c?.r || 0, c?.g || 0, c?.b || 0)) / 510; if (c && c.a > 0.5 && sat(c) > 0.3 && L > 0.2 && L < 0.85) { const k = hex(c); acc[k] = (acc[k] || 0) + (prop === "backgroundColor" ? 3 : 1); } } }
      for (const e of texts) { const c = parseColor(getComputedStyle(e).color); if (!c || c.a < 0.5 || sat(c) <= 0.3) continue; const L = (Math.max(c.r, c.g, c.b) + Math.min(c.r, c.g, c.b)) / 510; if (L > 0.2 && L < 0.85) { const k = hex(c); acc[k] = (acc[k] || 0) + 1; } }
      const accent = Object.entries(acc).sort((x, y) => y[1] - x[1])[0]?.[0] || null;
      return { bg: hex(bgOf(h1)), ink: hex(parseColor(getComputedStyle(h1).color)), text: hex(parseColor(getComputedStyle(p).color)), accent,
        headingFont: getComputedStyle(h1).fontFamily, bodyFont: getComputedStyle(p).fontFamily,
        fontCss: [...document.querySelectorAll("link[rel=stylesheet]")].map((l) => l.href).filter((h) => /fonts\.(googleapis|bunny)\.|use\.typekit|fontshare|rsms\.me/.test(h)) };
    })(),
    fonts: Object.entries(fonts).sort((a, b) => b[1] - a[1]).slice(0, 6),
    spacing: { distinctValues: Object.keys(vals).length, shareOn4pxGrid: total ? R(on4 / total) : null, offScale, mostUsed: topVal ? { px: +topVal[0], uses: topVal[1] } : null },
    strokes: { surfaces, stroked, share: surfaces ? R(stroked / surfaces) : 0, byType: Object.entries(strokeByType).sort((a, b) => b[1] - a[1]).slice(0, 15) },
    candidates: C,
    counts: N,
  };
}

// ---------------------------------------------------------------- designer signals
// Shares from 0 to 1 over the finding's elements (and their text descendants):
// upper = text set in capitals; track = letter-spacing off (> 0.05em under 28px, < -0.03em from 28px);
// mono = monospace family; brand = uses one of the page's two dominant chromatic hues;
// craft = custom easing curve (not a browser or Tailwind preset), layered backgrounds, masks or blend modes; repeat = 3+ instances.
function SIGNALS(selector) {
  let els = []; try { els = [...document.querySelectorAll(selector)]; } catch { return { found: 0 }; }
  els = els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  if (!els.length) return { found: 0 };
  const total = els.length; els = els.slice(0, 12);
  const nums = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const hsl = (c) => { const [r0, g0, b0, a = 1] = nums(colorsIn(c)[0] || ""); if (r0 === undefined || a < 0.5) return null; const r = r0 / 255, g = g0 / 255, b = b0 / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return { h: 0, s: 0, l }; const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return { h, s, l }; };
  const cvx = (window.__slopCvx ||= document.createElement("canvas").getContext("2d", { willReadFrequently: true }));
  const toRgba = (c) => { if (/^rgba?\(/.test(c)) return c; cvx.clearRect(0, 0, 1, 1); cvx.fillStyle = "rgba(0,0,0,0)"; cvx.fillStyle = c; cvx.fillRect(0, 0, 1, 1); const [r, g, b, a] = cvx.getImageData(0, 0, 1, 1).data; return `rgba(${r}, ${g}, ${b}, ${a / 255})`; };
  const colorsIn = (str) => (String(str || "").match(/(?:rgba?|hsla?|lab|lch|oklab|oklch|color)\([^()]*\)/g) || []).map(toRgba);
  const chroma = (c) => { const x = hsl(c); return x && x.s > 0.25 && x.l > 0.12 && x.l < 0.92 ? x : null; };
  if (!window.__slopPal) {
    const b = {};
    for (const e of document.body.querySelectorAll("*")) { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); if (!r.width) continue;
      const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim().length;
      const fc = chroma(cs.color); if (fc && t) b[Math.floor(fc.h / 20)] = (b[Math.floor(fc.h / 20)] || 0) + t * 40;
      const bc = chroma(cs.backgroundColor); if (bc) b[Math.floor(bc.h / 20)] = (b[Math.floor(bc.h / 20)] || 0) + Math.min(r.width * r.height, 400000);
      for (const gc of colorsIn(cs.backgroundImage).map(chroma).filter(Boolean)) b[Math.floor(gc.h / 20)] = (b[Math.floor(gc.h / 20)] || 0) + Math.min(r.width * r.height, 400000) / 3; }
    window.__slopPal = Object.entries(b).sort((x, y) => y[1] - x[1]).slice(0, 2).map((x) => +x[0]);
  }
  const pal = window.__slopPal;
  const inPal = (c) => { const x = chroma(c); if (!x) return false; const k = Math.floor(x.h / 20); return pal.some((p) => Math.min(Math.abs(p - k), 18 - Math.abs(p - k)) <= 1); };
  const PRESET = /cubic-bezier\((0\.4, 0, 0\.2, 1|0\.4, 0, 1, 1|0, 0, 0\.2, 1|0\.25, 0\.1, 0\.25, 1|0\.42, 0, 1, 1|0, 0, 0\.58, 1|0\.42, 0, 0\.58, 1)\)/g;
  const own = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
  let tx = 0, up = 0, tr = 0, mo = 0, br = 0, cr = 0;
  for (const el of els) {
    const nodes = [el, ...el.querySelectorAll("*")].slice(0, 40);
    let b = false, c = false;
    for (const n of nodes) {
      const cs = getComputedStyle(n);
      if (inPal(cs.color) && own(n) || inPal(cs.backgroundColor) || (parseFloat(cs.borderTopWidth) > 0 && inPal(cs.borderTopColor)) || colorsIn(cs.backgroundImage + " " + cs.boxShadow).some(inPal)) b = true;
      const ease = (cs.transitionTimingFunction + " " + cs.animationTimingFunction).replace(PRESET, "");
      const layers = (cs.backgroundImage.match(/gradient\(|url\(/g) || []).length;
      if (/cubic-bezier|linear\(/.test(ease) || layers >= 2 || (cs.maskImage && cs.maskImage !== "none") || (cs.webkitMaskImage && cs.webkitMaskImage !== "none") || cs.mixBlendMode !== "normal") c = true;
      const t = own(n); if (t.replace(/[^A-Za-zÀ-ÿ]/g, "").length < 2) continue;
      tx++; const fs = parseFloat(cs.fontSize) || 16; const ls = cs.letterSpacing === "normal" ? 0 : parseFloat(cs.letterSpacing) / fs;
      if (cs.textTransform === "uppercase" || (t === t.toUpperCase() && /[A-Z]{2}/.test(t))) up++;
      if ((fs < 28 && ls > 0.05) || (fs >= 28 && ls < -0.03)) tr++;
      if (/mono|code|courier|menlo|consolas/i.test(cs.fontFamily)) mo++;
    }
    if (b) br++; if (c) cr++;
  }
  const R = (x) => Math.round(x * 100) / 100;
  return { found: total, upper: tx ? R(up / tx) : 0, track: tx ? R(tr / tx) : 0, mono: tx ? R(mo / tx) : 0, brand: R(br / els.length), craft: R(cr / els.length), repeat: total >= 3 ? 1 : 0 };
}

// ---------------------------------------------------------------- run
const result = { url, widths: {} };
try {
  if (signalsArg) {
    // Designer arm: per-finding execution signals, measured on the finding's own elements.
    const out = [];
    const byWidth = {}; findings.forEach((f) => (byWidth[f.width || 1440] ||= []).push(f));
    for (const [w, list] of Object.entries(byWidth)) {
      await load(+w);
      await evaluate(async (max) => { const step = innerHeight * 0.5; for (let y = 0, n = 0; y < document.documentElement.scrollHeight && n < max; y += step, n++) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 250)); } scrollTo(0, 0); await new Promise((r) => setTimeout(r, 900)); }, MAX_SCROLL_STEPS);
      for (const f of list) out.push({ id: f.id, pattern: f.pattern, ...(await evaluate(SIGNALS, f.selector)) });
    }
    writeFileSync(join(outDir, "signals.json"), JSON.stringify(out, null, 1));
    console.log(JSON.stringify({ outDir, signals: "signals.json", count: out.length, notFound: out.filter((o) => !o.found).map((o) => o.id) }));
  } else if (!annotate) {
    for (const w of widths) {
      const l = await load(w); if (l.error) { console.log(JSON.stringify({ error: "page-not-loaded", detail: l.error })); await closeChrome(); process.exit(3); }
      const pre = await evaluate(MEASURE, "pre");
      await evaluate(async (max) => { const step = innerHeight * 0.8; for (let y = 0, n = 0; y < document.documentElement.scrollHeight && n < max; y += step, n++) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); await new Promise((r) => setTimeout(r, 600)); }, MAX_SCROLL_STEPS);
      const m = await evaluate(MEASURE, "post");
      m.hiddenOnLoad = pre;
      writeFileSync(join(outDir, `measure-${w}.json`), JSON.stringify(m, null, 1));
      const h = Math.min(m.page.docHeight, 16000);
      // pages with their own smooth scroll keep easing after scrollTo(0, 0): make sure the page sits at the top before the capture
      await evaluate(async () => { document.documentElement.style.setProperty("scroll-behavior", "auto", "important"); for (let i = 0; i < 10; i++) { scrollTo(0, 0); document.scrollingElement.scrollTop = 0; await new Promise((r) => setTimeout(r, 120)); if (scrollY === 0) break; } });
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } }, S);
      writeFileSync(join(outDir, `shot-${w}.png`), Buffer.from(shot.data, "base64"));
      result.widths[w] = { json: `measure-${w}.json`, shot: `shot-${w}.png`, counts: Object.fromEntries(Object.entries(m.candidates).map(([k, v]) => [k, v.length])), strokesShare: m.strokes.share, spacingOn4: m.spacing.shareOn4pxGrid, customEasing: m.craft.customEasing, hiddenOnLoad: pre.hiddenOnLoad, overflow: m.page.horizontalOverflow };
    }
    console.log(JSON.stringify({ outDir, ...result }, null, 1));
  } else {
    const byWidth = {}; findings.forEach((f) => (byWidth[f.width || 1440] ||= []).push(f));
    const cards = [];
    for (const [w, list] of Object.entries(byWidth)) {
      await load(+w);
      await evaluate(async (max) => { const step = innerHeight * 0.5; for (let y = 0, n = 0; y < document.documentElement.scrollHeight && n < max; y += step, n++) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 250)); } scrollTo(0, 0); await new Promise((r) => setTimeout(r, 900)); }, MAX_SCROLL_STEPS);
      // the crops show the page in its final state: anything an entrance animation still holds invisible is forced visible
      // (the hidden-on-load finding comes from the measurement run, not from these crops)
      await evaluate(async () => {
        for (const e of document.body.querySelectorAll("*")) {
          const cs = getComputedStyle(e); const hid = +cs.opacity < 0.05 && e.textContent.trim().length > 0;
          if (cs.transitionDuration !== "0s") e.style.setProperty("transition", "none", "important");
          if (hid) { e.style.setProperty("opacity", "1", "important"); e.style.setProperty("transform", "none", "important"); }
        }
        await new Promise((r) => setTimeout(r, 300));
      });
      for (const f of list) {
        const rects = await evaluate((f) => {
          let els = []; try { els = [...document.querySelectorAll(f.selector)]; } catch { return []; }
          els = els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).slice(0, 3);
          const W = document.documentElement.clientWidth;
          return els.map((e) => { const r = e.getBoundingClientRect(); const x = r.left + scrollX, y = r.top + scrollY, w = Math.min(r.width, W), h = Math.min(r.height, 640);
            const padX = Math.max(96, (Math.max(560, w + 192) - w) / 2), padY = Math.max(72, Math.min(160, h * 0.6));
            const cx = Math.max(0, Math.min(x - padX, W - Math.min(W, w + 2 * padX))); const cw = Math.min(W - cx, w + 2 * padX);
            const ch = Math.max(h + 2 * padY, Math.round(cw * 0.45)); const PH = document.documentElement.scrollHeight; const cy = Math.max(0, Math.min(y + h / 2 - ch / 2, PH - ch));
            return { mark: { x, y, w, h }, clip: { x: cx, y: cy, w: cw, h: ch } }; });
        }, f);
        const imgs = [];
        for (let i = 0; i < rects.length; i++) {
          const { mark, clip } = rects[i];
          await evaluate((m) => { document.querySelectorAll(".__slop_mark").forEach((e) => e.remove()); const d = document.createElement("div"); d.className = "__slop_mark"; Object.assign(d.style, { position: "absolute", left: m.x - 4 + "px", top: m.y - 4 + "px", width: m.w + 8 + "px", height: m.h + 8 + "px", border: "3px solid #ff2d55", borderRadius: "6px", zIndex: 2147483647, pointerEvents: "none" }); document.body.appendChild(d); }, mark);
          const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: clip.x, y: clip.y, width: clip.w, height: clip.h, scale: 2 } }, S);
          const name = `visual/${f.id}-${i + 1}.png`; mkdirSync(join(outDir, "visual"), { recursive: true }); writeFileSync(join(outDir, name), Buffer.from(shot.data, "base64")); imgs.push(name);
        }
        await evaluate(() => document.querySelectorAll(".__slop_mark").forEach((e) => e.remove()));
        cards.push({ ...f, imgs });
      }
    }
    const saved = (() => { try { return JSON.parse(readFileSync(join(outDir, "measure-1440.json"), "utf8")); } catch { return null; } })();
    const agentMd = (() => { try { return readFileSync(resolve(agentArg), "utf8"); } catch { return null; } })();
    const named = (() => { try { return JSON.parse(readFileSync(join(outDir, "page.json"), "utf8")).name; } catch { return null; } })();
    // the name opens the copied answers block: one line, so it cannot add lines of its own
    const pageName = String(named || saved?.page?.title || (() => { try { return new URL(url).host || url; } catch { return url; } })()).replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, " ").trim().slice(0, 120);
    const html = renderVisual(pageName, agentMd ? fillFromReport(cards, agentMd) : cards, new Date(), saved?.identity || null, agentMd ? agentParts(agentMd) : null, agentMd ? noticesFrom(agentMd) : []);
    writeFileSync(join(outDir, "slop-report-visual.html"), html);
    console.log(JSON.stringify({ outDir, visual: "slop-report-visual.html", cards: cards.length, missing: cards.filter((c) => !c.imgs.length).map((c) => c.id) }));
  }
} finally {
  await closeChrome();
}
process.exit(0);
