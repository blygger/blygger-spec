// Snapshot a live blyg's public surface into samples/<name>/.
//   node harness/live-fetch.mjs https://venkateshrao.com/blyg/ live-venkateshrao [maxItems]
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [origin = "https://venkateshrao.com/blyg/", name = "live-venkateshrao", max = "200"] = process.argv.slice(2);
const dir = join(here, "..", "samples", name);
const get = async (p) => {
  const r = await fetch(new URL(p, origin), { headers: { "user-agent": "blygger-conformance/0.3 (schemas)" }, redirect: "follow" });
  return { status: r.status, text: await r.text(), url: r.url };
};
const m = await get("blyg.json");
if (m.status !== 200) { console.error(`manifest ${m.status}`); process.exit(1); }
rmSync(dir, { recursive: true, force: true });
const put = (p, t) => { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), t); };
put("blyg.json", m.text);
const fetchedOrigin = m.url.replace(/blyg\.json$/, "");
// §6.1: the manifest's feed, items, item and pin locate the surface; a key that is absent means
// its fixed path. Present or not, the value is resolved against the fetched origin (the
// manifest's URL minus its file name), so one base serves every key. item and pin are RFC 6570
// level-1 templates, expanded before resolving so that new URL() never sees (and
// percent-encodes) the braces. An expression the key does not define (any {…} in feed or
// items, which are not templates) is left as written and reported, never expanded to an empty
// string. The snapshot is still written in the fixed layout, which is what checkSite() reads.
const manifest = JSON.parse(m.text);
const pct = (v) => encodeURIComponent(String(v)).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const warned = new Set();
const at = (key, fallback, vars = {}) => {
  const v = typeof manifest[key] === "string" ? manifest[key] : null;
  const t = (v ?? fallback).replace(/\{([^{}]*)\}/g, (expr, k) => {
    if (Object.hasOwn(vars, k)) return pct(vars[k]);
    const msg = `warning: manifest ${key} ${JSON.stringify(v)} contains ${expr}, which ${key} does not define; left as written`;
    if (!warned.has(msg)) { warned.add(msg); console.error(msg); }
    return expr;
  });
  return new URL(t, fetchedOrigin).href;
};
put("feed.xml", (await get(at("feed", "feed.xml"))).text);
const idx = await get(at("items", "items/index.json"));
put("items/index.json", idx.text);
const index = JSON.parse(idx.text);
let n = 0;
for (const e of index.items.slice(0, Number(max))) {
  const d = await get(at("item", "items/{id}.json", { id: e.id }));
  if (d.status !== 200) continue;
  put(`items/${e.id}.json`, d.text);
  n++;
  for (const c of JSON.parse(d.text).changelog || []) if (c.pinned) {
    const p = await get(at("pin", "items/{id}/v{n}.json", { id: e.id, n: c.version }));
    put(`items/${e.id}/v${c.version}.json.status`, String(p.status));
    if (p.status === 200) put(`items/${e.id}/v${c.version}.json`, p.text);
  }
}
put("scenario.json", JSON.stringify({ origin: fetchedOrigin, fetched_at: new Date().toISOString(), generator: manifest.generator, items: n, index_total: index.items.length }, null, 2));
console.log(`${name}: ${n} items from ${fetchedOrigin} (${manifest.generator})`);
