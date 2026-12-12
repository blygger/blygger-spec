# Pace-layered first refusal and two time bands: plan for finishing studio#183

**Status:** plan, not started. Written session 93 (2026-12-05) by Opus 5.5 from Venkat's
direction the same day. Queued **after the data cards work** (studio#213). Finishes ROADMAP
row 163 (studio#183, "the Feed and Background fight"), reopened by Venkat on 2026-12-04.
Amends [`background-plan.md`](background-plan.md) §0 and §2 where noted.

**Read §8 first.** Venkat answered the four questions the same session. §8 revises the
band (a gap between items, not a span; 15 s to detect, 2 s required of studio machine
acts), adds a grouping stage that runs before both the order and Background, and keeps
every quantity out of the protocol. Where §8 and §1–§7 differ, §8 holds.

**Nothing here touches the wire** in its first form: every rule is reader or publisher
behaviour on data the studio already holds. Two pieces reach RFC-3 (§5) and go into its
close on 2026-12-10.

---

## 0. Venkat's direction (session 93)

1. **Two time bands: a kind of frequency-division multiplexing.** People post minutes
   apart; tangles and automated maintenance publish seconds apart or less. Make machine
   bursts (tangle parts, and future batch updates of stale transclusions, ROADMAP row 170)
   **publish within a narrow fast band**, so the band itself is a signal the Background
   process can read.
2. **First refusal goes to the pace-layered order.** When the Feed is pace-layered, the
   order sees each arrival first. If it makes a feed decision based on the arrival,
   Background leaves it alone. When the Feed is chronological, the order makes no such
   decisions, so more falls through to Background.

## 1. The data (studio#183's research item)

Method: [`analysis/burst-study/`](../analysis/burst-study/). Public files only
(`blyg.json`, `items/index.json`, item files) from the 56 live blygs in the census on
2026-12-05: 4,925 items, the newest 400 per blyg. Timestamps have one-second resolution.
"Tangle" means a thread version is the first to name the earlier item from its own blyg.

Share of consecutive gaps in each band, the 34 studio blygs:

| Pair | n | ≤2 s | 3–10 s | 11–30 s | 31 s–2 m | 2–10 m | 10–30 m | 30–60 m | 1 h–1 d | >1 d |
|---|---|---|---|---|---|---|---|---|---|---|
| New items, both parts of one tangle | 204 | **77%** | 0 | 1 | 3 | 7 | 3 | 2 | 4 | 1 |
| Other consecutive new items | 1,824 | 15%¹ | **0** | **1** | 3 | 10 | 10 | 7 | 43 | 11 |
| Thread v1 minus each part's creation | 320 | 37 | 18 | 5 | 3 | 3 | 3 | 2 | 11 | 18² |
| Version events, same item (edits) | 161 | 7 | 7 | 8 | 14 | 22 | 9 | 4 | 22 | 6 |
| Version events, different items | 602 | **36%** | 6 | 1 | 3 | 4 | 2 | 3 | 21 | 23 |

On the 22 blygs built by other generators: tangle parts ≤2 s 94%, version events on
different items ≤2 s 67%.

¹ Almost all bulk imports: 154 threads on blyg.worldmachines.org on 2026-09-15 and 15
on blyg.dormouse.sh on 2026-10-08. Those are machine acts too.
² Old items quoted by a later thread, which are not bursts.

**What it says:**
- **A guard band exists.** Between 3 and 30 seconds there is almost nothing:
  - 0% of consecutive human posts on studio blygs;
  - 1% of tangle pairs.

  Machine acts sit at or under 2 seconds; people sit at minutes and up.
- **The current windows are wrong in the way Venkat saw:**
  - `BURST_WINDOW_MS` (15 minutes) and `superseded` (3 minutes) both reach into the human band.
  - 23% of ordinary consecutive studio posts are 31 s–30 min apart, so the 15-minute burst
    window and the old 15-minute superseded window caught real posts.
- **Batch maintenance is already visible.** 36% of version events on *different* items
  are ≤2 s apart: quote refreshes and republishes landing together. A batch update of
  stale transclusions would extend the same signature.
- **Proposed fast band: ≤ 10 seconds** (`MACHINE_BAND_MS = 10_000`). It takes the whole
  machine peak, sits inside the empty guard band, and leaves headroom for a slow Worker
  publishing a long tangle. Confirm it on the data at build time (§6, step 1).

## 2. What is built today (checked against `main`, 2026-12-05)

- `src/burst.ts`: a burst is a thread version plus the own-blyg items it is the first to
  name, first published within **`BURST_WINDOW_MS` = 15 min** before it
  (`LINK_BURST_WINDOW_MS` = 2 min for items named by link). **One definition serves both
  the pace-layered order (RFC-3 R3) and Background's `burst` rule.**
- `src/background.ts`: the reasons are stored as facts per entry (`bg_reasons`), and Settings
  decide at query time which ones count:
  - `burst`, `wordless`, `maintenance`, `quotes-refreshed`, `quotes-material`, `near-same`,
    `minor` and `superseded`;
  - `withdrawn` is always on;
  - `superseded` uses **`SUPERSEDED_WINDOW_MS` = 3 min** (since 0.72.3).

  **None of this looks at the Feed's order mode.**
- `src/feeds/pace-layered.ts`, `src/feeds/reader-order.ts`: a version climbs one place,
  or **zero** when it is `maintenance`. Maintenance means the same `content_hash` as the
  version before (#77) or near-same under #83, judged by the client. `minor` and quote
  refreshes still climb one.
- Kyle's studio#215 (merged session 93, 0.75.1) reworked how the order's cache is
  written. This plan builds on that and does not touch the cache.
- Venkat's session-61 choice (`background-plan.md` §0): "superseded" bumps the older item
  of a blyg that posts again within *N* minutes. This plan narrows that choice (§3).

## 3. Consistency with what was planned

**Consistent, and it generalizes the open proposal.** Session 87's unbuilt "reasons split"
for studio#183 said:
- version reasons order the Feed;
- item reasons place the entry;
- an item never splits between Feed and Background.

First refusal is that split made mode-aware:
- With a pace-layered Feed, the version reasons belong to the order. Background
  abstains on them.
- With a chronological Feed, the order makes no decisions, so they go back to Background.

The split needed a ruling, and first refusal supplies it.

**Where it changes earlier choices:**
- **`superseded` (Venkat, session 61):** in pace-layered mode an older item already sinks
  one place when the next arrives, so the order has handled it and `superseded` abstains.
  It stays in chronological mode, re-banded (§4.3).
- **The burst window shared with RFC-3:** narrowing it to the fast band changes the public
  pace-layered home page and RFC-3's R3 reference value and fixture `09-burst-window`. See §5.

**One question (§7, Q1):** what counts as the order "making a decision". This plan takes
the narrow reading:
- The order *claims* an arrival when one of its own rules handles it: a zero climb, or a
  burst fold.
- An ordinary new item taking the top place is not a claim.

  Under the narrow reading, Background's item rules (`wordless`, `withdrawn`) still apply
  to new items in pace-layered mode. Under the literal reading ("any feed update"), every
  new item is claimed and only `withdrawn` survives.

## 4. The design

### 4.1 Two bands (reader-local constants, like RFC-3's)

| Band | Range | What lives there |
|---|---|---|
| **Fast (machine)** | gap ≤ `MACHINE_BAND_MS` (10 s) | tangle parts and their thread; batch refreshes; imports |
| **Guard** | 10 s – 30 s | (nearly empty in the data) |
| **Human** | ≥ 30 s | separate authoring acts |

- **Bursts are structural *and* fast.** A thread's burst is the own-blyg items it first
  names, published within the fast band before it. The structural test stays: time alone
  would fold an import of unrelated posts. `LINK_BURST_WINDOW_MS` collapses into the same
  band.
- **Batches are fast version events across items.** A new `batch` fact:
  - It is set on a version (v ≥ 2) whose blyg published versions of at least *k* other
    items within the fast band of it (*k* = 2 to start, tuned on the data).
  - It marks machine maintenance (refreshes, a stale-transclusion update run, a re-render)
    without reading any note (#83 holds).
- **Timestamps used:**
  - For own items, the studio's own times.
  - For imported items, the changelog's asserted `at` per version, clamped as today
    (`clampedTime`).

  Observed times (poll granularity) cannot resolve seconds, so they are not used for
  bands. A blyg that fakes the fast band only puts its own items in Background.

### 4.2 First refusal

`enabledRules` gains the Feed's order mode (`readerOrder`).

**Pace-layered mode.** The order claims these, and Background abstains:

| Arrival | The order's decision | Background |
|---|---|---|
| A version that is same-hash, near-same, `minor`, a quote refresh (`quotes-refreshed`, `quotes-material`) or a `batch` | **climbs zero**: the item keeps its place | does not apply `near-same`, `maintenance`, `minor`, `quotes-*` or `batch` |
| A burst (thread plus its parts) | **one tick**, parts folded under the thread | does not apply `burst` |
| An older item followed by a newer one | sinks one place | does not apply `superseded` |
| A new item | ordinary top place, not a claim (Q1) | `wordless` and `withdrawn` still apply |

**Chronological mode.** The order claims nothing, and every enabled rule applies as today
(with the fast band in `burst` and `superseded`).

**The order changes too:**
- `climbFor` returns zero for `minor`, quote refreshes and `batch`, not only `maintenance`.
  This is the reasons split's half that touches the order.
- An item's versions never split between Feed and Background. Placement is per item,
  decided from its item reasons.

**Query-time, as now.** The reasons stay stored facts and the mode filters them when read.
So switching between Pace-layered and Chronological moves entries at once, with no
recompute. The owner's manual placement (item, then blyg) still beats everything (plan §1
precedence).

### 4.3 `superseded` in chronological mode

It keeps working, but its window moves to the human band's lower edge plus the guard: an
older item counts as superseded only by a newer item from the same blyg **within the fast
band** (the "fired twice by accident" case). Venkat may prefer to drop it in chronological
mode too (Q3).

### 4.4 The publisher side (studio)

- **Tangle publish** already sends parts first and the thread last (§7), and 77% land
  within 2 s. Make it a guarantee: one publish request writes all parts and the thread, and
  the studio checks the spread. A test asserts spread ≤ 2 s on a 20-part tangle. *Amended session 100 (RFC-9): a guided target, measured, not a test (§8.2).*
- **Batch updates of stale transclusions** (ROADMAP row 170, when it is designed) publish
  each run as one burst inside the fast band, so a reader sees them as `batch`. That is a
  constraint on row 170's design, not a build here.
- **Imports** (bulk) already land in the fast band. They have no thread and no prior
  version, so neither rule catches them. They are new items, which is right.

## 5. What reaches the protocol (RFC-3's close, 2026-12-10)

1. **R3's burst window.** RFC-3 recommends a 15-minute burst window as a reference
   constant, with fixture `09-burst-window`. Proposed at the close:
   - change the reference value to the fast band (10 s);
   - add this study's data as the reason;
   - rewrite the fixture.

   Constants are reference values (RFC-3's own words), so this is a revision Fable reviews
   at the close, not new wire.
2. **A publisher SHOULD (optional).** "A client publishing one authoring act as several
   items or versions SHOULD publish them within 10 seconds." Other readers could then rely
   on the band. This is a new expectation on publishers, so it is **⚠️ FABLE** (four-question
   test, question 1). Without it, the studio still reads the band on its own data and on
   studio-built blygs, and other generators' tangles already sit there (94% ≤2 s).

## 6. Build order (studio, oracle-first per `AGENTS.md` § Oracle tests)

1. **Re-run the study** against the live census and confirm `MACHINE_BAND_MS` and *k*.
   Add the per-blyg spread of tangle publishes on the three Venkat-run nodes.
2. **Oracle first:**
   - a first-refusal oracle over mixed histories: own and imported, both order modes,
     manual placements, each reason, bursts across the band edge, batches with *k* − 1 and
     *k* peers, mode switches between reads;
   - laws: "pace-layered: no claimed reason backgrounds an entry"; "chronological: today's
     rules (re-banded)"; "an item never splits"; "manual placement wins".

   Red on `main` first.
3. **`burst.ts`:** the fast band, with link bursts folded in. `pace-layered.ts` and
   Background change together, since they share the definition.
4. **The `batch` fact:** computed where `bg_reasons` are written (own publish, import
   reconciliation). The migration recomputes stored facts for the new burst band and
   `batch`, like 0062 did.
5. **`climbFor`:** zero for `minor`, quote refreshes and `batch`.
6. **`enabledRules(rules, mode)`** and the two SQL builders. Settings shows which rules
   are "handled by the pace-layered order" in that mode.
7. **The tangle publish spread test** (§4.4).
8. **Gap check** on the changed functions; e2e for both modes on desktop and mobile; look
   at venkateshrao's Reading in both modes before release.
9. ROADMAP row 163 → shipped; reply on studio#183.

Size: about 5 points. One migration, numbered at merge time (stored bylines holds 0069).

## 7. Questions for Venkat

- **Q1. What counts as a claim.** Narrow reading (only zero climbs and burst folds, so
  `wordless` still backgrounds new link-only items in pace-layered mode), or literal
  (every new item is claimed, so only `withdrawn` survives)? The plan assumes narrow.
- **Q2. The band edge.** 10 s, as proposed, or tighter (2–5 s) now that 77–94% of machine
  bursts already land within 2 s?
- **Q3. `superseded` in chronological mode.** Keep it at the fast band, or drop it?
- **Q4. RFC-3.** Propose the 10-second reference value at RFC-3's close, and the
  publisher SHOULD as a Fable item, or keep both studio-only for now?

## 8. Venkat's answers and the revised design (session 93, second round)

### 8.1 The answers

- **Q1, what counts as handled.** The order has handled an arrival when it accommodates
  it by changing what is already in the feed: moving an entry up or down, or updating an
  entry in place to a newer version. Background then calls it handled. A new thread whose
  tangled parts arrive with it is recognized as the primary entry, and its parts are folded
  under it.
- **Q2, the band.** Bound it as tightly as the data allows while still catching 3 sigma of
  machine actions; about 15 s to detect. Mechanical maintenance is *required* to
  run in tight bursts, as a design constraint.
- **Q3, chronological mode.** It shows only the latest version of an item, once, and it
  respects tangle folding.
- **Q4, the protocol.** The 10-second figure is a studio value, not a protocol constant.
  The protocol states principles; quantities tuned by measurement stay in clients.

### 8.2 The band is a gap between items, not a span

**A span would not work.** The studio publishes a tangle's parts one after another at
about one second per part (a 10-part tangle on PI spanned 9 s; a 17-part one on
worldmachines spanned 21 s). A fixed first-to-last limit would split long tangles, so the
band bounds the **gap between consecutive items of one train**.

Measured on the trains the data can see (§1's set, own-blyg parts within 15 minutes of
their thread):

| | Trains | Largest gap within a train |
|---|---|---|
| Other generators | 97 | ≤ 1 s in 95 of 97; the other 2 are minutes apart (human) |
| Studio, the fast mode | 69 | ≤ 7 s in most; tail at 9, 11, 12, 13, 18 s |
| Studio, the slow mode | 11 | 37 s to 14 min, almost all one part: a person writing a fragment, then a thread quoting it |

**What the data cannot give is a true 3-sigma.** Seventy fast trains put the sample
maximum near the 98.6th percentile, and public timestamps have one-second resolution.
So step 1 of the build (§6) measures the studio's own publishes from D1, at millisecond
resolution, on the three Venkat-run nodes, and sets the numbers from that.

**The proposal, pending that measurement:**
- **Detection band:** a gap ≤ **15 s** between consecutive items joins a train
  (`MACHINE_GAP_MS`). It covers every studio fast-mode gap seen except one 18 s single-part
  train, and none of the slow mode.
- **Design constraint** on the studio's own mechanical acts (tangle publish, stale-transclusion
  refresh runs, any future batch): consecutive items ≤ **2 s** apart, asserted by a test.
  **Amended session 100 (RFC-9):** this is a tier-2 *guided target*, not a tested guarantee
  ([RFC-9](rfcs/rfc-9-verification-budget.md) §6). Batches publish in tight bursts,
  about a second apart. The leeway is the reader's 15 s band. Each refresh run records its
  largest gap between publishes, and no test asserts the bound. Enforcing it would have meant
  committing a whole train before any post-publish work, plus a durable record of mentions
  still owed, all to prevent a display quirk.
  The studio already does about 1 s per part, so 2 s is met today and leaves seven times
  headroom inside the detection band.
- Both are studio constants with the measurement that set them in their comments. Neither
  goes into RFC-3 or the spec (Q4).

### 8.3 A grouping stage before the order and Background

Today tangle folding is not a handler of its own:
- `src/burst.ts` holds the one burst definition, and both places call it: the pace-layered
  order (RFC-3 R3, "a burst takes one tick") and Background's `burst` rule.
- Stale-transclusion updating is not built (ROADMAP row 170).

The revised design makes grouping an explicit stage, so neither feed order owns it:

1. **Group arrivals into acts.** A *tangle* is a thread plus the own-blyg items it first
   names, in one train. A *refresh run* is versions of several items in one train. Anything
   else is a single arrival. This stage reads timestamps and structure; it orders nothing
   and hides nothing.
2. **Order the acts.** Pace-layered or chronological. Both see a tangle as one entry with
   its parts folded under the thread. Chronological shows each item once, at its latest
   version (Q3).
3. **Background takes what the order did not handle.** In pace-layered mode that excludes
   every new version of an item already in the feed (it moved or updated in place), every
   folded part, and an older item sinking under a newer one. What is left is new standalone
   items, where `wordless` and `withdrawn` still apply. In chronological mode the version
   rules apply as today, but never to a folded part, and never by splitting an item.

**The refresh action is separate again,** on the publishing side. Updating stale
transclusions is an authoring act that republishes the owner's own threads (#38: anything
that republishes is authorship). It runs under the 2 s constraint, so its output arrives
as one refresh run. The reading side then treats it through the grouping stage like any
other blyg's run. It never reaches into feed sorting.

### 8.4 What changes elsewhere in this plan

- §4.1's band table is replaced by §8.2: the gap definition, 15 s, the 2 s constraint.
- §4.2's first-refusal table stands, read through §8.1's Q1. A new version of an item in
  the feed is handled whatever it climbs; the reasons are no longer listed one by one.
- §4.3 (`superseded`): pace-layered mode, handled. Chronological mode, open below.
- §5 becomes one item: at RFC-3's close (2026-12-10), restate R3 as a principle (a burst is
  one authoring act, recognized structurally and by being published together; the
  closeness is the client's, set by measurement) and drop the 15-minute reference value
  and the timing half of fixture `09-burst-window`. No publisher SHOULD with a number;
  at most "a client SHOULD publish one authoring act as one tight train". Worded by Fable,
  session 94 (#123): fixtures declare a burst as an input (`burst`, beside `maintenance`);
  text in `v0.4-plan.md` §33.2, applied at the close.
- §6 step 1 becomes the millisecond measurement from D1 (§8.2). A new step before the
  oracle: extract the grouping stage from `burst.ts`, with the order and Background as its
  two consumers.

### 8.5 Still open

- **Ruled (Venkat, session 93): retire `superseded` in both modes.** The reasoning that follows is why.
  With the grouping stage folding tangles and
  refresh runs, what `superseded` still catches is unrelated items published in one fast
  train, which is mostly bulk imports. Proposed: retire it, since an import of old posts
  is new items and the grouping stage already separates machine trains from people.
- **Is chronological already "once, at the latest version"?** `loadReaderHistory` keys
  by reading identity with each key's latest activity, which suggests yes. Verify at build.

### 8.6 The machine burst threshold is a setting (Venkat, session 93)

- **Name:** "Machine burst threshold" (`machine_burst_gap_s`), in Settings → Reading,
  default **15** seconds, whole seconds from 2 to 60. It replaces the constant
  `MACHINE_GAP_MS` in §8.2 and is read by the grouping stage only. The publisher's 2 s
  figure stays a constant: it describes this studio's own output, not a reading preference.
  Since session 100 it is a guided target that is measured but not asserted (§8.2, RFC-9).
- **Help text,** with numbers from the measurement and its date:

  > Items a blyg publishes closer together than this count as one machine burst (a
  > tangle, a quote refresh, an import) and are grouped. Measurements across 56 live blygs
  > (December 2026) show 99% of machine bursts have items less than 10 seconds apart, and
  > 99% of human posts are more than 30 seconds apart.

- **Where the numbers come from** (`analysis/burst-study/`, the 2026-12-05 run):
  - **Machine:** 1,011 gaps inside tangle trains and same-second imports. 95.4% are < 2 s,
    98.5% < 5 s, 99.2% < 10 s.
  - **Human:** 3,593 gaps between consecutive posts outside any tangle. 99.3% are > 30 s,
    98.8% > 60 s.
  - **Caveat:** gaps of 2 s or less outside a tangle were counted as machine (imports), so
    the two sets are not independent at the bottom edge.
  - Step 1's millisecond measurement on the studio's own nodes refines both numbers, and
    the help text is regenerated from it.
- **Quote refresh** (`quote-refresh-plan.md`) publishes its runs inside the 2 s constraint,
  so any threshold from 2 to 60 s groups them.
