// Semantic rules: the cross-field constraints JSON Schema cannot express.
// Each rule is tagged with its spec section(s), decisions, and a level:
// "fail" (a MUST), "warn" (a SHOULD, or a reading the spec leaves open),
// "info" (an observation the spec is silent on — a For-Fable item).
import { createHash } from "node:crypto";
import { parse, hasTkGrammar, codeRanges, inRanges } from "./grammar.mjs";

const sha = (s) => "sha256:" + createHash("sha256").update(s, "utf8").digest("hex");

const TAG_RE = /<[a-zA-Z](?:"[^"]*"|\'[^\']*\'|[^\'">])*>/g;
/** URL-bearing attributes in an HTML string. */
export function htmlUrls(html) {
  const out = [];
  const re = /\s(href|src|cite|poster|action|data|srcset)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  // Only real tags: escaped markup shown inside <code> (`&lt;a href=…`) is text, not an attribute.
  const tags = String(html).match(TAG_RE) || [];
  for (const tag of tags) {
  let m;
  re.lastIndex = 0;
  while ((m = re.exec(tag))) {
    const attr = m[1].toLowerCase();
    const v = m[3] ?? m[4] ?? m[5] ?? "";
    if (attr === "srcset") for (const part of v.split(",")) { const u = part.trim().split(/\s+/)[0]; if (u) out.push({ attr, url: u }); }
    else out.push({ attr, url: v });
  }
  }
  return out;
}
const isAbsolute = (u) => /^[a-z][a-z0-9+.-]*:/i.test(u);

