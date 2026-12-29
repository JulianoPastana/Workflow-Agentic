// Visual report: the human view (side list by severity, page identity, marked crops, score bar, reading marker)
// and the agent view (slop-report.md as a plain doc), switched in place. Written by measure.mjs --annotate.
const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const inline = (t) => esc(t).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

export function parseAgent(md) {
  let title = "", intro = [], sections = [], cur = null, block = null;
  const flush = () => { if (block && cur) cur.blocks.push(block); block = null; };
  for (const raw of md.split("\n")) {
    const l = raw.replace(/\s+$/, "");
    if (/^# /.test(l)) { title = l.slice(2); continue; }
    if (/^## /.test(l)) { flush(); cur = { name: l.slice(3), blocks: [], text: [] }; sections.push(cur); continue; }
    const head = l.match(/^(\d+)\.\s+(.*)$/);
    if (head && cur) { flush(); block = { n: +head[1], title: head[2], fields: [], tags: "" }; continue; }
    if (block && /^\s{2,}\S/.test(l)) {
      const t = l.trim(); const kv = t.match(/^(Where|Severity|Score|Measured|Function|Why it looks AI-made|WCAG|Solution):\s*(.*)$/);
      if (kv) block.fields.push([kv[1], kv[2]]); else if (/^(seen|code-read)/.test(t)) block.tags = t; else if (block.fields.length) block.fields[block.fields.length - 1][1] += " " + t;
      continue;
    }
    if (!l.trim()) continue;
    flush();
    if (cur) cur.text.push(l); else intro.push(l);
  }
  flush();
  return { title, intro, sections };
}

// Fills each finding's report text from its block in slop-report.md (matched by "ref", the problem's number there),
// so the agent writes that text once: in the report, not again in findings.json.
export function fillFromReport(cards, md) {
  const { sections } = parseAgent(md);
  // the report's own language, not the page's: quoted page text (in "…" or `…`) does not count
  const prose = md.replace(/"[^"\n]*"|“[^”\n]*”|`[^`\n]*`/g, " ").toLowerCase();
  const hits = (re) => (prose.match(re) || []).length;
  const pt = hits(/(?<!\p{L})(não|que|para|com|uma|são|está|página|botão)(?!\p{L})/gu) > hits(/(?<!\p{L})(the|and|with|is|are|this|page|button)(?!\p{L})/gu);
  const THEME = pt ? ["Estrutura", "Fundo e imagem", "Tipografia", "Textos pequenos e selos", "Bordas e sombras", "Paleta", "Interação e movimento", "Leitura"]
    : ["Structure", "Background and imagery", "Type", "Small texts and badges", "Strokes and shadows", "Palette", "Interaction and motion", "Readability"];
  const byN = new Map();
  for (const s of sections) for (const b of s.blocks) byN.set(b.n, { b, section: s.name.toLowerCase() });
  return cards.map((c) => {
    const hit = byN.get(+c.ref); if (!hit) return c;
    const f = Object.fromEntries(hit.b.fields);
    const sev = (f.Severity || "").match(/breaks use|hurts reading|cosmetic/i)?.[0]?.toLowerCase();
    const q = (f.Severity || "").match(/Q([1-8])/)?.[1];
    const score = (f.Score || "").match(/^\s*([01](?:[.,]\d+)?)/)?.[1];
    const list = /confirmation/.test(hit.section) ? "needs confirmation" : /decided/.test(hit.section) ? "present but decided" : "priority";
    return { label: hit.b.title, where: f.Where, evidence: f.Measured, fn: f.Function, why: f["Why it looks AI-made"], wcag: f.WCAG, solution: f.Solution,
      signature: /signature|assinatura/.test(hit.section),
      severity: sev, q: q ? THEME[q - 1] : undefined, human: /needs human direction/.test(hit.b.tags), list,
      ...(score !== undefined ? { score: +score.replace(",", ".") } : {}),
      ...Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined && v !== null && v !== "")) };
  });
}

