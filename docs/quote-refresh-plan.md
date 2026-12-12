# Quote refresh: an AI-first housekeeping daemon and a new Updates page

**Status:** steps 0–2 shipped (0.76.1, 0.77.0); step 3 onward in build, session 95 (read §9). Written session 93 (2026-12-05) by Opus 5.5 from Venkat's
direction the same day. ROADMAP row 170 ("The Updates tab rethought"). It is the publishing
half of [`first-refusal-plan.md`](first-refusal-plan.md): its output is the "refresh run" that
plan's grouping stage recognizes. Lock both together; build this one first, because the
Updates tab is broken today.

**Read §8 first:** Venkat's answers to §7 (same session) set the flag's purpose, the run
settings and the "update all" path. Where §8 and §3–§7 differ, §8 holds.

**Nothing here touches the wire.** A refresh is an ordinary republish (§7, §10.2, §15.2).
**One locked decision is reinterpreted (§1),** so Venkat rules it and Fable reviews it in
batch.

---

## 0. Venkat's direction (session 93)

- **The Updates tab does not load at all,** so the owner cannot see how many quotes are stale.
- **No person will keep up with this by hand.** Refreshing is a default-on daemon,
  **AI-first**:
  - A mechanical process re-bakes stale quotes in periodic batches, published as bursts
    (so readers background them), in a reasonable order.
  - A model judges each changed quote: does the new text change the meaning enough that
    the owner should look? It runs as housekeeping, on the model already set for
    changelog notes.
- **Cheap and eager.** Re-bake everything. Flag a person only where the re-bake might be
  the wrong move.
- **The redesigned page** shows mostly statistics, plus the flagged re-bakes that might
  warrant a second look.

## 1. The locked decision this reinterprets: #38

#38 (session 27) says that anything that republishes is authorship. It ends: *"Recommended:
detect always, refresh only on a decision, never silently."* The studio built it that way:
`freshness.ts` detects, and `refreshItemOperation` republishes only when the owner presses
the button.

**Proposed reading, for Venkat to rule:**
- **The owner's setting is the decision.** Turning on automatic refresh (on by default) is a
  standing decision about a class of republish, the way a pace-layered default is a
  standing decision about order.
- **Not silent.** Every refresh carries a changelog note marked generated (#40's
  `"generated": true`). The Updates page reports every run. And each material change is
  flagged to the owner.
