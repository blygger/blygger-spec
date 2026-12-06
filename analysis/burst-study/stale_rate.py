"""How fast do a blyg's quotes go stale? Public files only (session 93)."""
import json, sys, time, urllib.request, concurrent.futures as cf
from datetime import datetime, timezone
UA={"User-Agent":"blyg-stale-study/0.1 (research; public files only)"}
def get(u):
    for _ in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=20) as r: return json.loads(r.read())
        except Exception: time.sleep(1)
ts=lambda s: datetime.fromisoformat(s.replace("Z","+00:00")).timestamp() if s else None
now=time.time()
for origin in sys.argv[1:]:
    idx=get(origin+"items/index.json")["items"]
    threads=[i for i in idx if i["kind"]=="thread"]
    with cf.ThreadPoolExecutor(8) as ex: docs=list(ex.map(lambda i:get(origin+f"items/{i['id']}.json"),threads))
    edges=[]
    for d in docs:
        if not d: continue
        for t in d.get("transclusions") or []:
            edges.append((d["id"], t.get("origin") or origin, t["id"], t.get("version"), ts(d["updated"])))
    targets={(o,i) for _,o,i,_,_ in edges}
    def tgt(k):
        o,i=k; m=get(o+"blyg.json") if o!=origin else None
        tmpl=(m or {}).get("item")
        return k, get(o+(tmpl.replace("{id}",i) if tmpl else f"items/{i}.json"))
    with cf.ThreadPoolExecutor(8) as ex: tdocs=dict(ex.map(tgt,targets))
    stale_now=0; events=[]; remote=sum(o!=origin for _,o,_,_,_ in edges)
    for th,o,i,v,th_at in edges:
        td=tdocs.get((o,i))
        if not td or v is None: continue
        if (td.get("version") or 0)>v: stale_now+=1
        newer=[ts(c["at"]) for c in td.get("changelog") or [] if (c.get("version") or 0)>v and c.get("at")]
        if newer: events.append(min(newer))   # when this quote first went stale
    def per_day(days): return sum(1 for e in events if e and now-e<=days*86400)/days
    print(f"{origin}: threads {len(threads)}, quotes {len(edges)} ({remote} remote), targets {len(targets)}, unreadable {sum(v is None for v in tdocs.values())}")
    print(f"   stale now (target newer than baked): {stale_now}")
    print(f"   quotes going stale per day: last 7d {per_day(7):.1f}, 30d {per_day(30):.1f}, 90d {per_day(90):.1f}; busiest day in 30d: {max([sum(1 for e in events if e and int((now-e)//86400)==k) for k in range(30)] or [0])}")