/** Top-level (non-nested) baked transclusion wrappers, in order. */
export function bakedWrappers(html) {
  const out = [];
  const re = /<(\/?)blockquote\b([^>]*)>/gi;
  let depth = 0, m;
  const stack = [];
  while ((m = re.exec(html))) {
    if (m[1]) { const top = stack.pop(); if (top && top.depth === 0 && top.baked) { top.inner = html.slice(top.innerStart, m.index); out.push(top); } depth = Math.max(0, depth - 1); continue; }
    const attrs = m[2];
    const cls = (attrs.match(/class="([^"]*)"/) || [])[1] || "";
    const baked = /\bblyg-transclusion\b/.test(cls);
    const entry = {
      depth: stack.filter((s) => s.baked).length,
      baked,
      partial: /\bblyg-partial\b/.test(cls),
      id: (attrs.match(/data-blyg-id="([^"]*)"/) || [])[1],
      version: Number((attrs.match(/data-blyg-version="([^"]*)"/) || [])[1]),
      origin: (attrs.match(/data-blyg-origin="([^"]*)"/) || [])[1],
      innerStart: re.lastIndex,
    };
    stack.push(entry);
    depth++;
  }
  return out;
}

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

export const RULES = [];
const rule = (id, title, spec_refs, decisions, level, fn, scope = "item") => RULES.push({ id, title, spec_refs, decisions, level, fn, scope });

// ---------------- item-level rules ----------------
rule("hash.matches-content_md", "content_hash = sha256 of content_md", ["§5.1"], ["#2"], "fail", (d) =>
  d.content_hash && typeof d.content_md === "string" && sha(d.content_md) !== d.content_hash ? [`content_hash ${d.content_hash.slice(0, 18)}… ≠ sha256(content_md) ${sha(d.content_md).slice(0, 18)}…`] : []);

rule("updated.equals-last-changelog", "updated equals the latest changelog entry's at", ["§5.2"], [], "fail", (d) => {
  if (!Array.isArray(d.changelog) || !d.changelog.length) return [];
  const last = d.changelog.reduce((a, b) => (b.version > a.version ? b : a));
  return last.at !== d.updated ? [`updated ${d.updated} ≠ changelog v${last.version}.at ${last.at}`] : [];
});

rule("changelog.contiguous", "changelog covers versions 1..version, +1 each", ["§5.2"], ["#19"], "fail", (d) => {
  if (!Array.isArray(d.changelog)) return [];
  const vs = d.changelog.map((c) => c.version);
  const sorted = [...vs].sort((a, b) => a - b);
  const errs = [];
  if (sorted.some((v, i) => v !== i + 1)) errs.push(`changelog versions [${vs.join(",")}] are not 1..${vs.length} contiguous`);
  if (sorted.length && sorted[sorted.length - 1] !== d.version) errs.push(`last changelog version ${sorted[sorted.length - 1]} ≠ version ${d.version}`);
  return errs;
});

rule("changelog.at-monotonic", "changelog timestamps non-decreasing with version", ["§5.2", "§13.7"], [], "warn", (d) => {
  if (!Array.isArray(d.changelog)) return [];
  const s = [...d.changelog].sort((a, b) => a.version - b.version);
  return s.some((c, i) => i && c.at < s[i - 1].at) ? ["changelog `at` goes backwards"] : [];
});

rule("html.absolute-urls", "every URL in content_html is absolute", ["§5.2", "§7"], ["#53"], "fail", (d) =>
  htmlUrls(d.content_html || "").filter((u) => !isAbsolute(u.url) && !u.url.startsWith("#")).map((u) => `relative ${u.attr}="${u.url}"`));

rule("md.no-tk-grammar", "no TK authoring grammar reaches the wire", ["§5.7"], ["#20"], "fail", (d) =>
  d.content_md && hasTkGrammar(d.content_md) ? ["content_md contains [TK]/[/TK] outside code"] : []);

rule("md.no-reserved-directive", "no reserved ![[id@vN]] in published content_md", ["§10.1"], ["#9"], "fail", (d) => {
  const p = parse(d.content_md || "");
  return p.reserved.length ? [`reserved directive on line(s) ${p.reserved.map((x) => x + 1).join(",")}`] : [];
});

rule("fragment.no-directive", "a fragment's content_md has no directive line outside code", ["§10.1", "§10.3"], ["#60", "#100", "#102"], "fail", (d) => {
  if (d.kind !== "fragment") return [];
  const p = parse(d.content_md || "");
  return p.transclusions.length ? [`directive line(s) ${p.transclusions.map((t) => t.line + 1).join(",")} in a fragment: a publish error since #102`] : [];
});

// ---------------- Unicode (#103, fifteenth revision) ----------------
/** Code points that make content_md not text (§5.1): C0 but tab/LF/CR, and unpaired surrogates. */
export function badTextChars(s) {
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x20 && c !== 0x09 && c !== 0x0a && c !== 0x0d) out.push(`U+${c.toString(16).toUpperCase().padStart(4, "0")} at ${i}`);
    else if (c >= 0xd800 && c <= 0xdbff) { const n = s.charCodeAt(i + 1); if (n >= 0xdc00 && n <= 0xdfff) i++; else out.push(`unpaired surrogate U+${c.toString(16).toUpperCase()} at ${i}`); }
    else if (c >= 0xdc00 && c <= 0xdfff) out.push(`unpaired surrogate U+${c.toString(16).toUpperCase()} at ${i}`);
  }
  return out;
}
rule("md.is-text", "content_md has no C0 control but tab, LF and CR, and no unpaired surrogate", ["§5.1"], ["#103"], "fail", (d) =>
  typeof d.content_md === "string" ? badTextChars(d.content_md).slice(0, 5) : []);
rule("md.no-noncharacters", "content_md has no U+FFFE or U+FFFF", ["§5.1"], ["#103"], "warn", (d) =>
  typeof d.content_md === "string" && /[\uFFFE\uFFFF]/.test(d.content_md) ? ["content_md contains U+FFFE or U+FFFF"] : []);
rule("md.nfc", "content_md is in Unicode Normalization Form C", ["§5.1"], ["#103"], "warn", (d) => {
  if (typeof d.content_md !== "string" || badTextChars(d.content_md).length) return [];
  return d.content_md.normalize("NFC") !== d.content_md ? ["content_md is not NFC (NFC-ness is relative to this checker's Unicode version)"] : [];
});