- **#38's wire fact still holds.** A re-bake keeps `content_md`, so `content_hash` is
  unchanged and the version is distinguishable from an edit. Readers already treat it as
  maintenance (#77: climbs zero, eligible for Background), so the eager default costs
  subscribers nothing.

**Four-question test:**
1. No reader changes.
2. Nothing new on the wire.
3. **Yes:** it reinterprets #38's recommendation.

So it is Venkat's ruling now, with Fable's batch review after. The recommendation is
client guidance, not wire text, so a reversal would cost one studio release.

**What #38's caution was protecting, and how the plan keeps it:**
- **"A quote stays what the author chose"** (snapshot independence). The materiality
  judgement and the flag list keep it (§4).
- **A refresh notifies other blygs.** §15.2 re-sends a mention to every origin whose quoted
  version changed. The daemon bounds how many it sends per run (§3.4).

## 2. Why the Updates tab does not load (to confirm at step 0)

`GET` stale threads calls `staleThreads` (`src/freshness.ts`):
- It loads **every** public thread: 329 on venkateshrao.
- It calls `threadFreshness` on each in turn, which runs a versions query plus
  `resolveTarget` (several D1 queries) for **every quote**.

A blyg of this size passes Workers' limit of about 1,000 D1 queries per invocation. The
request then fails, or runs past the time limit. It worked when the blyg was small, and it
grows with every thread.

**Confirm:** open the tab under `wrangler tail` on venkateshrao and read the error. Then fix
by construction (§3.1), not by paging the same scan.

## 3. The design

### 3.1 A quote index, so staleness is one query

New table `quote_edges` (migration numbered at merge; stored bylines holds 0069):
- **Columns:** `thread_id`, `thread_version`, `target_id`, `target_origin` (empty for own),
  `baked_version`, `partial` (selector present).
- **Written** at publish and refresh, from the version's `transclusions[]`.
- **Backfilled** by the migration from every public thread's live version.
- **Indexed on** `(target_origin, target_id)`.

**Stale quotes are then a join:** `quote_edges` against `items.version` for own targets, and
against `imported_items.version` for remote ones. One query, and a count by status for the
statistics.

**Two cases cost extra work only in the daemon,** never on page load:
- *behind* (the origin is ahead of our import): an origin probe;
- *passage-missing* (the selector no longer matches): a check against the new snapshot.

`threadFreshness` stays the authority for one thread and the refresh path, so the report
and publish still cannot disagree. The index only finds candidates.

### 3.2 The daemon

- **When:** a housekeeping step on the existing cron. Default **daily**, at the hour the
  Agentic digest already uses (07:00 node time), plus a **Run now** button. Setting
  `quote_refresh`: `auto` (default) | `manual`, plus the frequency (hourly, daily, weekly).
- **What one run does:**
  1. **Pick** up to *N* stale threads (default 25; bounded by D1's per-invocation cap and
     the mention budget, §3.4). Order: threads with the most stale quotes first, then most
     recently published first. Recent threads are the ones people are reading, and the
     order is stable, so a large backlog drains over several runs instead of thrashing.
  2. **Resync** the subscriptions whose origin is ahead (*behind*), at most *M* origins per
     run. This uses the importer's own reconcile, as the manual refresh does today.
  3. **Classify each quote that would change:**
     - **same text** (hash or near-same, #77/#83): mechanical, no model call;
     - **changed** (beyond near-same): one decision-model call (§4);
     - **blocking** (*passage-missing*, *unresolvable*): never re-baked, listed for the
       owner (§5).
  4. **Publish** every refreshable thread as one train: consecutive publishes **about a second
     apart**, a guided target the run records as its largest gap; readers tolerate 15 s
     (`first-refusal-plan.md` §8.2, amended by RFC-9 in session 100). Each publish is `refreshItemOperation`'s path,
     unchanged:
     - it refuses a thread with unpublished edits, which is skipped and counted;
     - its note is generated, e.g. "Quotes refreshed: 3" (no flag state in any public note: #121 as confirmed, session 94), carrying
       `"generated": true`.
  5. **Record** the run: counts, model calls, flags, skips and errors (`quote_refresh_runs`).
- **Eager means:** every refreshable quote is re-baked, flagged or not (§4.2 asks whether a
  flagged one should first pin the outgoing version).

### 3.3 Settings

All in a new **Housekeeping** card:
- `quote_refresh` (auto/manual) and the frequency;
- *N* per run;
- **the model**: the changelog model (`ai_model_changelog`) by default, as Venkat asked;
- the flag threshold label (§4.1).

The **machine burst threshold** (15 s; `first-refusal-plan.md` §8.6) sits in the Reading
card, not here.

### 3.4 Bounds

- **Model calls** go under the node's AI budget, as Background 4b does. Over the budget,
  the run still re-bakes, and marks each unjudged change *not judged*. Those are flagged,
  since eager re-baking with no judgement is the case a person should see.
- **Mentions:** a refresh re-sends one mention per remote origin whose quoted version
  changed (§15.2). Receivers limit at 60 per hour per source host (#28). The run caps
  re-sends per origin per run below that, and defers the rest of that origin's threads
  to the next run.
- **Feed entries:** one per refreshed thread (§7, no quiet publish). Same `content_hash`,
  so studio readers fold the run and climb it zero, and plain RSS readers see N entries.
  N is bounded per run.

## 4. The materiality judgement

### 4.1 One decision call per changed quote

The quoted text is fetched text, so it goes to a **decision model with a fixed label set,
never a text model** (§14, Fable session 61). The worst an injected instruction can do is
mislabel one quote, and the owner sees it.

- **Input:**
  - the quote as baked (old) and as it would bake now (new): plain text, capped;
  - the paragraph of the owner's thread around the quote: what the owner said about it.
- **Labels:**
  - `same-meaning`: wording, typos, formatting, added detail that does not touch what the
    thread relies on;
  - `meaning-changed`: the quoted claim is qualified, weakened, strengthened or changed in
    scope;
  - `reversed`: the source now says something the thread's paragraph would contradict, or
    retracts it.
- **Flag** on `meaning-changed` or `reversed` (a setting: flag only `reversed`), on *not
  judged*, and on a model error.
- **Cost:** only quotes that changed beyond near-same call the model. On venkateshrao's
  data most version events are small (`first-refusal-plan.md` §1), so most runs make few
  or no calls. Each call is one short decision prompt on the changelog model, under the
  existing budget instrumentation.

### 4.2 What a flag means, and the one choice for Venkat

A flag is advice, not a hold. The thread is already re-baked. A re-bake from an
**unpinned** source cannot be undone by republishing, because a republish always bakes
the current version (§10.2), and `![[id@vN]]` is reserved, not built. The old wording
survives only in the thread's previous version, which is unpinned and therefore not
served. **Options for a flagged re-bake:**
- **(a) Re-bake and flag** (eager, as asked). The owner can respond by editing the thread
  or removing the quote; the old quote text stays visible on the Updates page from the
  run's record.
- **(b) Pin the thread's outgoing version before re-baking a flagged quote.** The quote
  as the owner chose it stays citable forever. That costs a pin, which is an irrevocable
  hosting promise (§8), and pins are significance signals (#19).
- **(c) Hold flagged quotes** and re-bake the rest. That is not eager, and it is what #38
  recommended.

Recommended: **(a)**, with the run record keeping the old and new quote text for the
flag list. (b) as a setting, off by default.

## 5. The new Updates page

Mostly statistics, then the flag list:

- **Now:** quotes stale by status (refreshable, behind, passage-missing, unresolvable,
  retained), threads affected, oldest stale quote, the next run's time. One query (§3.1).
- **Runs:** the last 30 runs (threads re-baked, quotes re-baked, model calls, flags, skipped
  for unpublished edits, mentions sent or deferred, errors), plus a 30-day sparkline of
  re-bakes and flags.
- **Flagged, for a second look:** each with the thread, the source, the label, old and new
  quote text side by side (changed words marked), and the paragraph it sits in.
  - **Fine:** dismisses the flag.
  - **Open the thread:** edit, or remove the quote.
  - **Pin the previous version:** available while the run's record says the outgoing
    version was not pinned; it is (b), applied after the fact.
- **Needs you:** quotes that cannot be re-baked (passage-missing, unresolvable). They are
  not flags, but they break the thread's next publish, so each says why and links the
  thread.
- **Run now** and the settings link. **No per-thread "refresh" buttons as the main
  interface.** The thread page keeps its refresh for one-off use.

## 6. Build order (studio, oracle-first per `AGENTS.md`)

0. **Confirm the failure** (§2) under `wrangler tail`. Measure the studio's own publish
   gaps from D1 for `first-refusal-plan.md` §8.2 at the same time.
1. **`quote_edges`, its migration and backfill.** Oracle: for any history of publishes,
   imports and withdrawals, the index's stale set equals `threadFreshness`'s, thread by
   thread. Red first.
2. **The statistics query and the new page** (stats, needs-you; the flag list empty). This
   alone fixes the tab. It can ship as a patch release ahead of the daemon.
3. **The daemon without the model:**
   - every change is treated as *not judged* and flagged;
   - the run record, the train's largest gap, recorded, not asserted (RFC-9 tier 2);
   - bounds and settings;
   - e2e: a run re-bakes, the feed shows the train, and a subscriber node backgrounds it.
4. **The judgement:** the decision call, the labels, the budget path, the flag list with
   old and new text. A fixture provider in tests, and a live check on venkateshrao with
   the real model.
5. **Option (b),** if Venkat wants it.
6. **Roll out:** venkateshrao first in `manual` with Run now pressed once (see the first
   run's size and flags before it runs daily), then `auto`; then PI and blyg.blygger.org.

**Size:** about 8 points (plus Update all and the flags API, §8, about 2 more) across two releases (steps 1–2 a patch; 3–4 a minor). Two
migrations: `quote_edges`, and `quote_refresh_runs` with its flags.

## 7. Questions for Venkat

1. **#38 (§1):** is the owner's default-on setting the "decision" #38 asks for, with
   disclosure by generated note and the Updates page?
2. **Flagged re-bakes (§4.2):** (a) re-bake and flag; (b) also pin the outgoing version
   first (as a setting); or (c) hold flagged ones?
3. **Default on for other operators' nodes on upgrade?** On a node that upgrades, the first
   run may re-bake hundreds of threads and send mentions to other blygs. Proposed: `auto`
   for new installs. On upgrade, the what's-new step shows the backlog size and asks the
   owner to turn it on.
4. **Order:** most stale quotes, then most recent, as proposed, or the pace-layered order
   (what sits highest gets refreshed first)?

## 8. Venkat's answers and the revised design (session 93, second round)

### 8.1 Flags: (a), and what a flag is for

**Re-bake and flag.** A flag is not an apology for the re-bake. It invites the owner, or
an author agent the owner delegates to, to **rewrite the owned text** so it fits the new
quote. Venkat's example: the source's whole sense changed, so the owner keeps the latest
version and adds "I no longer agree with this article, but my comments still stand with
respect to the previous version." So each flag on the Updates page carries:
- old and new quote text, and the owner's paragraph around it;
- **the source's pinned versions, if any,** each with its pinned page (#24,
  `t/{id}/v{n}/`) and a copy button for a markdown link. The owner can cite the version
  they answered. Quoting a pinned version by directive (`![[id@vN]]`) is still reserved,
  not built (#9), so a citation is a link for now;
- **Open the thread** (the editor) and **Fine** (dismiss).

**Agents.** The flag list is an owner API resource, `GET /api/quote-flags` and
`POST /api/quote-flags/{id}/dismiss`, under the existing owner scopes. An author agent
on a token can read the flags, draft the rewrite into the thread's working copy
(`owner:draft`), and leave publishing to the owner or to its own `owner:publish` scope.
That is a client-contract addition (OpenAPI), not a wire construct.

### 8.2 How fast quotes go stale (measured)

Script: [`analysis/burst-study/stale_rate.py`](../analysis/burst-study/stale_rate.py). Public
files only, 2026-12-05. Each live thread's `transclusions[]` is compared against the target
document's `version`, and the first newer version's changelog `at` dates when that quote
went stale.

| Node | Threads | Quotes (remote) | Stale now | Going stale per day (30 d / 90 d) | Busiest day, 30 d |
|---|---|---|---|---|---|
| venkateshrao | 329 | 222 (198) | **27** | **0.3 / 0.3** | 3 |
| protocol-institute | 32 | 35 (10) | 2 | 0 / 0 | 0 |
| blyg.blygger.org | 84 | 5 (2) | 0 | 0 / 0 | 0 |

- **A lower bound:**
  - a quote already refreshed no longer shows when it went stale;
  - 3 of venkateshrao's 209 targets were unreadable.

  Even doubled, the incoming rate is under one quote a day.
- **The backlog is small:** 27 quotes on the biggest node. The tab fails because of the
  scan (§2), not the backlog. 27 quotes sit in at most 27 threads, so one run of 25
  re-bakes nearly clears it and a second run finishes.

### 8.3 Run settings: two dropdowns

In the Housekeeping card:

| Setting | Values | Default |
|---|---|---|
| **How often** | Manual only · Every hour · Every 6 hours · **Daily** · Weekly | Daily (07:00 node time) |
| **Re-bakes per run** (threads) | 10 · **25** · 50 · 100 · 250 | 25 |

- **Why the defaults:** 25 a day is about 80 times venkateshrao's measured incoming rate and
  8 times its busiest day, so it catches up within days from any likely backlog without
  republishing hundreds of threads in one go. Help text says so in a line: "About 0.3
  quotes a day go stale on a blyg of 330 threads; 25 re-bakes a day keeps up with that and
  clears a backlog of a few hundred within two weeks."
- **The help text's numbers are regenerated** from each node's own statistics once the
  daemon has run a month: the Updates page shows the node's own incoming rate.
- **250 is the top,** so a single run stays within D1's per-invocation cap and the mention
  bound (§3.4). Larger loads go through Update all.

### 8.4 Update all, and one at a time

Like an app store's "update all" beside each app's own button:
- **Update all** on the Updates page queues every stale thread. The queue drains in
  batches of the per-run size on the minute cron (already scheduled), each batch one train
  under the 2 s constraint. Mentions above the per-origin cap defer to later batches. The
  page shows progress (done, left, flags so far) and a Stop button.
- **Update** on each row of the stale list (a new section, "Stale now", listing threads
  with their stale quotes) re-bakes that thread at once. It uses the same path as the
  daemon, judgement and flag included.
- The thread page's own refresh stays, and also runs the judgement.

### 8.5 Order within a run (confirmed by Venkat, session 93)

**Oldest stale first:** the quote that has waited longest goes next, so a run never starves
a quote behind newer ones. Ties go to the thread with more stale quotes. This replaces §3.2's
"most stale quotes, then most recent" (Venkat did not choose; with a backlog this small, the
order matters only after Update all is pressed on a large blyg, and oldest-first is the
order an owner would predict).

### 8.6 Ruled (Venkat, session 93): decision #121

- **Q1:** yes. The owner's default-on setting is the decision #38 asks for. This is not a
  human-governed process: the owner, or an author agent with a standing prompt, reacts to
  flags. Asking before each re-bake is a possible later refinement, not this design.
  Recorded as **#121** (Fable review pending).
- **Q3:** `auto` for new installs; on upgrade, the what's-new step shows the node's backlog
  and asks once.

### 8.6a Fable's review of #121 (session 94, 2026-12-06)

Confirmed (reasoning `v0.4-plan.md` §33.1), with one amendment and two conditions:

- **The public note carries no flag state.** A refresh's changelog note says what happened on the wire ("Quotes refreshed: 3"); flag counts, labels and judgements stay in the studio.
- **A new install names the default at setup:** the setup flow lists quote refresh among the defaults it turned on.
- **An agent's rewrite in answer to a flag is generation,** disclosed as a generated span (§5.7, #67's token rule).

On a multi-author origin the standing decision is the origin owner's (#36); flags go to the item's author once there is a roster (`multi-author-plan.md`). Step 3, the daemon, is unblocked.

### 8.7 When the source is unavailable (Venkat, session 93)

The daemon never forces a republish that would fail or would drop words. The thread keeps
the snapshot it baked: snapshot independence (§10.4) means its published bytes stay
correct, whatever happened at the source. Each case gets a status, a place on the page, and
a rule:

| Case | Detected by | What the daemon does | Shown as |
|---|---|---|---|
| **Withdrawn, a pinned version retained** (`retained`) | the import's tombstone plus a pin | re-bakes to the retained pin, as publish does today; always flagged ("source withdrawn") | flag |
| **Withdrawn, nothing pinned** or **gone from the origin** (`unresolvable`) | resolution fails | does not re-bake; a republish would be a publish error (§10.2, #26) | needs you: "source gone" |
| **Passage no longer in the newer version** (`passage-missing`) | the selector check | does not re-bake | needs you: "quoted passage removed" |
| **Origin unreachable** (DNS, 5xx, timeout) | the origin probe fails | nothing; retries next run; the quote is "unknown", not stale | after 7 days of failed probes: needs you, "source unreachable since …" |
| **Origin moved** (#88: a permanent manifest redirect) | the probe follows the redirect | nothing until the subscription follows the move | needs you: "source moved; follow it in Subscriptions" |

**A thread with one blocked quote cannot be republished at all,** so its other stale quotes
wait too. The daemon skips it as a whole and lists it once, under needs you, naming the
blocking quote and the others waiting behind it. The owner (or the agent) fixes it by
editing the thread:
- remove the quote;
- replace it with a link to a pinned version (#24);
- or keep the text as an ordinary blockquote, the plain-web register #57 uses for flattened
  quotes.

A one-click "keep as plain quote" action is a candidate for a later release.

Withdrawals and gone sources also matter when nothing is stale. The statistics count every
quote whose source is gone, so the owner sees "4 quotes point at sources that no longer
exist", not only staleness.

## 9. Session 95: the build as agreed, blockers as editorial work, and the agent

Venkat, session 95 (2026-12-07). Where §9 differs from §3–§8, §9 holds.

### 9.1 What changed from the plan

- **No `quote_edges` table.** PR 219 (0.76.1) found candidates with one `json_each` query
  over the stored `transclusions`, and `threadFreshness` stays the authority. Steps 1–2 are
  done without the migration §3.1 proposed.
- **Order (replaces §8.5):** the thread whose live version was published longest ago goes
  first. The studio keeps no time at which an *imported* quote went stale (`imported_items`
  holds only the current version, and its `observed_at` moves with each one), so
  oldest-stale-first is not computable. With the measured backlog (27 quotes) the order
  matters little. (Venkat chose this over a `quote_stale_seen` table.)
- **One release:** steps 3 and 4 ship as one minor (0.78.0), batched with multi-author M1
  (stored bylines) in the same push. Update all and per-row Update (§8.4) follow in a
  later PR.

### 9.2 Blockers are editorial, not errors

A blocked quote is the author's decision to make, not a software failure:
- **Presentation:** an editorial colour (amber), never the red failure box. A Refresh
  pressed on a blocked thread explains the block instead of failing.
- **Classes:** every blocking quote has exactly one class, shown as a chip on its row on the
  Updates list so the list can be scanned:
  - **source withdrawn** (own or imported, nothing pinned);
  - **source gone** (no longer held or resolvable);
  - **quoted passage removed** (`passage-missing`);
  - **ambiguous source** (the id is imported from more than one origin).

  Unreachable and moved origins (§8.7) join as classes when the daemon probes them.

### 9.3 Standard actions, in bulk

Each class offers the same three actions:
- **(a) Withdraw the thread.** Never in bulk: withdrawal is permanent, and one dead quote
  should not take a thread down by accident. One thread at a time, with a confirm step.
- **(b) Republish with a standard notice.** The blocked directive, and any attached partial
  blockquote, is replaced by a fixed line per class, e.g. *"A quotation from [source] stood
  here; the source was withdrawn on 2026-12-01."* (linked to the source's page where one is
  known). **The quoted words are dropped.** Keeping them as a plain blockquote would be the
  first place withdrawal failed to roll to null, which #26 deferred as an open thread, so
  that variant is Fable's; §8.7's "keep as plain quote" candidate waits on it. The notice
  is studio-written text, so it is disclosed as a generated span (§8.6a, #125). Ruled by
  Opus under #58 (no reader change, nothing new on the wire, #26 and §10.2 cited);
  **Fable review pending.** Bulk allowed.
- **(c) Mark for editing.** The thread goes on the editing backlog for the owner or an
  agent delegate to rewrite intelligently later. Bulk allowed. **The daemon's default:**
  each run puts newly blocked threads on the backlog by itself. It never publishes or
  withdraws a blocked thread.

### 9.4 One editorial queue

Refresh flags (§4, §8.1) and blocked marks are one backlog with two kinds of entry:
`GET /api/editorial-queue` and dismiss. An entry for a blocked thread closes when the
thread republishes with no blocker, when it is withdrawn, or on dismissal; a flag closes on
dismissal. Replaces §8.1's `/api/quote-flags` names.

### 9.5 The agent delegate

Venkat expects most of this work to be done by an agent with its own token, name and
byline, among other editorial tasks.
- **Now:** a token with `owner:read` and `owner:draft`, plus a new narrow scope,
  **`owner:editorial`** (read and dismiss the editorial queue), so the agent never needs
  `owner:manage`. The agent drafts rewrites into working copies and the owner publishes
  them (in bulk if wanted). `owner:publish` would let it republish itself, but it also
  allows withdraw and pin, which agents should not hold by default
  (`multi-author-plan.md` §4). Splitting it belongs to the deferred permissions work.
- **Its own name and byline:** multi-author M5 (agent people, `operator` and `model`),
  after M2–M4. The agent's byline goes on items it authors; its rewrites of the owner's
  threads keep the owner's byline (tn-3 §4's house editing) and disclose its words as
  generated spans.

### 9.6 Laws for the oracle (approved session 95)

1. **Picks:** a run republishes exactly the first N eligible threads in §9.1's order and
   nothing else (eligible: refreshable, no unpublished edits, no blocker).
2. **Same as a manual refresh:** each republished thread equals what Refresh would
   publish (version, `content_hash`), with the note "Quotes refreshed: k",
   `generated: true`, no flag state.
3. **Never forced:** no run republishes a thread with unpublished edits or a blocker; each
   is recorded once as skipped, with the blocking quote named.
4. **The record is the truth:** a run's counts equal what happened.
5. **Flags:** every quote a run changes leaves exactly one open flag holding the old and
   new text; no flag without a re-bake; dismiss closes it. Step 3 marks each *not judged*.
6. **Bounds:** per-origin mentions per run stay under the cap, and the excess defers;
   the run records its largest gap between publishes (a guided target since RFC-9,
   not a law).
7. **When it runs:** a run starts exactly when the setting and clock say it is due;
   manual mode only on Run now.
8. **Classes:** every blocking quote has exactly one class, and the list shows it.
9. **Notice:** action (b) replaces exactly the blocked directives (with attached partial
   blockquotes) by the class's notice, changes no other byte of the working copy, and
   the republish succeeds.
10. **Backlog:** marking creates exactly one open entry per thread; it closes on a
    blocker-free republish, withdrawal or dismissal.
11. **Bulk:** a bulk action on a set equals the single action applied to each.

### 9.7 Settled during the build (session 95)

- **Retained pins are re-baked** (Venkat, "agreed"): a quote whose source was withdrawn
  with an older pin retained counts as a re-baked quote, as §8.7 says. It is counted
  in "Quotes refreshed: k", against the mention cap (its republish re-sends the
  mention), and flagged. The manual Refresh button does the same. Found by the gap
  check: a republish re-resolves every quote, so a retained quote moved anyway, and
  its mention escaped the cap.
- **`owner:editorial`** is a new scope (read and dismiss the queue, mark for
  editing). It touches the auth model, so Kyle reviews it in the PR.
- **Every 6 hours** means 01:00, 07:00, 13:00 and 19:00 in the owner's timezone,
  aligned to the daily run's hour.
- **Notice wording**, one sentence per class: "A quotation from [source] stood
  here; …" — "the source was withdrawn on D", "the source is no longer available",
  "the quoted passage was later removed from its source", "its source can no longer
  be told apart from another". The source is "an earlier post here" (linked) for an
  own item, the subscription's title (linked to the item's page) for an import, or
  the origin's host when nothing is held.
- **Mention cap:** 20 per origin per run (receivers allow 60 an hour, #28).
- **Upgrade default:** an upgraded node is `manual` until the owner chooses, and the
  0.78.0 what's-new walk-through offers the setting; new installs get `daily` from
  the setup walk-through, which lists it among what it turned on (§8.6a).