export function noticesFrom(md) {
  const out = [];
  for (const l of md.split("\n")) { if (/^## /.test(l)) break; const m = l.match(/^\s*(?:[-*>]\s*)*Notice:\s*(.+)$/); if (m) out.push(m[1].trim()); }
  return out.slice(0, 3);
}

export function agentParts(md) {
  const { title, intro, sections } = parseAgent(md);
  const textBlock = (arr) => {
    let out = "", list = false;
    for (const l of arr) {
      if (/^\s*- /.test(l)) { if (!list) { out += "<ul>"; list = true; } out += `<li>${inline(l.replace(/^\s*- /, ""))}</li>`; }
      else { if (list) { out += "</ul>"; list = false; } out += `<p>${inline(l)}</p>`; }
    }
    return out + (list ? "</ul>" : "");
  };
  const items = [];
  const blockHtml = (b) => { items.push(b.title); const n = items.length; return `<article class="item" id="a${n}"><h3>${inline(b.title)}</h3><dl>${b.fields.map(([k, v]) => `<div><dt>${k}</dt><dd>${inline(v)}</dd></div>`).join("")}</dl>${b.tags ? `<p class="tags">${inline(b.tags)}</p>` : ""}</article>`; };
  const body = sections.map((s) => `<section><h2>${inline(s.name)}</h2>${textBlock(s.text)}${s.blocks.map(blockHtml).join("")}</section>`).join("");
  return { title: inline(title), intro: textBlock(intro), body, items: items.map(esc) };
}

export function renderVisual(pageName, cards, date, identity, agent, notices = []) {
  // inputs come from a third-party page: fonts keep only font-name characters, stylesheets only known font hosts,
  // and crops only the local PNGs measure.mjs wrote, so nothing in the page can inject CSS or a javascript: link
  const safeFont = (v) => { let f = String(v ?? "").replace(/"/g, "'").replace(/[^\w\s,'.-]/g, "").slice(0, 300); if ((f.match(/'/g) || []).length % 2) f = f.replace(/'/g, ""); return f.trim() || "inherit"; };
  const FONT_HOST = /^https:\/\/(fonts\.googleapis\.com|fonts\.bunny\.net|use\.typekit\.net|api\.fontshare\.com|rsms\.me)\/[^"'<>\s]*$/;
  cards = cards.map((c) => ({ ...c, imgs: (c.imgs || []).filter((src) => /^visual\/[\w.-]+\.png$/.test(String(src))) }));
  // the intro box wears the reviewed page's identity, in light and dark; skipped when its own colors fail contrast
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const id = identity && /^#[0-9a-f]{6}$/i.test(identity.bg || "") && /^#[0-9a-f]{6}$/i.test(identity.ink || "") && ratio(identity.bg, identity.ink) >= 4.5 ? identity : null;
  const idCss = id ? `:root{--id-bg:${id.bg};--id-ink:${id.ink};--id-text:${/^#[0-9a-f]{6}$/i.test(id.text || "") && ratio(id.bg, id.text) >= 4.5 ? id.text : id.ink};--id-card:color-mix(in srgb,${id.bg} 50%,#fff)}
.head{background:var(--id-bg);color:var(--id-ink)}
[data-theme=dark]{--id-bg:color-mix(in srgb,${id.ink} 88%,${id.bg});--id-ink:${id.bg};--id-text:color-mix(in srgb,${id.bg} 76%,${id.ink});--id-card:color-mix(in srgb,${id.ink} 78%,${id.bg})}
.head h1{font-family:${safeFont(id.headingFont)};color:var(--id-ink)}
.head .desc,.head .sum span{font-family:${safeFont(id.bodyFont || "inherit")};color:var(--id-text)}
.head .sum a{background:var(--id-card)}
.head .sum a:hover{background:color-mix(in srgb,var(--id-card) 80%,var(--id-ink))}
.head .sum b{color:var(--id-ink)}
.head .sum a.s0 b{color:var(--crit)}` : "";
  // the report's accent (active item, tabs, focus) takes the page's accent, nudged until it holds 3:1 on each theme's background
  const mixHex = (h, t, k) => "#" + [0, 2, 4].map((i) => Math.round(parseInt(h.substr(1 + i, 2), 16) * (1 - k) + parseInt(t.substr(1 + i, 2), 16) * k).toString(16).padStart(2, "0")).join("");
  const fit = (h, bg, toward) => { for (let k = 0; k <= 1; k += 0.05) { const c = mixHex(h, toward, k); if (ratio(c, bg) >= 3) return c; } return null; };
  const acc = identity && /^#[0-9a-f]{6}$/i.test(identity.accent || "") ? { light: fit(identity.accent, "#ffffff", "#000000"), dark: fit(identity.accent, "#111113", "#ffffff") } : null;
  const accCss = acc && acc.light && acc.dark ? `:root{--accent:${acc.light}}[data-theme=dark]{--accent:${acc.dark}}` : "";
  const idFonts = id ? (id.fontCss || []).filter((h) => FONT_HOST.test(String(h))).map((h) => `<link rel="stylesheet" href="${h.replace(/"/g, "&quot;")}">`).join("") : "";
  const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const cap = (v) => { const t = String(v ?? "").trim(); return t ? t[0].toUpperCase() + t.slice(1) : t; };
  // the page chrome follows the report's language: Portuguese when the report is written in it, English otherwise
  // the report's own language: quoted page text ("…", `…`) does not count, so an English report on a Portuguese page stays English
  const prose = cards.map((c) => [c.where, c.why, c.solution].join(" ")).join(" ").replace(/"[^"\n]*"|“[^”\n]*”|`[^`\n]*`/g, " ").toLowerCase();
  const hits = (re) => (prose.match(re) || []).length;
  const PT = hits(/(?<!\p{L})(não|que|para|com|uma|são|está|página|botão)(?!\p{L})/gu) > hits(/(?<!\p{L})(the|and|with|is|are|this|page|button)(?!\p{L})/gu);
  const T = PT ? {
    lang: "pt-BR", dec: ",", s0: "Quebra o uso", s0d: "Resolva antes de publicar.", s1: "Prejudica a leitura", s1d: "Atrapalha quem lê a página.", s2: "Cosmético", s2d: "Detalhes que denunciam a primeira geração.", s9: "Assinatura de IA", s9d: "O que entrega a página na hora. Cada padrão aparece uma vez, com todos os lugares.", note: "Aviso",
    lp: "prioritária", lc: "confirme com o designer", ld: "presente, mas decidido",
    bd: "Presente, mas decidido", bc: "Confirmar com o designer", bp: "Prioritária", rd: "nota abaixo de 0,3", rc: "nota de 0,3 a 0,5", rp: "nota de 0,5 a 1",
    score: "Nota", scoreOf: (v, b) => `Nota ${v} de 1: ${b}`, missing: "O elemento não foi encontrado na página renderizada.", occs: "Ocorrências", occ: (i) => `${i}ª ocorrência`, open: "Abrir em tamanho real ↗",
    measured: "Medido", fn: "Função", why: "Por que parece IA", sol: "Solução", human: "Precisa de direção humana", humanP: "Aqui a decisão é de design: a solução acima é um ponto de partida, não a resposta.",
    cmLabel: "Comentário para quem aplica", cmPh: "Opcional. Se recusar, diga o porquê.", refuse: "Recusar", refusedHint: "Recusado: o Polish pula este problema. Clique para desfazer.",
    comment: "Comentar", editComment: "Editar comentário", save: "Salvar", cancel: "Cancelar",
    review: "revisão de AI slop", reviewCap: "Revisão de AI slop", problems: "Problemas", version: "Versão do relatório", vHuman: "Humano", vAgent: "Agente", theme: "Trocar tema", bySev: "Problemas por gravidade",
    desc: (n) => `${n} problemas encontrados, do que quebra o uso ao cosmético. Cada um traz o print marcado, a medida e a solução de design.`, count: (n) => `${n} problemas`,
    end: "Tirar estes elementos deixa a página mais limpa, não melhor. Cada problema diz o que o elemento tentava fazer: substitua essa função por uma decisão de design em vez de só apagar.",
    yours: "Suas respostas", yoursP: "Comente ou recuse os problemas acima, copie e cole no terminal do Claude. O que você não respondeu é aplicado como está no relatório.",
    fallback: "O navegador não deixou copiar sozinho. Selecione o texto abaixo, copie com Cmd+C e cole no terminal.", ansText: "Texto das respostas", pos: "Posição na leitura",
    js: { saved: "Comentário salvo", deleted: "Comentário excluído", undo: "Desfazer", comment: "Comentar", editComment: "Editar comentário", refuse: "Recusar", refused: "Recusado: o Polish pula este problema. Clique para desfazer.", none: "Nenhuma resposta ainda", copy: "Copiar para o Claude", copied: "Copiado, cole no Claude", r1: " recusado", rN: " recusados", c1: " comentado", cN: " comentados" },
  } : {
    lang: "en", dec: ".", s0: "Breaks use", s0d: "Fix before you ship.", s1: "Hurts reading", s1d: "Gets in the way of reading the page.", s2: "Cosmetic", s2d: "Details that give away a first generation.", s9: "AI signature", s9d: "What gives the page away at first sight. Each pattern appears once, with every place it occurs.", note: "Notice",
    lp: "priority", lc: "confirm with the designer", ld: "present but decided",
    bd: "Present but decided", bc: "Confirm with the designer", bp: "Priority", rd: "score below 0.3", rc: "score 0.3 to 0.5", rp: "score 0.5 to 1",
    score: "Score", scoreOf: (v, b) => `Score ${v} of 1: ${b}`, missing: "The element was not found on the rendered page.", occs: "Occurrences", occ: (i) => `Occurrence ${i}`, open: "Open full size ↗",
    measured: "Measured", fn: "Function", why: "Why it looks AI-made", sol: "Solution", human: "Needs human direction", humanP: "This one is a design decision: the solution above is a starting point, not the answer.",
    cmLabel: "Comment for whoever applies it", cmPh: "Optional. If you refuse it, say why.", refuse: "Refuse", refusedHint: "Refused: the Polish step skips this problem. Click to undo.",
    comment: "Comment", editComment: "Edit comment", save: "Save", cancel: "Cancel",
    review: "AI slop review", reviewCap: "AI slop review", problems: "Problems", version: "Report version", vHuman: "Human", vAgent: "Agent", theme: "Switch theme", bySev: "Problems by severity",
    desc: (n) => `${n} problems found, from what breaks use to cosmetic. Each one has a marked screenshot, the measurement and a design solution.`, count: (n) => `${n} problems`,
    end: "Removing these makes the page cleaner, not better. Each problem says what the element was trying to do: replace that job with a design decision instead of only deleting it.",
    yours: "Your answers", yoursP: "Comment on or refuse the problems above, then copy and paste into the Claude terminal. Anything you did not answer is applied as the report says.",
    fallback: "The browser did not allow copying. Select the text below, copy it with Cmd+C and paste it into the terminal.", ansText: "Answers text", pos: "Reading position",
    js: { saved: "Comment saved", deleted: "Comment deleted", undo: "Undo", comment: "Comment", editComment: "Edit comment", refuse: "Refuse", refused: "Refused: the Polish step skips this problem. Click to undo.", none: "No answers yet", copy: "Copy for Claude", copied: "Copied, paste in Claude", r1: " refused", rN: " refused", c1: " commented", cN: " commented" },
  };
  const num = (v) => String(v).replace(".", T.dec);
  const SEV = [
    { k: "breaks use", name: T.s0, desc: T.s0d },
    { k: "hurts reading", name: T.s1, desc: T.s1d },
    { k: "cosmetic", name: T.s2, desc: T.s2d },
  ];
  const sevOf = (c) => { const s = String(c.severity || "").toLowerCase(); return SEV.findIndex((x) => x.k === s) === -1 ? 2 : SEV.findIndex((x) => x.k === s); };
  const THEMES = ["structure", "image", "type", "tag", "border", "palette", "motion", "reading", "other"];
  const themeKey = (q) => { const t = String(q || "").toLowerCase();
    return /estrutura|structure/.test(t) ? "structure" : /fundo|imagem|background|image/.test(t) ? "image" : /tipo|type/.test(t) ? "type"
      : /selo|textos pequenos|badge|small text/.test(t) ? "tag" : /borda|sombra|stroke|shadow/.test(t) ? "border" : /paleta|palette|cor/.test(t) ? "palette"
      : /intera|movimento|motion|respond/.test(t) ? "motion" : /leitura|read/.test(t) ? "reading" : "other"; };
  const LIST = { priority: T.lp, "needs confirmation": T.lc, "present but decided": T.ld };
  cards = cards
    .map((c) => ({ ...c, title0: c.label, label: cap(c.label), where: cap(c.where), evidence: cap(c.evidence), fn: cap(c.fn), why: cap(c.why), wcag: cap(c.wcag), solution: cap(c.solution), sev: sevOf(c) }))
    .sort((a, b) => (b.signature ? 1 : 0) - (a.signature ? 1 : 0) || a.sev - b.sev || THEMES.indexOf(themeKey(a.q)) - THEMES.indexOf(themeKey(b.q)) || (b.score ?? 0) - (a.score ?? 0));
  cards.forEach((c, i) => (c.n = i + 1));
  // the AI signature opens the report: its position changes, its severity does not
  const sig = cards.filter((c) => c.signature);
  const groups = [...(sig.length ? [{ k: "ai signature", name: T.s9, desc: T.s9d, items: sig }] : []), ...SEV.map((s, i) => ({ ...s, items: cards.filter((c) => !c.signature && c.sev === i) }))].filter((g) => g.items.length);
  const first = cards.slice(0, 3);
  const when = date.toLocaleDateString(PT ? "pt-BR" : "en-US", { day: "numeric", month: "long", year: "numeric" });

  const ICON = {
    structure: '<rect x="2.5" y="2.5" width="11" height="11" rx="2"/><path d="M6.5 2.5v11M6.5 7h7"/>',
    image: '<rect x="2.5" y="3" width="11" height="10" rx="2"/><circle cx="6" cy="6.5" r="1.2"/><path d="M3 12l3.5-3.5 2.5 2.5 2-2 2.5 2.5"/>',
    type: '<path d="M3.5 4.5v-1.5h9v1.5M8 3v10M6 13h4"/>',
    tag: '<path d="M2.5 3.5v4l6 6 5-5-6-6h-4a1 1 0 00-1 1z"/><circle cx="5.5" cy="5.5" r=".9"/>',
    border: '<rect x="2.5" y="2.5" width="8.5" height="8.5" rx="1.5"/><path d="M13.5 5.5v6.5a1.5 1.5 0 01-1.5 1.5H5.5"/>',
    palette: '<path d="M8 2.5c2.4 3 4 5 4 7a4 4 0 01-8 0c0-2 1.6-4 4-7z"/>',
    motion: '<path d="M4 2.5l8.5 5-3.8 1 2.3 4-1.6.9-2.3-4L4.5 12z"/>',
    reading: '<path d="M1.8 8S4.2 3.5 8 3.5 14.2 8 14.2 8 11.8 12.5 8 12.5 1.8 8 1.8 8z"/><circle cx="8" cy="8" r="2"/>',
    other: '<path d="M8 2.5l5.5 5.5L8 13.5 2.5 8z"/>',
  };
  const icon = (c) => `<svg class="ic" aria-hidden="true" viewBox="0 0 16 16">${ICON[themeKey(c.q)]}</svg>`;
  const SEVICON = {
    "breaks use": '<path d="M7.2 2.5h5.6l4.7 4.7v5.6l-4.7 4.7H7.2l-4.7-4.7V7.2z"/><path d="M10 6.5v4M10 13.5v.01"/>',
    "hurts reading": '<path d="M2.5 10S5.2 5 10 5s7.5 5 7.5 5-2.7 5-7.5 5-7.5-5-7.5-5z"/><path d="M3.5 3.5l13 13"/>',
    cosmetic: '<path d="M12.5 3.5l4 4-7.5 7.5H5v-4z"/><path d="M10.5 5.5l4 4"/>',
    "ai signature": '<path d="M2.5 14.5c2-1 3.2-4.5 4.2-8.2.6-2.2 2.4-2 2 .4-.5 3.2-2 6.4-.6 6.8 1.2.3 2-2.6 3.1-2.4 1 .2.3 2.6 1.4 2.6.8 0 1.6-.8 2.9-1.2"/><path d="M2.5 17.5h15"/>',
  };
  const ruler = (c) => {
    if (c.score === undefined || c.score === null) return "";
    const v = Math.max(0, Math.min(1, +c.score));
    const band = v < 0.3 ? "d" : v < 0.5 ? "c" : "p";
    const names = { d: T.bd, c: T.bc, p: T.bp };
    const ranges = { d: T.rd, c: T.rc, p: T.rp };
    return `<div class="score" role="img" aria-label="${T.scoreOf(num(v), names[band])}">
      <p class="shead"><span>${T.score}</span><b>${num(v)}</b></p>
      <div class="track on-${band}">${["d", "c", "p"].map((k) => `<span class="b ${k}" data-tip="${names[k]} · ${ranges[k]}"></span>`).join("")}<i style="left:clamp(2px, ${(v * 100).toFixed(1)}%, calc(100% - 2px))"></i></div></div>`;
  };
  const shots = (c) => {
    if (!c.imgs.length) return `<p class="missing">${T.missing}</p>`;
    const tabs = c.imgs.length > 1
      ? `<div class="tabs" role="tablist" aria-label="${T.occs}">${c.imgs.map((_, i) => `<button role="tab" type="button" aria-selected="${i === 0}" aria-controls="p${c.n}-${i}" id="t${c.n}-${i}">${T.occ(i + 1)}</button>`).join("")}<span class="ind" aria-hidden="true"></span></div>`
      : "";
    return `<div class="shots${c.imgs.length > 1 ? " multi" : ""}">${tabs}<div class="panels">${c.imgs.map((src, i) => `<a class="shot${i ? " off r" : ""}" id="p${c.n}-${i}" role="tabpanel" aria-labelledby="t${c.n}-${i}" ${i ? 'inert aria-hidden="true"' : ""} href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="${esc(c.label)}, ${T.occ(i + 1)}" loading="lazy"><span class="open">${T.open}</span></a>`).join("")}</div></div>`;
  };
  // answer actions: icon-only outline buttons beside the headline; the comment lives in a hidden field, edited in a dialog
  const acts = (c) => c.ref == null || c.ref === "" ? "" : `<div class="ans" data-ref="${esc(c.ref)}" data-title="${esc(c.title0)}" data-short="${esc(c.short || c.label)}" data-n="${c.n}">
    <button class="act cmt" type="button" aria-haspopup="dialog" aria-label="${T.comment}" title="${T.comment}"><svg aria-hidden="true" viewBox="0 0 20 20"><path class="bub" d="M4.5 4.5h11v8h-6l-3.5 3v-3h-1.5z"/><path class="chk" pathLength="1" d="M5.2 10.6l3.1 3.1 6.6-7.2"/></svg></button>
    <button class="act refuse" type="button" aria-pressed="false" aria-label="${T.refuse}" title="${T.refuse}"><svg aria-hidden="true" viewBox="0 0 20 20"><g class="lid"><path class="xa" d="M4 10h12"/><path class="xb" d="M4 10h12"/><path class="hdl" d="M8 5.5V4h4v1.5"/></g><path class="can" pathLength="1" d="M5.5 7.5l.8 8.2a1 1 0 001 .9h5.4a1 1 0 001-.9l.8-8.2"/></svg></button>
    <textarea hidden aria-hidden="true"></textarea>
  </div>`;
  // code chips, like inline code on GitHub: quoted page text, [placeholders] and technical design values (px, em, ms, ratios, hex)
  const UNIT = String.raw`-?\d+(?:[.,]\d+)?(?:px|rem|em|ms|s|%|deg|pt|vh|vw|fr)(?![\w])|\d+(?:[.,]\d+)?:\d+(?:[.,]\d+)?(?![\w:])|#[0-9a-fA-F]{3,8}(?![\w])`;
  const CHIP = new RegExp(String.raw`&quot;(.{1,90}?)&quot;|“(.{1,90}?)”|(\[[^\]]{1,60}\])|(?<![\w.#-])(` + UNIT + ")", "g");
  const chips = (t) => esc(t).replace(CHIP, (m, a, b, c, d) => `<code class="chip">${a ?? b ?? c ?? d}</code>`);
  const card = (c) => `
<article class="finding sev${c.sev}" id="f${c.n}">
  <header>
    <div class="hrow"><h2>${esc(c.label)}</h2>${acts(c)}</div>
    ${c.where ? `<p class="where">${chips(c.where)}</p>` : ""}
    ${ruler(c)}
  </header>
  ${shots(c)}
  <dl class="facts">
    ${c.evidence ? `<div><dt>${T.measured}</dt><dd class="num">${chips(c.evidence)}</dd></div>` : ""}
    ${c.fn ? `<div><dt>${T.fn}</dt><dd>${chips(c.fn)}</dd></div>` : ""}
    ${c.wcag ? `<div><dt>WCAG</dt><dd>${chips(c.wcag)}</dd></div>` : c.why ? `<div><dt>${T.why}</dt><dd>${chips(c.why)}</dd></div>` : ""}
  </dl>
  ${c.solution ? `<div class="callout sol"><span class="badge"><svg aria-hidden="true" viewBox="0 0 20 20"><path d="M5 10.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>${T.sol}</span><p>${chips(c.solution)}</p></div>` : ""}
  ${c.human ? `<div class="callout human"><span class="badge"><svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 6.5v4.5M10 13.5v.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>${T.human}</span><p>${T.humanP}</p></div>` : ""}
</article>`;
  // the answers bar: copies every comment and refusal as one block for the Claude terminal (keyed by the text report's numbers)
  const copyBar = (cls) => `<div class="abar ${cls}"><p class="acount" aria-live="polite">${T.js.none}</p><button class="copy" type="button" disabled><span class="cst"><span class="cidle">${T.js.copy}</span><span class="cdone" aria-hidden="true"><svg class="cic" viewBox="0 0 20 20" aria-hidden="true"><circle class="spin" cx="10" cy="10" r="7.5" pathLength="1"/><path class="tick" pathLength="1" d="M5.2 10.6l3.1 3.1 6.6-7.2"/></svg><span class="ctx">${T.js.copied}</span></span></span><span class="sr" aria-live="polite"></span></button></div>`;
  const stamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  const safeJson = (v) => JSON.stringify(v).replace(/</g, "\\u003c");

  const nav = groups.map((g) => `
  <div class="ngroup">
    <button class="ghead" type="button" aria-expanded="true"><span>${g.name}</span><span class="count">${g.items.length}</span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <div class="gbody"><ul>${g.items.map((c) => `<li><a href="#f${c.n}" data-n="${c.n}" title="${esc(c.label)}">${icon(c)}<span class="t">${esc(c.short || c.label)}</span></a></li>`).join("")}</ul></div>
  </div>`).join("");

  return `<!doctype html><html lang="${T.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(pageName)} · ${T.review}</title>${idFonts}
<script>document.documentElement.dataset.theme=localStorage.getItem("slop-theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")</script>
<style>
:root{--r-xl:28px;--r-l:24px;--r-m:12px;--r-s:8px;--bg:#fff;--bg-2:#f6f6f4;--ink:#18181a;--ink-2:#4f4f55;--ink-3:#6b6b72;--line:#e8e8e6;--accent:#2f5bd8;
  --sol-bg:#f0fdf4;--sol:#166534;--sol-line:#bbf7d0;--warn-bg:#fff7ed;--warn:#9a3412;--warn-line:#fed7aa;--crit:#b42318;
  --band-d:#cfe6d6;--band-c:#f3dfae;--band-p:#f4c3bd;--shadow:0 1px 2px rgb(0 0 0 / .06),0 8px 24px -12px rgb(0 0 0 / .18);--tip-bg:#18181a;--tip-ink:#fff;color-scheme:light}
[data-theme=dark]{--bg:#111113;--bg-2:#19191c;--ink:#f1f1f2;--ink-2:#b9b9c0;--ink-3:#9a9aa3;--line:#2a2a2e;--accent:#7aa2ff;
  --sol-bg:#0c2b19;--sol:#86efac;--sol-line:#14532d;--warn-bg:#2b1406;--warn:#fdba74;--warn-line:#7c2d12;--crit:#ff8a7e;
  --band-d:#2e5a3e;--band-c:#6b5418;--band-p:#7a2d27;--shadow:0 1px 2px rgb(0 0 0 / .4),0 8px 24px -12px rgb(0 0 0 / .6);--tip-bg:#2e2e33;--tip-ink:#f1f1f2;color-scheme:dark}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-padding-top:24px}
@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 ui-sans-serif,-apple-system,"SF Pro Text","Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit}
button{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}

.top{display:none;position:sticky;top:0;z-index:10;align-items:center;gap:16px;height:64px;padding:0 32px;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:saturate(1.4) blur(12px);box-shadow:0 1px 0 var(--line)}
.top .name{font-weight:500}
.top .sp{flex:1}
.theme{display:inline-grid;place-items:center;flex:none;width:36px;height:36px;padding:0;border-radius:var(--r-m);border:0;background:transparent;color:var(--ink-2);cursor:pointer;font-size:15px;transition:background-color .15s ease-out}
.theme:hover{background:var(--line);color:var(--ink)}
.stop{display:flex;align-items:center;gap:8px;padding:14px 12px 14px 24px;border-bottom:1px solid var(--line)}
.modes{display:inline-flex;gap:2px;padding:3px;border-radius:var(--r-m);background:var(--bg-2)}
.modes a{display:inline-flex;align-items:center;height:34px;padding:0 14px;border-radius:9px;font-size:15px;color:var(--ink-2);text-decoration:none;transition:background-color .15s ease-out,color .15s ease-out}
.modes a:hover{color:var(--ink)}
.modes a[aria-current=page]{background:var(--bg);color:var(--ink);font-weight:500}
.corner-r{position:fixed;top:16px;right:16px;z-index:6}
.sname{flex:1;min-width:0;font-size:17px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.docmeta{display:flex;align-items:center;justify-content:flex-start;gap:8px;margin:8px 0 32px;color:var(--ink-2);font-size:15px}
.docmeta svg{width:16px;height:16px;flex:none}
.theme svg{width:16px;height:16px}
.menu{display:none}

.layout{padding:0 120px 0 360px}
main{max-width:760px;margin:0 auto}
.side{position:fixed;top:16px;bottom:16px;display:flex;flex-direction:column;overflow:hidden;padding:0;border-radius:var(--r-xl);background:var(--bg-2)}
.sscroll{flex:1;min-height:0;overflow:auto;padding:16px 16px 40px;scrollbar-width:none;-webkit-mask-image:linear-gradient(#000 calc(100% - 40px),transparent);mask-image:linear-gradient(#000 calc(100% - 40px),transparent)}
.sscroll::-webkit-scrollbar{display:none}
.side{left:16px;width:296px}
[data-theme=dark] .side{background:#1a1a1d}
.ngroup + .ngroup{margin:16px -16px 0;padding:16px 16px 0;border-top:1px solid var(--line)}
.ghead{display:flex;align-items:center;gap:8px;width:100%;padding:8px;margin:0;border:0;border-radius:var(--r-m);background:none;cursor:pointer;font-weight:500;font-size:15px;text-align:left;transition:background-color .15s ease-out}
.ghead:hover{background:color-mix(in srgb,var(--bg-2) 60%,var(--line))}
.ghead .count{color:var(--ink-3);font-weight:500;font-variant-numeric:tabular-nums}
.ghead svg{width:16px;height:16px;margin-left:auto;color:var(--ink-3);transition:transform .2s ease-out}
.ngroup.closed .ghead svg{transform:rotate(-90deg)}
.gbody{display:grid;grid-template-rows:1fr;transition:grid-template-rows .2s ease-out}
.ngroup.closed .gbody{grid-template-rows:0fr}
.gbody ul{overflow:hidden;list-style:none;margin:4px 0 0;padding:0}
.side li a{display:flex;align-items:flex-start;gap:10px;padding:7px 10px 7px 12px;margin-left:8px;text-decoration:none;color:var(--ink-2);font-size:15px;line-height:1.4;box-shadow:inset 2px 0 0 var(--line);transition:color .15s ease-out,box-shadow .15s ease-out}
.side li a:hover{color:var(--ink);box-shadow:inset 2px 0 0 var(--ink-3)}
.side li a.on{color:var(--accent);box-shadow:inset 2px 0 0 var(--accent)}
.ic{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;color:var(--ink-3);transition:color .15s ease-out}
.side .ic{margin-top:1px}
li a:hover .ic,.side li a.on .ic{color:inherit}
.side li a .t{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

main{padding:24px 0 160px;min-width:0}
.head{margin-top:-8px;padding:16px;border-radius:var(--r-xl);background:var(--bg-2)}
.head .intro{padding:32px 24px 36px}
.head h1{font-size:40px;line-height:1.15;letter-spacing:-0.02em;margin:0}
.head .desc{color:var(--ink-2);margin:0;max-width:60ch;font-size:17px}
.sum{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.sum a{display:block;padding:18px 20px;border-radius:var(--r-m);background:var(--bg);text-decoration:none;transition:background-color .15s ease-out}
.sum a:hover{background:color-mix(in srgb,var(--bg) 70%,var(--line))}
.sum b{display:block;font-weight:600;font-size:32px;line-height:1.1;font-variant-numeric:tabular-nums}
.sum span{display:block;margin-top:6px;color:var(--ink-2);font-size:16px}
.sum a.s0 b{color:var(--crit)}

.gtitle{display:flex;align-items:flex-start;gap:20px;margin:128px 0 16px;}
main > h1.sr + section .gtitle{margin-top:0}
.gtitle{padding:16px;border:1px solid var(--line);border-radius:var(--r-xl);scroll-margin-top:24px}
.head + section .gtitle{margin-top:64px}
.gtitle .gic{flex:none;display:grid;place-items:center;width:64px;height:64px;border-radius:var(--r-m);background:var(--bg-2);color:var(--ink-2)}
.gtitle .gic svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.gtitle.g0 .gic{color:var(--crit)}
.gtitle h2{font-size:28px;letter-spacing:-0.015em;margin:0;line-height:36px;font-weight:600}
.gtitle .gcount{flex:none;margin-left:auto;display:grid;place-items:center;min-width:64px;height:64px;padding:0 16px;border-radius:var(--r-m);background:var(--bg-2);font-size:24px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--ink-2)}
.gtitle p{margin:2px 0 0;color:var(--ink-2);line-height:26px}

.finding{padding:72px 0 0;scroll-margin-top:0}
.gtitle + .finding{padding-top:32px}
.finding + .finding{margin-top:72px;border-top:1px dashed var(--line)}
.finding + .finding{position:relative}
.finding + .finding::before{content:"";position:absolute;z-index:1;top:-8px;left:0;width:16px;height:16px;background:var(--ink-3);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.3' stroke-linecap='round'%3E%3Ccircle cx='3.5' cy='4' r='2'/%3E%3Ccircle cx='3.5' cy='12' r='2'/%3E%3Cpath d='M5.2 5.1L14 12M5.2 10.9L14 4'/%3E%3C/svg%3E") left center/16px no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.3' stroke-linecap='round'%3E%3Ccircle cx='3.5' cy='4' r='2'/%3E%3Ccircle cx='3.5' cy='12' r='2'/%3E%3Cpath d='M5.2 5.1L14 12M5.2 10.9L14 4'/%3E%3C/svg%3E") left center/16px no-repeat}
.finding + .finding::after{content:"";position:absolute;top:-9px;left:-2px;width:30px;height:18px;background:var(--bg);z-index:0}
.finding h2{font-weight:500;display:flex;gap:12px;font-size:24px;line-height:1.25;letter-spacing:-0.01em;margin:0;text-wrap:pretty}
.where{margin:24px 0 0;padding:12px 20px;border-radius:999px;background:var(--bg-2);color:var(--ink-2);font:14px/24px "SF Mono",ui-monospace,"JetBrains Mono",Menlo,Consolas,monospace;font-variant-ligatures:none;text-wrap:pretty}
.where.multi{padding:19px 20px;border-radius:var(--r-l)}
/* chips: one shape everywhere, colored by the box they sit in (neutral, solution green, human-direction amber) */
.chip{--chip-bg:var(--bg-2);--chip-ink:var(--ink);--chip-line:var(--line);display:inline;margin:0 1px;padding:3px 7px 2px;border-radius:7px;box-shadow:inset 0 0 0 1px var(--chip-line);background:var(--chip-bg);color:var(--chip-ink);font:500 .86em/1 "SF Mono",ui-monospace,"JetBrains Mono",Menlo,Consolas,monospace;font-variant-ligatures:none;white-space:nowrap;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.where .chip{--chip-bg:var(--bg);font-size:13px;padding:4px 8px 3px;white-space:normal}
/* inside the colored boxes the values carry no chip: just more weight (medium, the ceiling for text up to 24px) and the box's color at full strength */
.callout .chip{margin:0;padding:0;border-radius:0;box-shadow:none;background:none;color:color-mix(in srgb,currentColor 55%,var(--ink));font-family:inherit;font-size:1em;line-height:inherit;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap}
.callout p{font-weight:400}
.score{margin:32px 0 0}
.shead{display:flex;align-items:baseline;gap:8px;margin:0 0 12px;color:var(--ink-2);font-size:15px}
.shead b{color:var(--ink);font-weight:500;font-size:20px;line-height:1;font-variant-numeric:tabular-nums}
.track{position:relative;display:grid;grid-template-columns:30fr 20fr 50fr;gap:8px;height:20px}
.track .b{position:relative;border-radius:var(--r-s);opacity:.35;transition:opacity .15s ease-out}
.track .b::before{content:"";position:absolute;inset:-10px 0}
.track .b:hover{opacity:1}
.track .b::after{content:attr(data-tip);position:absolute;left:50%;bottom:calc(100% + 14px);transform:translate(-50%,4px);white-space:nowrap;padding:6px 10px;border-radius:var(--r-s);background:var(--tip-bg);color:var(--tip-ink);font-size:14px;line-height:1.3;opacity:0;pointer-events:none;transition:opacity .15s ease-out,transform .15s ease-out;z-index:2}
.track .b:hover::after{opacity:1;transform:translate(-50%,0)}
.track.on-d .b.d,.track.on-c .b.c,.track.on-p .b.p{opacity:1}
.b.d{background:var(--band-d)}.b.c{background:var(--band-c)}.b.p{background:var(--band-p)}
.track i{pointer-events:none;position:absolute;top:-5px;width:4px;height:30px;margin-left:-2px;border-radius:2px;background:var(--ink);box-shadow:0 0 0 2px var(--bg)}

.shots{margin:32px 0 0}
.tabs{display:flex;gap:4px;box-shadow:inset 0 -1px 0 var(--line);margin:0 0 16px}
.tabs button{border:0;background:none;padding:10px 12px;font-size:15px;color:var(--ink-3);cursor:pointer;box-shadow:inset 0 -2px 0 transparent;transition:color .15s ease-out,box-shadow .15s ease-out}
.tabs button:hover{color:var(--ink)}
.tabs button[aria-selected=true]{color:var(--ink);box-shadow:inset 0 -2px 0 var(--accent)}
.shots.multi{padding:0 4px 4px;border-radius:var(--r-xl);background:color-mix(in srgb,var(--accent) 8%,transparent)}
.shots.multi .tabs{display:flex;gap:24px;height:48px;margin:0;padding:0 20px;box-shadow:none}
.shots.multi .tabs button{height:48px;padding:0;font-size:15px;color:var(--id-text,var(--ink-2))}
.shots.multi .tabs button:hover{color:var(--id-ink,var(--ink))}
.shots.multi .tabs button[aria-selected=true]{color:var(--accent)}
.tabs{position:relative}
.tabs button{transition:color .2s ease-out}
.tabs .ind{position:absolute;left:0;bottom:0;height:2px;width:0;border-radius:1px;background:var(--accent);transition:transform .25s cubic-bezier(.2,.8,.2,1),width .25s cubic-bezier(.2,.8,.2,1)}
.tabs button[aria-selected=true]{box-shadow:none!important}
.panels{display:grid}
.shots.multi .panels{overflow:hidden;border-radius:var(--r-l)}
.panels > .shot{grid-area:1/1;align-self:start;transition:opacity .32s ease-out,filter .32s ease-out,transform .38s cubic-bezier(.2,.8,.2,1),box-shadow .2s ease-out}
.panels > .shot.off{opacity:0;filter:blur(10px);pointer-events:none}
.panels > .shot.off.l{transform:translateX(-40px)}
.panels > .shot.off.r{transform:translateX(40px)}
.shots.multi .shot{border-radius:var(--r-l);box-shadow:none}
.shots.multi .shot:hover{box-shadow:var(--shadow)}
.shot{position:relative;display:block;border-radius:var(--r-l);overflow:hidden;background:var(--bg-2);box-shadow:0 0 0 1px var(--line);cursor:zoom-in;transition:box-shadow .2s ease-out}
.shot:hover{box-shadow:0 0 0 1px var(--line),var(--shadow)}
.shot img{display:block;width:100%;height:auto}
.shot .open{position:absolute;right:12px;bottom:12px;padding:6px 10px;border-radius:var(--r-s);background:rgb(0 0 0 / .72);color:#fff;font-size:14px;opacity:0;transform:translateY(4px);transition:opacity .15s ease-out,transform .15s ease-out}
.shot:hover .open,.shot:focus-visible .open{opacity:1;transform:none}
@media (hover:none){.shot .open{opacity:1;transform:none}}
.missing{margin:32px 0 0;padding:17px 20px 15px;border-radius:var(--r-l);background:var(--bg-2);color:var(--ink-2)}

.facts{margin:32px 0 0;border-radius:var(--r-l);box-shadow:0 0 0 1px var(--line);overflow:hidden}
.facts div{display:grid;grid-template-columns:168px 1fr;gap:16px;padding:17px 20px 16px}
.facts div + div{box-shadow:0 -1px 0 var(--line)}
.facts dt{font-weight:500;color:var(--ink-2)}
.facts dd{margin:0;text-wrap:pretty}
.facts .num{font-variant-numeric:tabular-nums}

.callout{margin:32px 0 0;padding:20px;border-radius:var(--r-l)}
/* one rhythm inside a problem: 24px from the headline to where (16 read too tight under a 24px headline), 16px between two callouts, 32px between blocks; 20px inside every box */
.callout + .callout{margin-top:16px}
.callout .badge{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px 0 8px;border-radius:var(--r-s);font-size:14px;font-weight:500;background:color-mix(in srgb,currentColor 14%,transparent)}
.callout .badge svg{width:16px;height:16px;flex:none}
.callout p{margin:12px 0 0;text-wrap:pretty}
.callout.sol{background:var(--sol-bg);color:var(--sol);box-shadow:inset 0 0 0 1px var(--sol-line)}
.callout.human{background:var(--warn-bg);color:var(--warn);box-shadow:inset 0 0 0 1px var(--warn-line)}



.hrow{display:flex;align-items:flex-start;justify-content:space-between;gap:24px}
.hrow h2{flex:1;min-width:0}
/* the headline stops well short of the buttons: 64% of the row; when that makes 3+ lines, 78%; only if still 3+ lines, the full row unless that would push it to 3 lines */
.hrow h2.cap{max-width:64%}
.hrow h2.cap2{max-width:78%}
/* page entrance on load: everything already visible rises out of a blur, one layer after another (never waits for scroll).
   fill-mode backwards only, so nothing keeps a transform afterwards (a lingering one would trap the fixed toast and dialog) */
@media (prefers-reduced-motion:no-preference){
  .side{animation:inSide .9s cubic-bezier(.22,1,.36,1) backwards}
  .view[data-view=human] .docmeta{animation:inRise .9s cubic-bezier(.22,1,.36,1) .08s backwards}
  .view[data-view=human] main > section:not(.send):nth-of-type(1){animation:inRise 1s cubic-bezier(.22,1,.36,1) .16s backwards}
  .view[data-view=human] main > section:not(.send):nth-of-type(2){animation:inRise 1s cubic-bezier(.22,1,.36,1) .26s backwards}
  .view[data-view=human] main > section:not(.send):nth-of-type(n+3){animation:inRise 1s cubic-bezier(.22,1,.36,1) .34s backwards}
  .modes,.mini{animation:inFade .9s cubic-bezier(.22,1,.36,1) .3s backwards}
}
@keyframes inRise{from{opacity:0;filter:blur(10px);transform:translateY(18px)}}
@keyframes inSide{from{opacity:0;filter:blur(10px);transform:translateX(-14px)}}
@keyframes inFade{from{opacity:0;filter:blur(8px)}}
.ans{display:flex;flex:none;gap:8px;margin:-3px 0 0}
.act{display:grid;place-items:center;width:36px;height:36px;padding:0;border:1px solid var(--line);border-radius:var(--r-m);background:transparent;color:var(--ink-2);cursor:pointer;transition:border-color .16s ease-out,color .16s ease-out,background-color .16s ease-out}
.act:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.act svg{width:20px;height:20px;overflow:visible;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.act path{transform-box:view-box;transform-origin:10px 10px;transition:transform .26s cubic-bezier(.2,.8,.2,1),opacity .18s ease-out,stroke-dashoffset .26s cubic-bezier(.2,.8,.2,1)}
.cmt:hover{border-color:transparent;background:var(--bg-2);color:var(--ink)}
.cmt .chk{stroke-dasharray:1;stroke-dashoffset:1;opacity:0}
.cmt.saved{border-color:transparent;background:var(--sol-bg);color:var(--sol)}
.cmt.saved:hover{background:color-mix(in srgb,var(--sol-bg) 70%,var(--sol-line))}
.cmt.saved .bub{opacity:0;transform:scale(.6)}
.cmt.saved .chk{stroke-dashoffset:0;opacity:1;stroke-width:1.9;transition:stroke-dashoffset .5s cubic-bezier(.4,0,.2,1) .12s,opacity .2s ease-out .12s}
/* trash: X → trash on hover, lid opens and stays open while hovered. Staged so only one thing leads at a time:
   enter = arms fold into the lid (0–300ms), body draws (60–360ms), handle (160–380ms), lid lifts (260–600ms, soft overshoot);
   leave = lid shuts first (0–160ms), then the trash unfolds back into the X (80–360ms). */
.act{transition-property:border-color,color,background-color,transform}
.act:active{transform:scale(.94)}
.refuse{--e-out:cubic-bezier(.22,1,.36,1);--e-io:cubic-bezier(.65,0,.35,1);--e-morph:cubic-bezier(.45,.05,.2,1)}
.refuse .xa,.refuse .xb{transition:transform .28s var(--e-io) .08s,opacity .14s ease-out .12s}
.refuse .xa{transform:translateY(0) rotate(45deg)}
.refuse .xb{transform:translateY(0) rotate(-45deg)}
.refuse .hdl{opacity:0;transform:translateY(1.5px);transition:opacity .12s ease-out,transform .14s ease-out}
.refuse .can{stroke-dasharray:1;stroke-dashoffset:1;opacity:0;transform-origin:10px 16.6px;transition:stroke-dashoffset .24s var(--e-io) .06s,opacity .14s ease-out .14s}
.refuse .lid{transform-box:view-box;transform-origin:16px 5.5px;transition:transform .16s var(--e-io)}
.refuse:hover,.refuse[aria-pressed=true]{border-color:transparent;background:color-mix(in srgb,var(--crit) 10%,transparent);color:var(--crit)}
.refuse[aria-pressed=true]:hover{background:color-mix(in srgb,var(--crit) 16%,transparent)}
.refuse:hover .xa,.refuse:hover .xb,.refuse[aria-pressed=true] .xa,.refuse[aria-pressed=true] .xb{transform:translateY(-4.5px) rotate(0deg);transition:transform .3s var(--e-morph),opacity .14s ease-out .1s}
.refuse:hover .xb,.refuse[aria-pressed=true] .xb{opacity:0}
.refuse:hover .can,.refuse[aria-pressed=true] .can{stroke-dashoffset:0;opacity:1;transition:stroke-dashoffset .3s var(--e-morph) .06s,opacity .1s ease-out .06s}
.refuse:hover .hdl,.refuse[aria-pressed=true] .hdl{opacity:1;transform:none;transition:opacity .2s ease-out .16s,transform .22s var(--e-out) .16s}
.refuse:hover .lid{transform:translateY(-.6px) rotate(18deg);transition:transform .34s cubic-bezier(.34,1.32,.64,1) .26s}
/* click to refuse: the lid flips up higher and settles back (open while hovered, shut from the keyboard), and the body gives a small thud */
/* the variant is picked once, at click time: tying it to :hover restarted the animation when the pointer left mid-flip */
.refuse.pop.open .lid{animation:lidflip .42s both}
.refuse.pop .can{animation:canthud .42s}
.refuse.pop.shut .lid{animation:lidtap .46s both}
@keyframes lidflip{0%{transform:translateY(-.6px) rotate(18deg);animation-timing-function:cubic-bezier(.22,1,.36,1)}38%{transform:translateY(-2px) rotate(38deg);animation-timing-function:cubic-bezier(.34,1.3,.64,1)}100%{transform:translateY(-.6px) rotate(18deg)}}
@keyframes canthud{0%{transform:none;animation-timing-function:cubic-bezier(.22,1,.36,1)}30%{transform:scale(1.04,.95);animation-timing-function:cubic-bezier(.34,1.3,.64,1)}100%{transform:none}}
@keyframes lidtap{0%{transform:none;animation-timing-function:cubic-bezier(.22,1,.36,1)}40%{transform:translateY(-2px) rotate(34deg);animation-timing-function:cubic-bezier(.65,0,.35,1)}100%{transform:none}}
@media (prefers-reduced-motion:reduce){.refuse .lid,.refuse .can{animation:none!important}.refuse:hover .lid{transform:none}}
/* with no animation running, animationend never fires: the JS below still clears the classes on the next click */
.cdlg{width:min(560px,calc(100vw - 32px));padding:0;border:1px solid var(--line);border-radius:var(--r-xl);overflow:hidden;background:var(--bg);color:var(--ink);box-shadow:0 24px 64px -16px rgb(0 0 0 / .35)}
.cdlg::backdrop{background:rgb(0 0 0 / .4)}
.toast{position:fixed;left:50%;bottom:28px;z-index:60;display:flex;align-items:center;gap:10px;height:44px;padding:0 8px 0 14px;border-radius:999px;background:var(--ink);color:var(--bg);font-size:15px;font-weight:500;white-space:nowrap;box-shadow:0 12px 32px -12px rgb(0 0 0 / .4);opacity:0;filter:blur(4px);transform:translate(-50%,14px) scale(.96);pointer-events:none;transition:opacity .18s ease-in,filter .18s ease-in,transform .18s ease-in}
.toast.on{opacity:1;filter:none;transform:translate(-50%,0);pointer-events:auto;transition:opacity .28s ease-out,filter .28s ease-out,transform .32s cubic-bezier(.22,1,.36,1)}
.toast:not(:has(.tundo:not([hidden]))){padding-right:18px}
.tic{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.toast[data-kind=ok] .t-del,.toast[data-kind=del] .t-ok{display:none}
.toast[data-kind=ok] .tic{color:color-mix(in srgb,var(--sol-line) 60%,var(--bg))}
.tundo{height:30px;padding:0 12px;border:0;border-radius:999px;background:color-mix(in srgb,var(--bg) 16%,transparent);color:var(--bg);font:inherit;cursor:pointer;transition:background-color .15s ease-out}
.tundo:hover{background:color-mix(in srgb,var(--bg) 26%,transparent)}
/* enter: rises, scales up and comes into focus (300ms, quick start, soft landing); exit: shorter (180ms), sinks a little and blurs out */
.cdlg[open]{animation:dpop .3s cubic-bezier(.22,1,.36,1)}
.cdlg[open]::backdrop{animation:dfade .24s ease-out}
.cdlg.closing{animation:dout .18s cubic-bezier(.4,0,1,1) forwards}
.cdlg.closing::backdrop{animation:dfadeout .18s ease-in forwards}
@keyframes dpop{from{opacity:0;transform:translateY(14px) scale(.96);filter:blur(6px)}}
@keyframes dout{to{opacity:0;transform:translateY(8px) scale(.98);filter:blur(4px)}}
@keyframes dfade{from{opacity:0}}
@keyframes dfadeout{to{opacity:0}}
.cdlghead{display:flex;align-items:center;gap:14px;padding:24px 28px 22px}
.cdlghead div{min-width:0}
.cdlgic{display:grid;place-items:center;flex:none;width:40px;height:40px;border-radius:var(--r-m);background:var(--bg-2);color:var(--ink)}
.cdlgic svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.cdlg .cdlghead h2{margin:0;font-size:15px;line-height:20px;font-weight:500;letter-spacing:0}
.cdlgfor{margin:2px 0 0;color:var(--ink-3);font-size:14px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* the message field is a small code editor, full-bleed: a colored layer under a transparent textarea, same metrics */
.ed{position:relative;border-top:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--bg-2);
  --k1:#cf222e;--k2:#8250df;--k3:#0550ae;--k4:#116329;--k5:#953800;--k6:#0a3069}
[data-theme=dark] .ed{--k1:#ff7b72;--k2:#d2a8ff;--k3:#79c0ff;--k4:#7ee787;--k5:#ffa657;--k6:#a5d6ff}
.edhl,.ed textarea{margin:0;box-sizing:border-box;width:100%;height:188px;padding:20px 28px;border:0;font:14px/1.7 "SF Mono",ui-monospace,"JetBrains Mono",Menlo,Consolas,monospace;font-variant-ligatures:none;tab-size:2;white-space:pre-wrap;overflow-wrap:anywhere;letter-spacing:0}
.edhl{position:absolute;inset:0;overflow:hidden;pointer-events:none;color:var(--ink)}
.ed textarea{position:relative;display:block;resize:none;overflow:auto;background:transparent;color:transparent;caret-color:var(--ink);outline:none}
.ed textarea::placeholder{color:var(--ink-3)}
.ed textarea::selection{background:color-mix(in srgb,var(--accent) 28%,transparent);color:transparent}
.ed:focus-within{background:color-mix(in srgb,var(--bg-2) 70%,var(--bg))}
.edhl .p{color:var(--ink-3)}
.fallback textarea{display:block;width:100%;resize:vertical;min-height:96px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--r-m);background:var(--bg);color:var(--ink);font-size:16px;line-height:1.5;font-family:inherit}
.cdlgrow{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:20px 28px 28px}
.cdlgrow button{width:100%;white-space:nowrap}
.cdlgrow .ghost{background:var(--bg-2);color:var(--ink)}
.cdlgrow .ghost:hover{background:var(--line)}
.ghost{height:40px;padding:0 16px;border:0;border-radius:var(--r-m);background:transparent;color:var(--ink-2);font-size:15px;font-weight:500;cursor:pointer;transition:background-color .15s ease-out,color .15s ease-out}
.ghost:hover{background:var(--bg-2);color:var(--ink)}
.finding > .shots,.finding > .facts,.finding > .callout{transition:opacity .2s ease-out}
.finding.refused > .shots,.finding.refused > .facts,.finding.refused > .callout{opacity:.45}
.side li a .t{transition:color .15s ease-out}
.side li a.no .t{text-decoration:line-through;text-decoration-color:var(--ink-3);color:var(--ink-3)}
.side li a.cm::after{content:"";flex:none;width:14px;height:14px;margin:3px 0 0 auto;background:var(--accent);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.4' stroke-linejoin='round'%3E%3Cpath d='M2.5 3.5h11v7.5H7l-3 2.5V11H2.5z'/%3E%3C/svg%3E") center/14px no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.4' stroke-linejoin='round'%3E%3Cpath d='M2.5 3.5h11v7.5H7l-3 2.5V11H2.5z'/%3E%3C/svg%3E") center/14px no-repeat}
.abar{display:flex;flex-direction:column;gap:10px}
.sfoot{flex:none;padding:12px 16px 16px}
.acount{margin:0;color:var(--ink-2);font-size:15px}
.copy,.pbtn{height:40px;padding:0 16px;border:0;border-radius:var(--r-m);background:var(--ink);color:var(--bg);font-size:15px;font-weight:500;cursor:pointer;transition:background-color .15s ease-out,opacity .15s ease-out}
.copy:hover:not(:disabled),.pbtn:hover{background:color-mix(in srgb,var(--ink) 82%,var(--bg))}
.copy:disabled{opacity:.35;cursor:default}
.copy{white-space:nowrap}
.cst{display:grid;place-items:center}
.cidle,.cdone{grid-area:1/1;transition:opacity .35s ease-out,filter .35s ease-out,transform .35s ease-out}
.cdone{display:flex;align-items:center;gap:8px}
.cic{width:20px;height:20px;flex:none;overflow:visible;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;opacity:0;filter:blur(3px);transform:translateX(var(--dx,0px)) scale(.7);transition:opacity .3s ease-out,filter .3s ease-out,transform .6s cubic-bezier(.2,.8,.2,1)}
.cic .spin{stroke-dasharray:.28 1;transform-box:view-box;transform-origin:10px 10px;transition:opacity .3s ease-out,filter .3s ease-out}
.cic .tick{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .5s cubic-bezier(.4,0,.2,1) .12s}
.ctx{opacity:0;filter:blur(6px);transform:translateX(10px);transition:opacity .45s ease-out,filter .45s ease-out,transform .55s cubic-bezier(.2,.8,.2,1)}
.copy.busy .cidle{opacity:0;filter:blur(6px);transform:scale(.96)}
.copy.busy .cic{opacity:1;filter:none;transform:translateX(var(--dx,0px)) scale(1)}
.copy.busy .spin{animation:cspin .9s linear infinite}
.copy.ok .spin{opacity:0;filter:blur(2px)}
.copy.ok .tick{stroke-dashoffset:0}
.copy.shown .cic{transform:translateX(0) scale(1)}
.copy.shown .ctx{opacity:1;filter:none;transform:none;transition-delay:.15s}
@keyframes cspin{to{transform:rotate(1turn)}}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.send{margin:64px 0 0;padding:28px;border-radius:var(--r-xl);background:var(--bg-2)}
.send h2{margin:0;font-size:24px;font-weight:500;letter-spacing:-0.01em}
.send > p{margin:8px 0 20px;color:var(--ink-2);max-width:60ch}
.mfoot{flex-direction:row;align-items:center;justify-content:space-between}
.fallback{margin:20px 0 0}
.fallback p{margin:0 0 8px;color:var(--warn)}
.fallback textarea{font:14px/1.5 ui-monospace,"SF Mono",Menlo,monospace}
.notice{display:flex;flex-direction:column;gap:12px;padding:20px;margin:0 0 16px;border-radius:var(--r-l);background:var(--bg-2);color:var(--ink-2)}
.notice .badge{display:inline-flex;align-items:center;gap:8px;font-weight:500;color:var(--ink)}
.notice .badge svg{width:20px;height:20px}
.notice p{margin:0;max-width:68ch}
.notice + .notice{margin-top:0}
main > .notice:last-of-type{margin-bottom:64px}
main > .notice + section .gtitle{margin-top:0}
.end{margin:96px 0 0;padding:28px 0 0;box-shadow:0 -1px 0 var(--line);color:var(--ink-2);max-width:62ch}

.mini{position:fixed;right:36px;top:50%;transform:translateY(-50%);z-index:5;display:flex;flex-direction:column;align-items:flex-end}
.mini a{position:relative;display:flex;justify-content:flex-end;padding:3px 0;width:28px}
.mini a::before{content:"";display:block;width:10px;height:2px;border-radius:1px;background:var(--ink-3);opacity:.45;transition:width .2s ease-out,opacity .2s ease-out,background-color .2s ease-out}
.mini a:hover::before{opacity:.9}
.mini a.on::before{width:24px;opacity:1;background:var(--ink)}
.mini .tip{position:absolute;right:calc(100% + 12px);top:50%;transform:translate(4px,-50%);white-space:nowrap;max-width:320px;overflow:hidden;text-overflow:ellipsis;padding:6px 10px;border-radius:var(--r-s);background:var(--tip-bg);color:var(--tip-ink);font-size:14px;line-height:1.3;opacity:0;pointer-events:none;transition:opacity .15s ease-out,transform .15s ease-out}
.mini a:hover .tip,.mini a:focus-visible .tip{opacity:1;transform:translate(0,-50%)}
@media (max-width:1100px){.layout{padding-right:72px}.mini{right:20px}}
@media (max-width:860px){
  .top{display:flex;align-items:center;gap:12px;height:64px;padding:0 20px}
  .side .stop{display:none}
  .corner-r{display:none}
  html{scroll-padding-top:80px}
  .menu{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 14px;border:0;border-radius:var(--r-m);background:var(--bg-2);cursor:pointer;font-size:15px;transition:background-color .15s ease-out}
  .menu:hover{background:var(--line)}
  .layout{display:block;padding:0 20px}
  .mini{display:none}
  .side{position:fixed;inset:72px 8px 8px 8px;width:auto;z-index:9;opacity:0;transform:translateY(-8px);visibility:hidden;transition:opacity .2s ease-out,transform .2s ease-out,visibility 0s .2s}
  body.nav-open .side{opacity:1;transform:none;visibility:visible;transition:opacity .2s ease-out,transform .2s ease-out}
  .sum{grid-template-columns:1fr}
  .head h1{font-size:30px}
  .facts div{grid-template-columns:1fr;gap:2px}
}
.view main{transition:opacity .22s ease-out,filter .22s ease-out,transform .22s ease-out}
.view .side,.view .mini,.view .acorner{transition:opacity .22s ease-out}
.view.fade main{opacity:0;filter:blur(8px);transform:translateY(6px)}
.view.fade .side,.view.fade .mini,.view.fade .acorner{opacity:0}
.modes button{border:0;background:none;font:inherit;cursor:pointer;display:inline-flex;align-items:center;height:34px;padding:0 14px;border-radius:9px;font-size:15px;color:var(--ink-2);transition:background-color .15s ease-out,color .15s ease-out}
.modes button:hover{color:var(--ink)}
.modes button[aria-pressed=true]{background:var(--bg);color:var(--ink);font-weight:500}
.acorner{position:fixed;top:16px;left:16px;z-index:5;width:40px;height:40px;background:var(--bg-2)}
.amain{max-width:760px;margin:0 auto;padding:72px 24px 160px}
.amain h1{font-size:40px;line-height:1.15;letter-spacing:-0.02em;font-weight:600;margin:0 0 24px;text-wrap:balance}
.aintro ul{margin:0;padding:0 0 0 20px;color:var(--ink-2)}
.aintro li + li{margin-top:6px}
.aintro p{margin:16px 0 0;color:var(--ink-2)}
.amain h2{font-size:28px;line-height:1.2;letter-spacing:-0.015em;font-weight:600;margin:112px 0 0}
.amain section > p{margin:12px 0 0;color:var(--ink-2)}
.amain section > ul{margin:12px 0 0;padding-left:20px;color:var(--ink-2)}
.item{position:relative;padding:56px 0 0}
.amain h2 + .item{padding-top:32px}
.item + .item{margin-top:56px;border-top:1px dashed var(--line)}
.item + .item::before{content:"";position:absolute;z-index:1;top:-8px;left:0;width:16px;height:16px;background:var(--ink-3);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.3' stroke-linecap='round'%3E%3Ccircle cx='3.5' cy='4' r='2'/%3E%3Ccircle cx='3.5' cy='12' r='2'/%3E%3Cpath d='M5.2 5.1L14 12M5.2 10.9L14 4'/%3E%3C/svg%3E") left center/16px no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.3' stroke-linecap='round'%3E%3Ccircle cx='3.5' cy='4' r='2'/%3E%3Ccircle cx='3.5' cy='12' r='2'/%3E%3Cpath d='M5.2 5.1L14 12M5.2 10.9L14 4'/%3E%3C/svg%3E") left center/16px no-repeat}
.item + .item::after{content:"";position:absolute;top:-9px;left:-2px;width:30px;height:18px;background:var(--bg)}
.amain h3{font-size:22px;line-height:1.3;font-weight:500;margin:0;text-wrap:pretty}
.amain dl{margin:20px 0 0}
.amain dl div{display:grid;grid-template-columns:184px 1fr;gap:16px;padding:10px 0}
.amain dl div + div{border-top:1px solid var(--line)}
.amain dt{color:var(--ink-3);font-weight:500}
.amain dd{margin:0;text-wrap:pretty;font-variant-numeric:tabular-nums}
.amain .tags{margin:16px 0 0;color:var(--ink-3);font-size:15px}
.amain code{font:14px/1.4 ui-monospace,"SF Mono",Menlo,monospace;padding:1px 5px;border-radius:6px;background:var(--bg-2)}
@media (max-width:860px){.amain{padding:72px 20px 120px}.amain dl div{grid-template-columns:1fr;gap:2px}.amain h1{font-size:32px}.acorner{display:none}}
.defs{position:absolute}
.fade-edge{position:fixed;z-index:4;left:360px;right:120px;height:64px;pointer-events:none;transition:opacity .2s ease-out}
.fade-edge.above{top:0;background:linear-gradient(to bottom,var(--bg) 25%,transparent)}
.fade-edge.below{bottom:0;background:linear-gradient(to top,var(--bg) 25%,transparent)}
.fade-edge.done{opacity:0}
@media (max-width:1100px){.fade-edge{right:72px}}
@media (max-width:860px){.fade-edge{display:none}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition-duration:0s!important}}
${accCss}
${idCss}
</style></head>
<body>
<div class="top">
  <button class="menu" type="button" aria-expanded="false" aria-controls="side">${T.problems}</button>
  <span class="name">${esc(pageName)}</span>
  <span class="sp"></span>
  ${agent ? `<nav class="modes" aria-label="${T.version}"><button type="button" data-to="human" aria-pressed="true">${T.vHuman}</button><button type="button" data-to="agent" aria-pressed="false">${T.vAgent}</button></nav>` : ""}
  <button class="theme" type="button" aria-label="${T.theme}"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M13.5 9.6A5.5 5.5 0 016.4 2.5a5.5 5.5 0 107.1 7.1z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></button>
</div>
${agent ? `<nav class="modes corner-r" aria-label="${T.version}"><button type="button" data-to="human" aria-pressed="true">${T.vHuman}</button><button type="button" data-to="agent" aria-pressed="false">${T.vAgent}</button></nav>` : ""}
<div class="view" data-view="human">
<div class="fade-edge above" aria-hidden="true"></div><div class="fade-edge below" aria-hidden="true"></div>
<div class="layout">
  <nav class="side" id="side" aria-label="${T.bySev}"><div class="stop"><span class="sname">${esc(pageName)}</span><button class="theme" type="button" aria-label="${T.theme}"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M13.5 9.6A5.5 5.5 0 016.4 2.5a5.5 5.5 0 107.1 7.1z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></button></div><div class="sscroll">${nav}</div>${copyBar("sfoot")}</nav>
  <main>
    <p class="docmeta"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M4 1.75h5.25L12.5 5v8.25a1 1 0 01-1 1H4a1 1 0 01-1-1V2.75a1 1 0 011-1z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 1.75V5h3.5M5.5 8.5h5M5.5 11h3.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg><span>${T.reviewCap} · ${esc(when)}</span></p>
    <h1 class="sr">${esc(pageName)} · ${T.desc(cards.length)}</h1>
    ${notices.map((t) => `<aside class="notice" role="note"><span class="badge"><svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 9v4.5M10 6.5v.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>${T.note}</span><p>${chips(cap(t))}</p></aside>`).join("")}
    ${groups.map((g) => `<section aria-labelledby="h${g.k.replace(/\s/g, "-")}"><div class="gtitle g${SEV.findIndex((x) => x.k === g.k)}" id="g${g.k.replace(/\s/g, "-")}"><span class="gic"><svg aria-hidden="true" viewBox="0 0 20 20">${SEVICON[g.k]}</svg></span><div><h2 id="h${g.k.replace(/\s/g, "-")}">${g.name}</h2><p>${g.desc}</p></div><span class="gcount" aria-label="${T.count(g.items.length)}">${g.items.length}</span></div>${g.items.map(card).join("")}</section>`).join("\n")}
    <p class="end">${T.end}</p>
    <section class="send" aria-labelledby="hsend"><h2 id="hsend">${T.yours}</h2><p>${T.yoursP}</p>${copyBar("mfoot")}
      <div class="toast" role="status" aria-live="polite"><svg class="tic" viewBox="0 0 20 20" aria-hidden="true"><path class="t-ok" d="M5.2 10.6l3.1 3.1 6.6-7.2"/><path class="t-del" d="M4 6h12M8 6V4.5h4V6M5.8 8l.7 7.8a1 1 0 001 .9h5a1 1 0 001-.9l.7-7.8"/></svg><span class="tmsg"></span><button class="tundo" type="button" hidden></button></div>
      <dialog class="cdlg" aria-labelledby="cdlgh"><form method="dialog"><header class="cdlghead"><span class="cdlgic" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M4.5 4.5h11v8h-6l-3.5 3v-3h-1.5z"/></svg></span><div><h2 id="cdlgh">${T.cmLabel}</h2><p class="cdlgfor"></p></div></header>
        <div class="ed"><pre class="edhl" aria-hidden="true"></pre><textarea rows="6" spellcheck="false" placeholder="${T.cmPh}" aria-labelledby="cdlgh"></textarea></div>
        <div class="cdlgrow"><button class="ghost" value="cancel" type="submit">${T.cancel}</button><button class="pbtn csave" value="save" type="submit">${T.save}</button></div></form></dialog>
      <div class="fallback" hidden><p>${T.fallback}</p><textarea readonly rows="6" aria-label="${T.ansText}"></textarea></div></section>
  </main>
  <nav class="mini" aria-label="${T.pos}">${cards.map((c) => `<a href="#f${c.n}" data-n="${c.n}" aria-label="${esc(c.label)}"><span class="tip">${esc(c.label)}</span></a>`).join("")}</nav>
</div>
</div>
${agent ? `<div class="view" data-view="agent" hidden>
  <button class="theme acorner" type="button" aria-label="${T.theme}"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M13.5 9.6A5.5 5.5 0 016.4 2.5a5.5 5.5 0 107.1 7.1z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></button>
  <main class="amain"><h1>${agent.title}</h1><div class="aintro">${agent.intro}</div>${agent.body}</main>
  <nav class="mini amini" aria-label="${T.pos}">${agent.items.map((t, i) => `<a href="#a${i + 1}" data-n="${i + 1}" aria-label="${t}"><span class="tip">${t}</span></a>`).join("")}</nav>
</div>` : ""}
<script>
(() => {
  const root = document.documentElement;
  document.querySelectorAll(".theme").forEach((t) => t.addEventListener("click", () => { root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark"; localStorage.setItem("slop-theme", root.dataset.theme); }));
  document.querySelectorAll(".ghead").forEach((b) => b.addEventListener("click", () => { const g = b.parentElement; g.classList.toggle("closed"); b.setAttribute("aria-expanded", !g.classList.contains("closed")); }));
  const menu = document.querySelector(".menu");
  menu.addEventListener("click", () => { const o = document.body.classList.toggle("nav-open"); menu.setAttribute("aria-expanded", o); });
  document.querySelectorAll(".side a").forEach((a) => a.addEventListener("click", () => { document.body.classList.remove("nav-open"); menu.setAttribute("aria-expanded", false); }));
  document.querySelectorAll(".tabs").forEach((tl) => {
    const tabs = [...tl.querySelectorAll("[role=tab]")];
    const ind = tl.querySelector(".ind");
    const place = (t) => { ind.style.width = t.offsetWidth + "px"; ind.style.transform = "translateX(" + t.offsetLeft + "px)"; };
    const pick = (t) => { const at = tabs.indexOf(t); tabs.forEach((x, xi) => { const on = x === t; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; const p = document.getElementById(x.getAttribute("aria-controls")); p.classList.toggle("off", !on); p.classList.toggle("l", xi < at); p.classList.toggle("r", xi > at); p.inert = !on; on ? p.removeAttribute("aria-hidden") : p.setAttribute("aria-hidden", "true"); }); place(t); };
    requestAnimationFrame(() => { ind.style.transition = "none"; place(tabs[0]); requestAnimationFrame(() => (ind.style.transition = "")); });
    document.fonts && document.fonts.ready.then(() => place(tabs.find((x) => x.getAttribute("aria-selected") === "true")));
    tabs.forEach((t, i) => { t.tabIndex = i ? -1 : 0; t.addEventListener("click", () => pick(t)); t.addEventListener("keydown", (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; pick(n); n.focus(); } }); });
  });
  // the "Where" box is a pill on one line and takes the platform radius once its text wraps
  const wheres = [...document.querySelectorAll(".where")];
  const fitWhere = () => wheres.forEach((w) => { const cs = getComputedStyle(w), lh = parseFloat(cs.lineHeight) || 24; w.classList.toggle("multi", w.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) > lh * 1.5); });
  const heads = [...document.querySelectorAll(".hrow h2")];
  const lines = (h) => Math.round(h.getBoundingClientRect().height / (parseFloat(getComputedStyle(h).lineHeight) || 30));
  const fitHeads = () => heads.forEach((h) => { h.classList.remove("cap2"); h.classList.add("cap"); if (lines(h) < 3) return; h.classList.replace("cap", "cap2"); if (lines(h) >= 3) h.classList.remove("cap2"); });
  fitHeads(); addEventListener("resize", fitHeads); document.fonts && document.fonts.ready.then(fitHeads);
  fitWhere(); addEventListener("resize", fitWhere); document.fonts && document.fonts.ready.then(fitWhere);
  const links = new Map([...document.querySelectorAll(".side a[data-n]")].map((a) => [a.dataset.n, a]));
  const quick = [...document.querySelectorAll(".mini a[data-n]")];
  const side = document.querySelector(".sscroll");
  const follow = (a) => { if (!a || document.body.classList.contains("nav-open")) return; const top = a.offsetTop, h = a.offsetHeight; if (top < side.scrollTop + 48 || top + h > side.scrollTop + side.clientHeight - 48) side.scrollTo({ top: top - side.clientHeight / 2 + h / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { links.forEach((a) => a.classList.remove("on")); const a = links.get(e.target.id.slice(1)); if (a) { a.classList.add("on"); follow(a); } quick.forEach((q) => q.classList.toggle("on", q.dataset.n === e.target.id.slice(1))); } }), { rootMargin: "-30% 0px -60% 0px" });
  document.querySelectorAll(".finding").forEach((f) => io.observe(f));
  const amarks = [...document.querySelectorAll(".amini a")];
  const aio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) amarks.forEach((m) => m.classList.toggle("on", m.dataset.n === e.target.id.slice(1))); }), { rootMargin: "-30% 0px -60% 0px" });
  document.querySelectorAll(".item").forEach((b) => aio.observe(b));
  // answers: saved per report in this browser, copied as one block keyed by the text report's problem numbers
  const L = ${safeJson(T.js)};
  const PAGE = ${safeJson(pageName)}, STAMP = ${safeJson(stamp)}, KEY = "slop-answers:" + PAGE + ":" + STAMP;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
  const boxes = [...document.querySelectorAll(".ans")];
  const sideOf = (b) => document.querySelector('.side a[data-n="' + b.dataset.n + '"]');
  const one = (s) => s.replace(/\\s+/g, " ").trim().replace(/"/g, "'");
  const collect = () => boxes.map((b) => ({ ref: b.dataset.ref, title: b.dataset.title, no: b.querySelector(".refuse").getAttribute("aria-pressed") === "true", text: one(b.querySelector("textarea").value) })).filter((a) => a.no || a.text);
  const block = () => {
    const list = collect().sort((a, b) => (+a.ref || 0) - (+b.ref || 0));
    const head = ["senior-eye answers · " + PAGE + " · report " + STAMP, "Open the senior-eye skill to handle this block: it checks each title against slop-report.md before saving, counts the answers and asks which refusals become project decisions. refused: the Polish step skips it; the comment is the reason. comment: the Polish step applies it following the comment. Problems not listed are applied as reported."];
    return head.concat(list.map((a) => "#" + a.ref + " " + a.title + " · " + (a.no ? "refused" : "comment") + (a.text ? ' · "' + a.text + '"' : ""))).join("\\n");
  };
  const counts = document.querySelectorAll(".acount"), copies = document.querySelectorAll(".copy");
  const sync = () => {
    const all = collect(), no = all.filter((a) => a.no).length, cm = all.length - no;
    const parts = []; if (no) parts.push(no + (no > 1 ? L.rN : L.r1)); if (cm) parts.push(cm + (cm > 1 ? L.cN : L.c1));
    counts.forEach((p) => (p.textContent = parts.length ? parts.join(" · ") : L.none));
    copies.forEach((b) => (b.disabled = !all.length));
    const store = {}; boxes.forEach((b) => { const no = b.querySelector(".refuse").getAttribute("aria-pressed") === "true", t = b.querySelector("textarea").value; if (no || t.trim()) store[b.dataset.ref] = { no: no, t: t }; });
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
  };
  const paint = (b) => {
    const rf = b.querySelector(".refuse"), cb = b.querySelector(".cmt"), no = rf.getAttribute("aria-pressed") === "true", t = b.querySelector("textarea").value.trim();
    b.closest(".finding").classList.toggle("refused", no);
    rf.setAttribute("aria-label", no ? L.refused : L.refuse); rf.title = no ? L.refused : L.refuse;
    cb.classList.toggle("saved", !!t); cb.setAttribute("aria-label", t ? L.editComment + ": " + t : L.comment); cb.title = t ? t : L.comment;
    const a = sideOf(b); if (a) { a.classList.toggle("no", no); a.classList.toggle("cm", !no && !!t); }
  };
  const dlg = document.querySelector(".cdlg"), dta = dlg.querySelector("textarea"), dfor = dlg.querySelector(".cdlgfor");
  let editing = null;
  // editor coloring: a word takes a random IDE color when you start typing it and keeps it while it grows or shrinks; only a word deleted and started again gets a new one
  const dhl = dlg.querySelector(".edhl"), html = (t) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  const PAL = ["k1", "k2", "k3", "k4", "k5", "k6"];
  let words = [];
  const pick = (avoid) => { let c; do c = PAL[Math.floor(Math.random() * PAL.length)]; while (c === avoid); return c; };
  const recolor = (fresh) => {
    const W = dta.value.match(/[\\p{L}\\p{N}_]+/gu) || [], P = fresh ? [] : words;
    let a = 0; while (a < W.length && a < P.length && W[a] === P[a].w) a++;
    let z = 0; while (z < W.length - a && z < P.length - a && W[W.length - 1 - z] === P[P.length - 1 - z].w) z++;
    const mid = W.slice(a, W.length - z).map((w, j) => { const o = a + j < P.length - z ? P[a + j] : null; return { w, c: o && (w.startsWith(o.w) || o.w.startsWith(w)) ? o.c : null }; });
    words = P.slice(0, a).concat(mid, P.slice(P.length - z));
    words.forEach((x, k) => { if (!x.c) x.c = pick(k ? words[k - 1].c : null); });
  };
  const paintEd = (fresh) => { recolor(fresh === true); let k = 0; dhl.innerHTML = dta.value.split(/([\\p{L}\\p{N}_]+)/u).map((t, i) => !t ? "" : i % 2 ? '<span style="color:var(--' + words[k++].c + ')">' + html(t) + "</span>" : /\\S/.test(t) ? '<span class="p">' + html(t) + "</span>" : html(t)).join("") + "\\n"; dhl.scrollTop = dta.scrollTop; };
  dta.addEventListener("input", () => paintEd()); dta.addEventListener("scroll", () => (dhl.scrollTop = dta.scrollTop));
  const openDlg = (b) => { editing = b; dta.value = b.querySelector("textarea").value; paintEd(true); dfor.textContent = b.dataset.short; dfor.title = b.dataset.title; dlg.returnValue = ""; dlg.showModal(); dta.focus(); };
  // toast after saving or deleting a comment; deleting offers Undo. One at a time, pauses while hovered
  const toast = document.querySelector(".toast"), tmsg = toast.querySelector(".tmsg"), tundo = toast.querySelector(".tundo");
  let tTimer = 0, undoFn = null;
  const hideToast = () => { clearTimeout(tTimer); toast.classList.remove("on"); undoFn = null; };
  const showToast = (kind, msg, undo) => { clearTimeout(tTimer); toast.dataset.kind = kind; tmsg.textContent = msg; undoFn = undo || null; tundo.hidden = !undo; tundo.textContent = L.undo; toast.classList.remove("on"); toast.getBoundingClientRect(); toast.classList.add("on"); tTimer = setTimeout(hideToast, undo ? 5000 : 2600); };
  toast.addEventListener("mouseenter", () => clearTimeout(tTimer)); toast.addEventListener("mouseleave", () => { if (toast.classList.contains("on")) tTimer = setTimeout(hideToast, 1600); });
  tundo.addEventListener("click", () => { if (undoFn) undoFn(); hideToast(); });
  dlg.addEventListener("close", () => { const b = editing; editing = null; if (!b) return;
    if (dlg.returnValue === "save") { const field = b.querySelector("textarea"), before = field.value, after = dta.value;
      field.value = after; paint(b); sync();
      if (after.trim() && after !== before) showToast("ok", L.saved);
      else if (!after.trim() && before.trim()) showToast("del", L.deleted, () => { field.value = before; paint(b); sync(); }); }
    b.querySelector(".cmt").focus(); });
  // every way out (Save, Cancel, Esc, a click outside, Cmd+Enter) plays the exit before the dialog really closes
  const shut = (v) => { if (!dlg.open || dlg.classList.contains("closing")) return; dlg.classList.add("closing"); setTimeout(() => { dlg.classList.remove("closing"); dlg.close(v); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 180); };
  dlg.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); shut(e.submitter && e.submitter.value === "save" ? "save" : "cancel"); });
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); shut("cancel"); });
  dta.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); shut("save"); } });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) shut("cancel"); });
  boxes.forEach((b) => {
    const s = saved[b.dataset.ref], btn = b.querySelector(".refuse"), ta = b.querySelector("textarea");
    if (s) { ta.value = s.t || ""; btn.setAttribute("aria-pressed", !!s.no); }
    paint(b);
    btn.addEventListener("click", () => { const on = btn.getAttribute("aria-pressed") !== "true"; btn.setAttribute("aria-pressed", on); paint(b); sync();
      btn.classList.remove("pop", "open", "shut"); if (on) { btn.getBoundingClientRect(); btn.classList.add("pop", btn.matches(":hover") ? "open" : "shut"); } });
    btn.addEventListener("animationend", (e) => { if (e.animationName !== "canthud") btn.classList.remove("pop", "open", "shut"); });
    b.querySelector(".cmt").addEventListener("click", () => openDlg(b));
  });
  sync();
  const fb = document.querySelector(".fallback");
  // copy feedback: label blurs out, a spinner turns into a check at the button's center, then the check slides left and the text blurs in
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const start = (btn) => {
    clearTimeout(btn._t); btn.classList.remove("ok", "shown");
    // the icon's resting slot is the left end of the centered icon+text row; measured from the row, never from the icon (it may still be moving)
    const row = btn.querySelector(".cdone").getBoundingClientRect(), b = btn.getBoundingClientRect();
    btn.style.setProperty("--dx", (b.left + b.width / 2 - (row.left + 10)).toFixed(1) + "px");
    btn._run = (btn._run || 0) + 1; btn.classList.add("busy"); btn._at = performance.now();
  };
  const stop = (btn) => { btn.classList.remove("busy", "ok", "shown"); };
  const done = async (btn) => {
    const run = btn._run;
    await wait(Math.max(0, 1000 - (performance.now() - (btn._at || 0)))); if (run !== btn._run) return;
    btn.classList.add("ok"); await wait(750); if (run !== btn._run) return;
    btn.classList.add("shown"); btn.querySelector(".sr").textContent = L.copied;
    btn._t = setTimeout(() => { stop(btn); btn.querySelector(".sr").textContent = ""; }, 3200);
  };
  const manual = (text, btn) => {
    fb.hidden = false; const ta = fb.querySelector("textarea"); ta.value = text; ta.focus(); ta.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
    if (ok) { fb.hidden = true; done(btn); } else { stop(btn); fb.scrollIntoView({ block: "center" }); }
  };
  copies.forEach((btn) => btn.addEventListener("click", () => {
    const text = block();
    start(btn);
    if (navigator.clipboard && window.isSecureContext !== false) navigator.clipboard.writeText(text).then(() => { fb.hidden = true; done(btn); }, () => manual(text, btn));
    else manual(text, btn);
  }));
  const views = Object.fromEntries([...document.querySelectorAll(".view")].map((v) => [v.dataset.view, v]));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let current = "human", busy = false;
  const mark = (to) => document.querySelectorAll(".modes button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.to === to));
  const show = (to, instant) => {
    if (to === current || busy || !views[to]) return;
    const from = views[current], next = views[to]; busy = true; mark(to);
    const swap = () => { from.hidden = true; from.classList.remove("fade"); next.classList.add("fade"); next.hidden = false; scrollTo(0, 0); next.getBoundingClientRect(); next.classList.remove("fade"); current = to; busy = false; history.replaceState(null, "", to === "agent" ? "#agente" : location.pathname); };
    if (instant || still) { swap(); return; }
    from.classList.add("fade"); setTimeout(swap, 220);
  };
  document.querySelectorAll(".modes button").forEach((b) => b.addEventListener("click", () => show(b.dataset.to)));
  if (location.hash === "#agente") show("agent", true);
  const above = document.querySelector(".fade-edge.above"), below = document.querySelector(".fade-edge.below");
  const markEnds = () => { above.classList.toggle("done", scrollY < 8); below.classList.toggle("done", scrollY + innerHeight > document.documentElement.scrollHeight - 8); };
  addEventListener("scroll", markEnds, { passive: true }); addEventListener("resize", markEnds); markEnds();
  // smooth wheel scroll: the page eases toward where the wheel points (off for reduced motion; panels with their own scroll keep it)
  if (!still) {
    let target = scrollY, raf = 0;
    const max = () => document.documentElement.scrollHeight - innerHeight;
    const step = () => { const y = scrollY + (target - scrollY) * 0.18; if (Math.abs(target - y) < 0.5) { scrollTo(0, target); raf = 0; return; } scrollTo(0, y); raf = requestAnimationFrame(step); };
    addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.target.closest(".sscroll, textarea, dialog") || document.querySelector(".cdlg[open]")) return;
      e.preventDefault();
      if (!raf) target = scrollY;
      target = Math.max(0, Math.min(max(), target + e.deltaY * (e.deltaMode === 1 ? 32 : 1)));
      if (!raf) { document.documentElement.style.scrollBehavior = "auto"; raf = requestAnimationFrame(step); }
    }, { passive: false });
    addEventListener("scroll", () => { if (!raf) target = scrollY; }, { passive: true });
    document.addEventListener("click", () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } document.documentElement.style.scrollBehavior = ""; }, true);
  }
})();
</script>
</body></html>`;
}