/** Problems with an origin string's one spelling (§12.2): ASCII, lowercase scheme and host, no default port, uppercase percent hex, final /, no query or fragment. */
export function originSpelling(o) {
  if (typeof o !== "string") return [];
  const errs = [];
  if (/[^\x21-\x7e]/.test(o)) errs.push("non-ASCII or whitespace");
  const m = /^([^:/?#]+):\/\/([^/?#]*)([^?#]*)(.*)$/.exec(o);
  if (!m) return [...errs, "not an absolute URL"];
  const [, scheme, authority, path, rest] = m;
  if (scheme !== scheme.toLowerCase()) errs.push("scheme not lowercase");
  const host = authority.replace(/^.*@/, "");
  const hp = /^(\[[^\]]*\]|[^:]*)(?::(\d*))?$/.exec(host) || [];
  if (hp[1] && hp[1] !== hp[1].toLowerCase()) errs.push("host not lowercase");
  if (hp[2] !== undefined && ((scheme.toLowerCase() === "https" && hp[2] === "443") || (scheme.toLowerCase() === "http" && hp[2] === "80") || hp[2] === "")) errs.push("default or empty port");
  if (/%[0-9a-f]?[a-f]|%[a-f][0-9a-f]/.test(path)) errs.push("lowercase percent-escape hex");
  if (!path.endsWith("/")) errs.push("no final /");
  if (rest) errs.push("query or fragment");
  return errs;
}
/** Every origin string written into a document: any `origin` or `moved_from` member, at any depth, and each baked data-blyg-origin. */
export function writtenOrigins(d) {
  const out = [];
  const walk = (v, path) => {
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) {
      if ((k === "origin" || k === "moved_from") && typeof x === "string") out.push({ at: `${path}${path ? "." : ""}${k}`, value: x });
      else if (k !== "content_html" && k !== "content_md") walk(x, `${path}${path ? "." : ""}${k}`);
    }
  };
  walk(d, "");
  for (const m of String(d.content_html || "").matchAll(/data-blyg-origin="([^"]*)"/g)) out.push({ at: "content_html data-blyg-origin", value: decode(m[1]) });
  return out;
}
const originRule = (d) => writtenOrigins(d).flatMap((o) => { const e = originSpelling(o.value); return e.length ? [`${o.at} "${o.value}": ${e.join(", ")}`] : []; });
rule("origin.one-spelling", "every origin string written has the §12.2 spelling", ["§12.2", "§5.9"], ["#103"], "fail", originRule);
rule("manifest.origin.one-spelling", "every origin string written has the §12.2 spelling", ["§12.2", "§6.1"], ["#103", "#88"], "fail", originRule, "manifest");

rule("transclusions.match-directives", "transclusions[] matches the directives in content_md, in order", ["§10.3", "§10.1"], ["#26", "#49"], "fail", (d) => {
  if (d.kind !== "thread") return [];
  const p = parse(d.content_md || "");
  const t = d.transclusions || [];
  const errs = [];
  if (p.transclusions.length !== t.length) errs.push(`content_md has ${p.transclusions.length} directive(s), transclusions[] has ${t.length}`);
  p.transclusions.forEach((x, i) => {
    const e = t[i];
    if (!e) return;
    if (e.id !== x.id) errs.push(`#${i}: directive ${x.id} ≠ entry ${e.id}`);
    if (x.partial !== !!e.selector) errs.push(`#${i} ${x.id}: ${x.partial ? "partial directive but no selector" : "selector on a whole directive"}`);
  });
  return errs;
});

rule("transclusions.baked-wrappers", "each entry has a matching baked blockquote (classes, data attributes)", ["§10.2", "§10.3"], ["#26", "#49"], "fail", (d) => {
  if (d.kind !== "thread") return [];
  const w = bakedWrappers(d.content_html || "");
  const t = d.transclusions || [];
  const errs = [];
  if (w.length !== t.length) errs.push(`${t.length} entries vs ${w.length} top-level baked blockquotes`);
  t.forEach((e, i) => {
    const b = w[i];
    if (!b) return;
    if (b.id !== e.id) errs.push(`#${i}: data-blyg-id ${b.id} ≠ ${e.id}`);
    if (b.version !== e.version) errs.push(`#${i}: data-blyg-version ${b.version} ≠ ${e.version}`);
    if ((b.origin || undefined) !== (e.origin || undefined)) errs.push(`#${i}: data-blyg-origin ${b.origin ?? "∅"} ≠ origin ${e.origin ?? "∅"}`);
    if (b.partial !== !!e.selector) errs.push(`#${i}: blyg-partial class ${b.partial} but selector ${!!e.selector}`);
  });
  return errs;
});

