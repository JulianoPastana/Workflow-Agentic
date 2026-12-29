#!/usr/bin/env node
// Designer arm: the explicit score that decides which list a finding goes to.
//   final = S × (1 − R × k)
//   S (slop points)   = 0.8 for a severe pattern, 0.6 for any other named pattern;
//                       + 0.15 uppercase, + 0.15 letter-spacing off, + 0.10 monospace outside code, + 0.10 repeated 3+ times (max 1)
//   R (design points) = 0.25 each: uses the brand's colors · visible craft · type measurements pass · has a function
//   k (brand shield)  = 0 with no documented brand or design system · 0.5 documented, element not in it · 0.9 element in it
//                       with the design-craft seal: 1 on every element · published site with no code and no seal: not computed (shown as —, counts as 0)
//   lists: ≥ 0.5 priority · 0.3–0.5 needs confirmation · < 0.3 present but decided. `always` findings skip the score.
// The design-craft seal is computed here from the page measurement and the flags, never set by hand (see below).
// Usage: node score.mjs .slop/findings.json .slop/signals.json [--measure .slop/measure-1440.json] [--documented] [--code-system] [--no-code] [--out .slop/scores.json]
//   -> scores.json (one row per finding) and seal.json (the seal and why)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const valued = new Set(["--out", "--measure"].map((n) => opt(n)).filter(Boolean));
const [fFile, sFile] = args.filter((a) => !a.startsWith("--") && !valued.has(a));
if (!fFile || !sFile) { console.error("usage: node score.mjs findings.json signals.json [--measure measure-1440.json] [--documented] [--code-system] [--no-code] [--out scores.json]"); process.exit(1); }
const documented = args.includes("--documented");
const noCode = args.includes("--no-code");
const out = opt("--out") || fFile.replace(/findings\.json$/, "scores.json");
const mFile = opt("--measure") || join(dirname(fFile), "measure-1440.json");

// ---- the design-craft seal: points of design evidence, one per source
//   page point: the page passes the design questions Q1–Q6 of the walk. A question fails on one of its severe patterns
//     (or blurred radial light, grid background, glow under a button: 1 is enough) or on any other pattern found 3+ times.
//     Q7 (transitions, hover) and Q8 (reading) never decide the seal: a missing detail is a finding, not a verdict on the design.
//     Check-only candidates (pills, near-miss alignment) count only when a finding confirms them: `"check": "<key>"` with `"function": false`.
//   code point (--code-system): the code shows a system of its own (see SKILL.md) · design-system point (--documented)
//   with code: seal = page point + at least one of the other two · published site with no code: page point alone, with a notice that it may be wrong
const ONE = new Set(["gridLines", "radialBackground", "blurBlob", "glowUnderButton"]);
const SEVERE = new Set(["sizePair", "wideTracking", "crushedTracking", "uppercaseOnHeading", "zeroOrdinals", "dots", "uppercaseElsewhere", "cardOffRhythm", "hoverHeavyShadow", "identicalCards", "heroTemplate3"]);
const QUESTIONS = {
  Q1: ["heroTemplate3", "identicalCards", "cardOffRhythm", "nearMissAlignment"],
  Q2: ["gridLines", "radialBackground", "blurBlob", "placeholderText", "skeletonPlaceholder"],
  Q3: ["sizePair", "wideTracking", "crushedTracking", "italicHeadlinePart", "uppercaseElsewhere", "smallBold", "flatGradientText"],
  Q4: ["uppercaseOnHeading", "zeroOrdinals", "dots", "pills", "emojiIcon"],
  Q5: ["glowUnderButton", "hardOffsetShadow", "stripes", "borderPlusWideShadow", "hoverHeavyShadow", "radiusMismatch", "nestedRadius", "sideAccentBorder", "glassCard"],
  Q6: ["defaultIndigo"],
};
const CHECK_ONLY = new Set(["pills", "nearMissAlignment"]);
const codeSystem = args.includes("--code-system");
const findingsRaw = JSON.parse(readFileSync(fFile, "utf8"));
const confirmed = new Set(findingsRaw.filter((f) => f.check && f.function === false).map((f) => f.check));
let seal = { seal: false, measured: false, reasons: ["no measurement file: seal not computed"] };
if (existsSync(mFile)) {
  const m = JSON.parse(readFileSync(mFile, "utf8")); const cand = m.candidates || {};
  const n = { ...Object.fromEntries(Object.entries(cand).map(([k, v]) => [k, (v || []).length])), ...(m.counts || {}) }; // true counts beyond the sample cap
  n.heroTemplate3 = (cand.heroTemplate || []).some((h) => h.matches >= 3) ? 1 : 0;
  if (documented) n.defaultIndigo = 0; // a documented brand color is the user's decision
  const grid = m.spacing?.shareOn4pxGrid ?? 0, strokes = m.strokes?.share ?? 1;
  const fails = {};
  for (const [q, keys] of Object.entries(QUESTIONS)) {
    const hit = keys.filter((k) => n[k] && (CHECK_ONLY.has(k) ? confirmed.has(k) : ONE.has(k) || SEVERE.has(k) || n[k] >= 3)).map((k) => `${k} ×${n[k]}`);
    if (q === "Q1" && grid < 0.8) hit.push(`spacing on the 4px grid ${grid} (needs ≥ 0.8)`);
    if (q === "Q5" && strokes > 0.5) hit.push(`bordered surfaces ${strokes} (needs ≤ 0.5)`);
    if (hit.length) fails[q] = hit;
  }
  const page = Object.keys(fails).length === 0;
  const points = { page, code: noCode ? null : codeSystem, designSystem: noCode ? null : documented };
  const ok = page && (noCode || codeSystem || documented);
  seal = { seal: ok, measured: true, points, failedQuestions: fails,
    reasons: [(page ? "✓ " : "✗ ") + "page passes design questions Q1–Q6" + (page ? "" : ": " + Object.entries(fails).map(([q, h]) => `${q} ${h.join(", ")}`).join(" · ")),
      ...(noCode ? ["– code and design system not available (published site): page point alone decides"] : [(codeSystem ? "✓ " : "✗ ") + "code shows its own system", (documented ? "✓ " : "✗ ") + "documented design system or brand"])] };
}
seal.mode = noCode ? "published site, no code" : "project with code";
seal.notices = [
  ...(seal.seal ? ["Notice: this page is very well made and was probably refined by a designer. Only strong slop and use problems are listed as findings; the rest moved to Needs your confirmation or Present but decided, and nothing was dropped."] : []),
  ...(noCode ? [seal.seal ? "Notice: reviewed from the published site, without the project's code or brand documents. The seal rests on what the screen shows alone, so this result is less certain and may be wrong for lack of concrete data; the brand factor was not computed and the seal gives every element full design weight instead." : "Notice: reviewed from the published site, without the project's code or brand documents. This result is less certain and may be wrong for lack of concrete data; the brand factor was not computed."] : []),
];

