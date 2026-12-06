"""Burst timing study (studio#183, session 93): how far apart are related publish events?

Reads only public protocol files (blyg.json, items/index.json, items/{id}.json) of the
live blygs in blygger-org's census cache. Writes raw events to a JSON file and prints
histograms of gaps in log buckets.

  A. new-item gaps: consecutive `created` times on one blyg, split into
     tangle (a thread version names the earlier item, same origin) and other.
  B. thread -> part latency: thread version time minus the part's created time,
     for same-origin parts the thread is the first to name.
  C. version events: gaps between consecutive v>=2 version events on one blyg,
     split into same-item and cross-item (cross-item clusters = automated batches).
"""
import json, re, sys, time, urllib.request, concurrent.futures as cf
from datetime import datetime

CACHE, OUT = sys.argv[1], sys.argv[2]
MAX_ITEMS = 400          # most recent items per blyg
UA = {"User-Agent": "blyg-burst-study/0.1 (research; public files only)"}
ID_RE = re.compile(r"(?:\[\[\+?\s*|!\[\[|/[tf]/|items/)([0-9a-z]{26})")

def get(url):
    for i in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
                return json.loads(r.read())
        except Exception:
            time.sleep(1)
    return None

def ts(s):
    try: return datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
    except Exception: return None

def nodes():
    c = json.load(open(CACHE))["census"]
    seen = set()
    for g in c.values():
        for n in g["nodes"]:
            if n["origin"] not in seen:
                seen.add(n["origin"]); yield n["origin"], g["generator"]

def study(origin, gen):
    m = get(origin + "blyg.json") or {}
    idx_url = origin + (m.get("items") or "items/index.json")
    items, url, pages = [], idx_url, 0
    while url and pages < 20:
        d = get(url)
        if not d: break
        items += d.get("items", []); pages += 1
        nxt = d.get("next"); url = (nxt if nxt and nxt.startswith("http") else (origin + nxt if nxt else None))
    items.sort(key=lambda i: i.get("created", ""), reverse=True)
    items = items[:MAX_ITEMS]
    tmpl = m.get("item")
    def item_url(i):
        if tmpl: return origin + tmpl.replace("{id}", i)
        return origin + f"items/{i}.json"
    with cf.ThreadPoolExecutor(6) as ex:
        docs = list(ex.map(lambda it: get(item_url(it["id"])), items))
    out = []
    for it, d in zip(items, docs):
        if not d: continue
        names = sorted(set(ID_RE.findall(d.get("content_md") or "")) - {it["id"]})
        out.append({"id": it["id"], "kind": d.get("kind"), "created": d.get("created"),
                    "changelog": [{"v": c.get("version"), "at": c.get("at")} for c in d.get("changelog") or []],
                    "names": names})
    return {"origin": origin, "generator": gen, "items": out}

BUCKETS = [(0, "0s"), (2, "1-2s"), (10, "3-10s"), (30, "11-30s"), (120, "31s-2m"), (600, "2-10m"),
           (1800, "10-30m"), (3600, "30-60m"), (86400, "1h-1d"), (1e18, ">1d")]
def bucket(g):
    if g <= 0: return "0s"
    for lim, name in BUCKETS[1:]:
        if g <= lim: return name
def hist(gaps, title):
    from collections import Counter
    c = Counter(bucket(g) for g in gaps)
    print(f"\n{title}  (n={len(gaps)})")
    for _, name in BUCKETS:
        n = c.get(name, 0)
        print(f"  {name:>7} {n:6d} {'#' * min(60, n if len(gaps) < 300 else round(60 * n / max(c.values())))}")

if __name__ == "__main__":
    import os
    if os.path.exists(OUT): data = json.load(open(OUT)); ns = []
    else: ns = list(nodes())
    print(f"{len(ns)} live blygs", file=sys.stderr)
    if ns:
        with cf.ThreadPoolExecutor(6) as ex:
            data = [r for r in ex.map(lambda a: study(*a), ns) if r["items"]]
        json.dump(data, open(OUT, "w"))
    A_t, A_o, B, C_same, C_cross, B_by_gen = [], [], [], [], [], {}
    for blyg in data:
        its = blyg["items"]; byid = {i["id"]: i for i in its}
        created = {i["id"]: ts(i["created"]) for i in its if ts(i["created"])}
        # parts each thread names first (same origin)
        part_of = {}
        for t in sorted((i for i in its if i["kind"] == "thread"), key=lambda i: i["created"] or ""):
            first_at = ts(t["changelog"][0]["at"]) if t["changelog"] else created.get(t["id"])
            for p in t["names"]:
                if p in created and p not in part_of and first_at and created[p] <= first_at:
                    part_of[p] = t["id"]
                    B.append(first_at - created[p]); B_by_gen.setdefault(blyg["generator"].split("/")[0], []).append(first_at - created[p])
        order = sorted(created.items(), key=lambda kv: kv[1])
        for (a, ta), (b, tb) in zip(order, order[1:]):
            g = tb - ta
            tangle = part_of.get(a) in (b, part_of.get(b)) or part_of.get(a) == b or (part_of.get(a) and part_of.get(a) == part_of.get(b))
            (A_t if tangle else A_o).append(g)
        ev = sorted(((ts(c["at"]), i["id"]) for i in its for c in i["changelog"] if (c["v"] or 0) >= 2 and ts(c["at"])))
        for (ta, a), (tb, b) in zip(ev, ev[1:]):
            (C_same if a == b else C_cross).append(tb - ta)
    print(f"blygs with items: {len(data)}; items: {sum(len(b['items']) for b in data)}")
    hist(A_t, "A. new-item gaps, both items in one tangle")
    hist(A_o, "A. new-item gaps, other (human) consecutive posts")
    hist(B, "B. thread first version minus each part's creation (tangle latency)")
    for g, v in sorted(B_by_gen.items()): hist(v, f"   B for generator {g}")
    hist(C_same, "C. consecutive version events (v>=2), same item")
    hist(C_cross, "C. consecutive version events (v>=2), different items (batch signal)")