// Text content per §10.2 and #118: block boundaries at the start and end tags of
// block elements, inline tags dropped, whitespace collapsed within each run.
// A partial bake's lines may be <p> or, since #114, <li> in a <ul>/<ol>.
const BLOCK_TAG = /<\/?(?:p|li|ul|ol|blockquote|div|h[1-6]|pre|figure|figcaption|table|tr|td|th|hr|br)\b[^>]*>/gi;
const textContent = (html) =>
  html.split(BLOCK_TAG)
    .map((run) => decode(run.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");

rule("selector.matches-bake", "a partial's baked text content (its <p> or <li> lines) equals selector.exact", ["§10.2"], ["#49", "#114", "#118"], "warn", (d) => {
  if (d.kind !== "thread") return [];
  const w = bakedWrappers(d.content_html || "");
  const errs = [];
  (d.transclusions || []).forEach((e, i) => {
    if (!e.selector || !w[i]) return;
    if (textContent(w[i].inner) !== e.selector.exact.replace(/[^\S\n]+/g, " ").split("\n").map((l) => l.trim()).filter(Boolean).join("\n")) errs.push(`#${i}: baked text ≠ selector.exact`);
  });
  return errs;
});

rule("transclusions.own-origin-omitted", "own-origin entries omit origin", ["§10.3"], ["#26"], "warn", (d) =>
  (d.transclusions || []).filter((e) => e.origin && e.origin === d.origin).map((e) => `entry ${e.id} names its own origin (omission is the 0.3 form)`));

rule("stub_of.version-agreement", "stub_of.version equals the baked version when the body quotes the target", ["§10.6"], ["#27"], "fail", (d) => {
  const s = d.stub_of;
  if (!s || !s.id) return [];
  const hit = (d.transclusions || []).find((e) => e.id === s.id && (e.origin || d.origin) === s.origin);
  return hit && hit.version !== s.version ? [`stub_of v${s.version} but body bakes v${hit.version}`] : [];
});

rule("forked_from.cited-url-is-page", "forked_from.cited.url names a human page, not the v{n}.json document", ["§5.9", "§8.4"], ["#24", "#30"], "warn", (d) => {
  const u = d.forked_from && d.forked_from.cited && d.forked_from.cited.url;
  return u && /\.json($|\?)/.test(u) ? [`cited.url = ${u} — §5.9 says "the target's page as it stood"; for a pin that is {page}v{n}/ (#24)`] : [];
});

rule("fork.carries-directives", "a fork's content_md carries the source's directives, which re-resolve at the forker", ["§5.6"], ["#26"], "info", (d) => {
  if (!d.forked_from) return [];
  const p = parse(d.content_md || "");
  const n = p.transclusions.length + p.links.length;
  return n ? [`fork content_md holds ${p.transclusions.length} directive(s) and ${p.links.length} link(s); §5.6 rule 6 is silent on re-resolution at the forker's origin`] : [];
});

rule("page.origin-relative", "page is origin-relative (no scheme, no leading /)", ["§5.8"], ["#29", "#14", "#51"], "fail", (d) => {
  if (d.page === undefined) return [];
  if (d.page.startsWith("/")) return [`page "${d.page}" is host-rooted; it would break a path-mounted origin (#14)`];
  return [];
});
// 0.4 §5.8 (C-5.8-01, promoted from the 0.3 text's §16.6e, #51): `page` MAY be
// absolute, taken as given by readers. The MAY is shape-checked (#48): an
// absolute value must be an http(s) URL, since it is "the URL of the item's
// human-readable permalink". (Until the 0.4 text this rule warned on every
// absolute value as a 0.4 construct, `page.not-absolute-at-0.3`.)
rule("page.absolute-is-url", "an absolute page is an http(s) URL", ["§5.8"], ["#29", "#51"], "fail", (d) => {
  if (!d.page || !isAbsolute(d.page)) return [];
  let u;
  try { u = new URL(d.page); } catch { return [`page "${d.page}" is neither origin-relative nor a valid absolute URL`]; }
  return u.protocol === "https:" || u.protocol === "http:" ? [] : [`page "${d.page}" is absolute but not an http(s) URL`];
});

rule("generated.wrappers", "generated spans are wrapped in blyg-tk-gen", ["§5.7"], ["#20", "#25"], "fail", (d) => {
  if (!d.generated) return [];
  // count wrappers outside baked transclusions
  const stripped = (d.content_html || "").replace(/<blockquote class="blyg-transclusion[\s\S]*?<\/blockquote>/g, "");
  const n = (stripped.match(/class="[^"]*\bblyg-tk-gen\b/g) || []).length;
  return n < d.generated.length ? [`${d.generated.length} generated entries, ${n} blyg-tk-gen wrappers`] : [];
});

rule("generated.disjoint-from-transclusions", "generation sources never appear in transclusions[]", ["§5.7"], ["#20"], "warn", (d) => {
  if (!d.generated || !d.transclusions) return [];
  const t = new Set(d.transclusions.filter((e) => !e.origin).map((e) => e.id));
  return d.generated.flatMap((g) => g.sources.filter((s) => s.id && t.has(s.id)).map((s) => `source ${s.id} is also transcluded`));
});

// §16.16 (decision #117): a web page the generator read is {url, cited}.
const urlSources = (d) => (d.generated || []).flatMap((g) => (g.sources || []).filter((s) => s && typeof s.url === "string"));
rule("generated.url-source-cited", "a web-page generation source carries cited, with retrieved", ["§16.16", "§5.9"], ["#117", "#30"], "warn", (d) =>
  urlSources(d).filter((s) => !s.cited).map((s) => `source ${s.url} has no cited (§16.16: retrieved is RECOMMENDED, since the page has no version)`));
rule("generated.url-source-not-held-item", "a URL naming the publisher's own item is written as a reference, not {url}", ["§16.16"], ["#117"], "warn", (d) => {
  if (!d.origin) return [];
  const re = /(?:^|\/)(?:items\/)?([0-9abcdefghjkmnpqrstvwxyz]{26})(?:\.json|\/|$)/;
  return urlSources(d).filter((s) => s.url.startsWith(d.origin) && re.test(s.url.slice(d.origin.length)))
    .map((s) => `source ${s.url} names an item at the publisher's own origin; §16.16 writes it as a reference fed from the snapshot`);
});

rule("links.rendered-absolute", "[[id]] links render as anchors with absolute hrefs", ["§10.1"], ["#32", "#53", "#54"], "warn", (d) => {
  const p = parse(d.content_md || "");
  const hrefs = htmlUrls(d.content_html || "").filter((u) => u.attr === "href").map((u) => u.url);
  return [...new Set(p.links)].filter((id) => !hrefs.some((h) => h.includes(id) && isAbsolute(h))).map((id) => `[[${id}]] has no absolute anchor in content_html`);
});

rule("code.inert", "directive/link syntax inside code is left literal", ["§10.1"], ["#54"], "fail", (d) => {
  const p = parse(d.content_md || "");
  const errs = [];
  for (const id of new Set(p.inert)) {
    const t = (d.transclusions || []).some((e) => e.id === id) && !p.transclusions.some((x) => x.id === id);
    if (t) errs.push(`${id} appears only inside code but has a transclusions[] entry`);
  }
  return errs;
});

rule("media.referenced", "every media[] entry is referenced by content_html", ["§5.4", "§4"], [], "warn", (d) => {
  const html = d.content_html || "";
  return (d.media || []).filter((m) => !html.includes(m.url.replace(/^\.?\//, ""))).map((m) => `media ${m.url} not referenced by content_html`);
});

rule("withdrawn.keeps-page", "an endcap keeps page", ["§9", "§5.8"], ["#29"], "warn", (d) => (d.kind === "withdrawn" && !d.page ? ["endcap has no page"] : []));

// ---------------- context rules (need the fetch context) ----------------
rule("id.matches-url", "document id equals the id in its URL", ["§4", "§5.1"], [], "fail", (d, ctx) => (ctx.urlId && d.id !== ctx.urlId ? [`id ${d.id} served at items/${ctx.urlId}.json`] : []));
rule("origin.matches-fetch", "document origin equals the origin it was fetched from", ["§12.2", "§15.4"], ["#17", "#28"], "fail", (d, ctx) =>
  ctx.origin && d.origin !== ctx.origin ? [`origin ${d.origin} ≠ fetched-from ${ctx.origin}`] : []);
rule("pins.served", "every changelog pinned:true version is served as v{n}.json and nothing else is", ["§8", "§8.4"], ["#8"], "fail", (d, ctx) => {
  if (!ctx.pins) return [];
  const flagged = (d.changelog || []).filter((c) => c.pinned).map((c) => c.version);
  const errs = [];
  for (const n of flagged) if (!ctx.pins[n]) errs.push(`v${n} flagged pinned but items/${d.id}/v${n}.json not served`);
  for (const n of Object.keys(ctx.pins)) if (!flagged.includes(Number(n))) errs.push(`v${n}.json served but not flagged pinned`);
  return errs;
});

rule("syndication.version-published", "every syndication entry names a published version of the item", ["§5.10"], ["#98"], "fail", (d) => {
  if (!Array.isArray(d.syndication)) return [];
  const published = new Set((d.changelog || []).map((c) => c.version));
  return d.syndication.filter((e) => e && Number.isInteger(e.version) && (e.version > d.version || (published.size && !published.has(e.version))))
    .map((e) => `entry names v${e.version}, ${e.version > d.version ? `above the document's v${d.version}` : "which the changelog does not list"}`);
});

// pinned-document rules
rule("pinned.hash", "pinned content_hash = sha256(content_md)", ["§8", "§5.1"], [], "fail", (d) => (d.content_hash && sha(d.content_md || "") !== d.content_hash ? ["content_hash mismatch"] : []), "pinned");
rule("pinned.at-matches-changelog", "pinned at/note match the item's changelog entry", ["§8"], [], "warn", (d, ctx) => {
  const c = ctx.item && (ctx.item.changelog || []).find((x) => x.version === d.version);
  if (!c) return ctx.item ? [`item changelog has no v${d.version}`] : [];
  const e = [];
  if (c.at !== d.at) e.push(`at ${d.at} ≠ changelog ${c.at}`);
  if ((c.note ?? null) !== (d.note ?? null)) e.push(`note differs from changelog`);
  return e;
}, "pinned");
rule("pinned.forked_from-immutable", "a pin of a forked item carries the same forked_from", ["§5.6", "§8"], [], "fail", (d, ctx) => {
  if (!ctx.item || !ctx.item.forked_from) return [];
  const a = ctx.item.forked_from, b = d.forked_from;
  return !b || a.origin !== b.origin || a.id !== b.id || a.version !== b.version ? ["pinned version's forked_from differs from (or omits) the item's lineage"] : [];
}, "pinned");
for (const r of RULES.filter((r) => ["html.absolute-urls", "md.is-text", "md.nfc", "origin.one-spelling", "md.no-tk-grammar", "transclusions.match-directives", "transclusions.baked-wrappers", "stub_of.version-agreement", "forked_from.cited-url-is-page"].includes(r.id))) {
  RULES.push({ ...r, id: "pinned." + r.id, scope: "pinned" });
}

export function runRules(scope, doc, ctx = {}) {
  return RULES.filter((r) => r.scope === scope).map((r) => {
    let msgs;
    try { msgs = r.fn(doc, ctx) || []; } catch (e) { msgs = [`rule crashed: ${e.message}`]; }
    return { rule: r.id, title: r.title, level: r.level, spec_refs: r.spec_refs, decisions: r.decisions, messages: msgs };
  });
}

// ---------------- index rules ----------------
export function indexRules(index, items) {
  const out = [];
  const list = index.items || [];
  const ordered = list.every((e, i) => !i || list[i - 1].updated >= e.updated);
  out.push({ rule: "index.order", title: "index ordered by updated descending", level: "warn", spec_refs: ["§6.2"], decisions: [], messages: ordered ? [] : ["not ordered by updated desc"] });
  const mism = [];
  for (const e of list) {
    const d = items[e.id];
    if (!d) continue;
    if (d.version !== e.version) mism.push(`${e.id}: index v${e.version} ≠ doc v${d.version}`);
    if (d.kind !== e.kind) mism.push(`${e.id}: index kind ${e.kind} ≠ doc ${d.kind}`);
    if (d.updated !== e.updated) mism.push(`${e.id}: index updated ≠ doc updated`);
  }
  out.push({ rule: "index.agrees-with-docs", title: "index entries agree with item documents", level: "fail", spec_refs: ["§6.2", "§13.2"], decisions: ["#18"], messages: mism });
  return out;
}

export { codeRanges, inRanges };