const findings = findingsRaw;
const signals = Object.fromEntries(JSON.parse(readFileSync(sFile, "utf8")).map((s) => [String(s.id), s]));
const r2 = (x) => Math.round(x * 100) / 100;
const rows = findings.map((f) => {
  const s = signals[String(f.id)] || { found: 0, upper: 0, track: 0, mono: 0, brand: 0, craft: 0, repeat: 0 };
  // a border kept on hover is always reported, except on a page with the seal: there it is scored like any pattern
  if (f.always && !(f.hover_border && seal.seal)) return { id: f.id, list: "priority", always: true, final: 1 };
  // AI signature (blurred radial light): first and listed, even in brand colors; a documented decision moves it to decided,
  // visible craft measured on the element (layers, motion, mask) to needs confirmation
  if (f.signature) return { id: f.id, signature: true, found: s.found, final: f.in_ds ? 0 : s.craft >= 0.5 ? 0.4 : 1,
    list: f.in_ds ? "present but decided" : s.craft >= 0.5 ? "needs confirmation" : "priority" };
  const typeFails = s.upper >= 0.5 || s.track >= 0.5 || s.mono >= 0.5;
  const S = Math.min(1, (f.severe ? 0.8 : 0.6) + 0.15 * (s.upper >= 0.5) + 0.15 * (s.track >= 0.5) + 0.1 * (s.mono >= 0.5) + 0.1 * (s.repeat ? 1 : 0));
  const R = 0.25 * (s.brand >= 0.5) + 0.25 * (s.craft >= 0.5) + 0.25 * !typeFails + 0.25 * !!f.function;
  const k = seal.seal ? 1 : noCode ? null : !documented ? 0 : f.in_ds ? 0.9 : 0.5;
  const final = S * (1 - R * (k ?? 0));
  const list = final >= 0.5 ? "priority" : final >= 0.3 ? "needs confirmation" : "present but decided";
  return { id: f.id, list, final: r2(final), S: r2(S), R: r2(R), k, found: s.found,
    design: { brand: s.brand >= 0.5, craft: s.craft >= 0.5, typePasses: !typeFails, function: !!f.function } };
});
writeFileSync(out, JSON.stringify(rows, null, 1));
writeFileSync(join(dirname(out), "seal.json"), JSON.stringify(seal, null, 1));
console.log(`design-craft seal: ${seal.seal ? "YES" : "no"} · ${seal.mode}\n  ${seal.reasons.join("\n  ")}`);
for (const n of seal.notices) console.log(n);
for (const r of rows) console.log(`${String(r.id).padEnd(6)} ${String(r.final).padEnd(5)} ${r.list}${r.always ? " (always reported)" : r.signature ? " (AI signature)" : `  S ${r.S} · R ${r.R} · k ${r.k ?? "—"}`}`);
