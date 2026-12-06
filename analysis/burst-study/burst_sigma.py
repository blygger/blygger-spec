import json, sys
from datetime import datetime
data = json.load(open(sys.argv[1]))
ts = lambda s: datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp() if s else None
def pct(xs, ps=(50, 90, 95, 99, 99.7)):
    xs = sorted(xs); n = len(xs)
    return " ".join(f"p{p}={xs[min(n-1, int(round(p/100*(n-1))))]:.0f}s" for p in ps) + f"  max={xs[-1]:.0f}s n={n}"
for fam in ("studio", "other", "all"):
    span, gap = [], []          # tangle trains: parts the thread names first, created ≤15 min before it
    bspan, bgap = [], []        # batch trains: cross-item version events chained at ≤30 s
    for b in data:
        f = "studio" if b["generator"].startswith("blygger-studio") else "other"
        if fam != "all" and f != fam: continue
        its = b["items"]; created = {i["id"]: ts(i["created"]) for i in its}
        claimed = set()
        for t in sorted((i for i in its if i["kind"] == "thread"), key=lambda i: i["created"] or ""):
            at = ts(t["changelog"][0]["at"]) if t["changelog"] else created.get(t["id"])
            if not at: continue
            parts = [created[p] for p in t["names"] if created.get(p) and p not in claimed and 0 <= at - created[p] <= 900]
            claimed.update(p for p in t["names"])
            if not parts: continue
            train = sorted(parts + [at])
            span.append(train[-1] - train[0]); gap.append(max(y - x for x, y in zip(train, train[1:])))
        ev = sorted((ts(c["at"]), i["id"]) for i in its for c in i["changelog"] if (c["v"] or 0) >= 2 and c["at"])
        trains, cur = [], [ev[0]] if ev else []
        for e in ev[1:]:
            if e[0] - cur[-1][0] <= 30: cur.append(e)
            else: trains.append(cur); cur = [e]
        if cur: trains.append(cur)
        for tr in trains:
            if len({i for _, i in tr}) >= 3:   # a batch touches at least 3 items
                times = [t for t, _ in tr]
                bspan.append(times[-1] - times[0]); bgap.append(max([y - x for x, y in zip(times, times[1:])] or [0]))
    print(f"\n== {fam}")
    if span: print("tangle  first-to-last :", pct(span)); print("tangle  largest gap   :", pct(gap))
    if bspan: print("batch   first-to-last :", pct(bspan)); print("batch   largest gap   :", pct(bgap))
