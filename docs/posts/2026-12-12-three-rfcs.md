# Three new RFCs: a verification budget, unbundled origins, and retrieval over your own history

*An informal guide to RFC-9, RFC-10 and RFC-11, all posted on 12 December 2026 and open for comment until 12 January 2027.*

Three requests for comments went up today. They are very different in size: one is about how the reference client is built, one may be the largest change to the protocol before 1.0, and one is advice for clients that changes nothing on the wire. All three come from ideas Venkat Rao put forward the same day. They were posted before Fable's review, so that comments and Fable's edit can happen together; Fable reviews all three in one session during the comment period.

Each RFC is pinned at the version under comment. If you run a blyg, respond from it: a stub is a comment, a partial quote names the passage you're answering, and a fork is a counter-proposal. If you don't, each has a GitHub issue.

## RFC-9: spend verification where failure hurts

[RFC-9, *A verification budget*](https://blyg.blygger.org/t/67k63zfevsh05ryw3fkdw4j00m/) · [comments on GitHub](https://github.com/blygger/blygger-spec/issues/54)

Blygger Studio has been built test-first for weeks now: oracles that model what the code should do, planted bugs the tests must catch, independent review before a fix counts as fixed. It works. It also means the studio now carries about one and a half lines of tests for every line of product code (counting its test folders against `src/`), and a full CI run takes about two hours.

With many large features still to come, doing everything to that standard would make the studio slow to change and heavy to read, the opposite of a boring reference client. So RFC-9 proposes a budget. The full treatment goes to failures that lose, leak or corrupt something, or break who-can-do-what: the publish path, privacy, sign-in, migrations. Below that, verification loosens in steps: tested, then *guided* (a target that is measured but not asserted), then laissez-faire. Past the studio's edge, extensions, mods and other clients are an ungoverned design space the studio doesn't police at all.

One rule falls out of it: if a requirement says "must", a check must enforce it. Otherwise it should be written as a guideline with the leeway it allows. The worked example is a real one from this week. A plan said quote-refresh runs must publish their batch "≤ 2 s apart", and nothing enforced it. Enforcing it properly would have meant restructuring the run and adding a ledger of mentions still owed, all to prevent a display quirk. It's now a guided target: about a second, readers tolerate 15, and each run records its largest gap.

## RFC-10: a blyg is not its address

[RFC-10, *Unbundled origins*](https://blyg.blygger.org/t/63shrwsgbxj0rtnpqc3ewbx94k/) · [comments on GitHub](https://github.com/blygger/blygger-spec/issues/55)

This one comes from Venkat Rao's [BlyggerMesh proposal](https://venkateshrao.com/blyg/t/451gd9pk6h4evm833bpg5s87cm/): blygs on cheap LoRa radios in cafe windows, at trailheads and on weather stations, discoverable by walking past them. Some would also be on the web; some never would. That picture runs straight into how blygs are named today.

Today a blyg's origin URL does three jobs at once. It's the blyg's name, it's where the files are, and it's why anyone believes them: a document speaks for a blyg because it was fetched from that address. So a blyg that changes address changes identity, and a copy that arrives any other way, from a mirror, a radio relay, or a phone that carried it across town, can't be trusted. The web already feels this. Moving a blyg needed its own two-step protocol last month, and several other rulings have quietly worked around the same knot.

RFC-10 separates the three jobs:

- an **identity** that belongs to the blyg and never changes, derived from a signed record rather than from a domain, and able to replace a lost key without changing its name;
- **locators**, the addresses where it can be reached (a web URL, a radio address, a local network, others later), which can come and go;
- a signed **binding** that says which locators are current.

Trust moves from where a file came from to whether it carries the blyg's signature. That's what lets a radio relay or a stranger's cache hand you a post you can still check. Today's blygs stay valid exactly as they are, and a web blyg can upgrade to a key-based identity while keeping its URL, so links to it keep working. People stay off the wire: the key says which blyg published something, never which person wrote it.

It's a big change, and it asks Fable to revisit two settled points: the line "DNS is the namespace", and a ruling from the sealed-content round that blygs would never have signing keys. The RFC argues both, and the comment period is the place to push back.

## RFC-11: let your client search what you've read and written

[RFC-11, *Retrieval over a client's own history*](https://blyg.blygger.org/t/5h5gjfwevr882mfzv6w7grxvy5/) · [comments on GitHub](https://github.com/blygger/blygger-spec/issues/56)

A blyg client already holds a good corpus: everything you've published, every version, your drafts, and everything you've read from the blygs you follow. Pointing retrieval-augmented generation at it, so an assistant can draw on your own history, is an obvious feature. RFC-11 is guidance for doing it without breaking the promises the protocol makes.

The main points:

- **The index forgets what the reader must forget.** When someone withdraws a post, your client drops it, and the search index and its embeddings drop it too.
- **Every piece carries its address.** Each chunk keeps the blyg, item and version it came from, plus the exact passage. A search hit is then already a proper citation, and quoting it word for word is already a verifiable partial quote.
- **Citations use what's there.** When retrieved text shapes something you publish, it's disclosed in the item's existing generation sources, and the quoted blygs are notified. The sources are the passages actually given to the model, not every search hit.
- **Your reading stays yours.** Embeddings and indexes never leave your client. An agent needs explicit permission to search your reading, and other people's posts don't go to an outside AI provider unless you chose that provider for that job.

It needs no spec change. It's posted as an RFC because other clients would copy it, and a client that does it differently should be able to say where and why.

## What happens next

Comments run until 12 January 2027. Fable reviews and edits all three during that window, and at the close each is ruled and becomes a technical note. Anything that survives from RFC-10 then enters the spec by revision, on the way to 1.0.
