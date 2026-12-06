import json, sys
from datetime import datetime
from collections import Counter, defaultdict
data = json.load(open(sys.argv[1]))
def ts(s):
    try: return datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
    except Exception: return None
B=[(2,"≤2s"),(10,"3-10s"),(30,"11-30s"),(120,"31s-2m"),(600,"2-10m"),(1800,"10-30m"),(3600,"30-60m"),(86400,"1h-1d"),(1e18,">1d")]
def bk(g):
    for lim,n in B:
        if g<=lim: return n
def row(title, gaps):
    c=Counter(bk(g) for g in gaps); n=len(gaps) or 1
    print(f"{title:<44} n={len(gaps):5d} | " + " ".join(f"{name}:{100*c.get(name,0)/n:4.0f}%" for _,name in B))
S=defaultdict(lambda: defaultdict(list))
for b in data:
    fam = "studio" if b["generator"].startswith("blygger-studio") else "other"
    its=b["items"]; created={i["id"]:ts(i["created"]) for i in its if ts(i["created"])}
    part_of={}
    for t in sorted((i for i in its if i["kind"]=="thread"), key=lambda i:i["created"] or ""):
        fa = ts(t["changelog"][0]["at"]) if t["changelog"] else created.get(t["id"])
        for p in t["names"]:
            if p in created and p not in part_of and fa and created[p]<=fa:
                part_of[p]=t["id"]; S[fam]["B"].append(fa-created[p])
    order=sorted(created.items(), key=lambda kv: kv[1])
    for (a,ta),(b2,tb) in zip(order,order[1:]):
        pa,pb=part_of.get(a),part_of.get(b2)
        tangle = (pa is not None and (pa==b2 or pa==pb))
        S[fam]["A_tangle" if tangle else "A_other"].append(tb-ta)
    ev=sorted((ts(c["at"]),i["id"]) for i in its for c in i["changelog"] if (c["v"] or 0)>=2 and ts(c["at"]))
    for (ta,a),(tb,b2) in zip(ev,ev[1:]):
        S[fam]["C_same" if a==b2 else "C_cross"].append(tb-ta)
    S[fam]["nodes"].append(1)
for fam in ("studio","other"):
    print(f"\n== {fam} generators: {len(S[fam]['nodes'])} blygs")
    row("A new items in one tangle, consecutive", S[fam]["A_tangle"])
    row("A other consecutive new items", S[fam]["A_other"])
    row("B thread v1 minus part created", S[fam]["B"])
    row("C version events, same item", S[fam]["C_same"])
    row("C version events, different items", S[fam]["C_cross"])
