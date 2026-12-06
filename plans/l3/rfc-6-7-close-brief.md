# RFC-6 and RFC-7 at the close: what the comment period produced

**Brief for Fable · 2026-12-05 · Opus 5.5 (session 93 sub-agent) · status: for Fable
review; not ruled.** Both comment periods closed on 2026-11-28. By Venkat's ruling in
session 90, revising the RFCs waits until private posts are robust and better CI for
complex features exists. This brief prepares that review. It changes no RFC text and rules
nothing.

**Venkat's answers (session 93, 2026-12-05), recorded before the Fable round:**
- **Payments (C):** the budget is for non-public (sealed) items only; that is reading (a),
  which RFC-7 already covers. Paying for public reading "is really just patronage side
  channels that are no business of the protocol's. Implementers can add additional
  mechanisms for that around the protocol." Reading (b) is out of scope: no manifest key,
  no RFC-7 text beyond, at most, saying so.
- **Promotion (#90 and the hold):** "it's okay to promote unbuilt things to technical
  notes. Nobody has built a comment system either." Promote at the close as *unbuilt*
  notes; the session-90 hold governs the build, not the promotion.

Questions 5 and 8 below are answered by these; Fable rules the rest and the wording.

Read with it: [`docs/rfcs/rfc-6-sealed-content.md`](../../docs/rfcs/rfc-6-sealed-content.md)
(v2, with the #106 table at the head of section 9),
[`docs/rfcs/rfc-7-payments.md`](../../docs/rfcs/rfc-7-payments.md) (v2),
[`r8-probe.md`](r8-probe.md) (the probe, findings 1 to 7), and `docs/v0.5-plan.md` §13
(the reasoning behind #106 (Fable's RFC edits)).

## 1. Where I looked

| Place | What was checked | Found |
|---|---|---|
| blygger-spec#34 (RFC-6 comments) | issue and all comments | 1 comment (Allethrin) |
| blygger-spec#35 (RFC-7 comments) | issue and all comments | **0 comments**, confirmed |
| Issues and PRs in all four repos (`blygger-spec`, `blygger-studio`, `blygger-org`, `blygger-com`), updated since 2026-11-14 | `gh search` for RFC-6, RFC-7, "RFC 6", "RFC 7", sealed, paywall, payment(s), permissions, encryption, lock, keys, private, x402, 402, subscriber | Nothing new about either RFC. Hits were the two comment issues and unrelated issues: `blygger-org#6`, `blygger-spec#6`, `studio#163`, `studio#153` and Renovate dashboards. A grep of the bodies and comments of the three plausible ones found no mention of the RFCs. |
| GitHub Discussions | Enabled only on `blygger-spec`. GraphQL listing checked. | No discussions at all |
| blyg.blygger.org, RFC-6 item `194zwhh5036j2fxxk5b2hw3m81` | the public page's Responses section | 1 verified response (PAtwater, stub) |
| blyg.blygger.org, RFC-7 item `2wcgk0vrwm3wknmdnxtrdh2ecd` | public page | **No Responses section, so no verified responses** |
| blyg.blygger.org, explainer `6em279j4r93c6t3tbc3dkpn05b` | public page | 1 verified response (Venkat's own quote post) |
| Responses to the responses | public pages of the two responses | Venkat stubbed PAtwater's item |

**Limits.** A responses list shows only verified mentions, so a response that never sent a
mention, or failed verification, would not appear. I did not log in and posted nothing
anywhere.

## 2. Inventory

| # | Source | Author | Date | RFC | Addresses |
|---|---|---|---|---|---|
| A | [blygger-spec#34 comment](https://github.com/blygger/blygger-spec/issues/34#issuecomment-7241211915) | `Allethrin` (Ben Mayhew; runs the blyg-atlas reader; association: none) | 2026-11-28 | RFC-6 | Item 14 (generation across a boundary), section 5 and item 15 (lapse), section 3.7 and item 6 (references in sealed text). It also answers Venkat's "who plans to use this". |
| B | [blyg.pioneeringspirit.xyz/t/7cz6jszz91z5cvj7v0fq238eb8/](https://blyg.pioneeringspirit.xyz/t/7cz6jszz91z5cvj7v0fq238eb8/) | PAtwater | 2026-11-23 | RFC-6 and RFC-7 | A stub of RFC-6 v2 that partially quotes section 1 (the use case). It proposes RFC-6 + RFC-7 as a Substack alternative. |
| C | [venkateshrao.com/blyg/t/2a35qt35fwh21tek29g4atsvx2/](https://venkateshrao.com/blyg/t/2a35qt35fwh21tek29g4atsvx2/) | Venkatesh Rao | 2026-11-23 | RFC-7 | A stub of B. It states the owner's lean: agent-delegated p2p micropayments, and a capped budget split by reading. |
| D | [venkateshrao.com/blyg/t/5t11m4evgwnty249azfm14mymx/](https://venkateshrao.com/blyg/t/5t11m4evgwnty249azfm14mymx/) | Venkatesh Rao | 2026-11-15 | both | A quote of the explainer as an announcement ("now is the time to speak up"). It is promotion, not a comment, and has no substantive point. |

Nobody answered either RFC's questions for implementers (RFC-6 section 10, RFC-7 section 11)
directly. A gives one partial answer: no immediate plans, and a possible later use case. In
substance, the period produced **one outside technical comment, with three points (A1 to
A3), one use-case comment (B) and one owner reply (C)**.

A was "drafted with Claude (Fable 5.2), which read both RFCs in full", and its author
reviewed it. That makes it a Fable-drafted outside comment, so the review should weigh it
on its merits like any other. Its quotations match the v2 text exactly.

The "Venkat's question about who plans to use this" that A answers was not found in either
issue or on the blyg pages I checked. It was probably asked elsewhere, and it does not
affect the substance.

## 3. The points

### A1. "Narrowest lock among its sources" is undefined for unrelated locks (RFC-6 item 14)

**The comment.** "So when a generation draws on one source under lock X and another under
lock Y, and neither audience contains the other, there is no narrowest lock. Sealing under
either one shows the other source's words to people who could not read them." Suggested
default: "compose by AND, using the nesting section 3.5 already has (the output sealed
under X inside Y), or refuse and ask the author." Proposed test: "two sources under
unrelated locks, and no reader holding only one of the keys can open the output."

**RFC text.** Item 14: "a generator's output from a sealed source is sealed under the
narrowest lock among its sources unless the author says otherwise". Section 3.5: "'More
restrictive' is the author's intent, not something the protocol checks: locks are
independent." #106 table: item 14 "Ruled as proposed (client policy)"; its test is "none;
revisit if two clients disagree".

**Analysis. A genuine gap.** The recommendation depends on an ordering that the RFC
itself says does not exist. Any lock-to-lock grant can make two audiences overlap without
either containing the other. A client following item 14 as written has to pick one lock,
and either pick leaks. The fix needs no new construct:

- The general case is one layer per sealed source, nested (AND), and each layer carries
  that source's own wraps (OR). Section 3.5 already names both forms ("OR within an entry
  and by AND through nesting"). This is stricter than "narrowest", and it reduces to
  "narrowest" when an author knows one audience contains another and says so.
- The generating author can always build it. Wrapping is symmetric, so anyone who holds a
  lock key can seal under that lock (section 4, "Where the centralisation lives"). The
  author read both sources, so it holds a key for each.
- If the author holds only one of a source's OR-locks, it can wrap only under that one.
  That narrows the audience, which is the safe direction.
- The cost is about 700 bytes per layer (R8 finding 4), and each inner layer needs a cover
  that does not leak the outer source's words.
- The studio build plan has the same question open (`sealed-content-build-plan.md` §5
  item 3: "output is sealed under the same locks by default, or refused?").

**Proposed disposition: accept with change.** Item 14's default becomes "under every
sealed source's locks: one nested layer per source, each carrying that source's wraps,
unless the author says otherwise". "Refuse and ask the author" stays a permitted client
choice. Adopt A's test as item 14's test, in place of "none".

**Four-question test.**

1. No: nothing a reader does changes.
2. No: nothing on the wire changes.
3. Yes: it narrows a recommendation that #106 (Fable's RFC edits) ruled.
4. Yes: section 3.5's AND and OR settle it.

Low blast radius, but Fable-tier because of question 3, and the close is Fable's anyway
(#90).

### A2. Lapse drops decrypted copies but not what was built from them (RFC-6 section 5, item 15)

**The comment.** "A reader that indexes, embeds, summarises, or keeps agent memory holds
derivatives of the plaintext after the copy is gone: a search index, vectors, a summary, a
cluster label. The RFC doesn't say whether those are in scope." The same gap exists for
withdrawal in spec §13.4, and "sealing makes it matter more, because the derivative may be
the only place the sealed words survive." Suggested client guidance: "a reader that derives
from sealed plaintext keeps that provenance, or keeps the derivative no longer than the
key." A's own reader keys every embedding and cluster membership to origin, id and version.

**RFC text.** Section 5: "A conforming reader that finds a lapse notice at a grant path it
used SHOULD drop the key and the decrypted copies it opened with it, as it drops withdrawn
content (§13.4)." Spec 0.4 §13.4: a reader "SHOULD delete its stored copy". #106: item 15
"Ruled as proposed: SHOULD, cooperation, said as such".

**Analysis. A genuine gap, in wording more than design.**

- The purpose of lapse, as RFC-7 section 5 puts it, is that "conforming readers drop".
  That purpose fails if a summary or agent memory keeps the words. "Decrypted copies"
  reads naturally as stored plaintext only.
- The line is not obvious. An embedding is not text, but embeddings can be partly
  inverted, and a cluster label computed over many items mixes sealed and public inputs.
- The workable rule is the one A proposes: anything computed from the sealed plaintext is
  in scope. Since deleting part of an aggregate is hard, guidance should allow either
  rebuilding without the lapsed input or keeping per-source provenance so the derivative
  can be dropped.
- Two boundaries need stating. (a) Lapse does not reach what the reader **published** from
  the plaintext. That is item 14's territory, and nothing recalls a publication (section
  5, "Revocation"). (b) Holding mode, where a home writes no lapse notice for past epochs,
  is unaffected.
- A's point about §13.4 is right too. Withdrawal has the same hole today, at Level 2. But
  changing §13.4 is a 0.4 matter, so it should be filed separately and not decided inside
  RFC-6.

**Proposed disposition: accept with change.**

- Section 5 says "decrypted copies and anything derived from them that could reproduce or
  reveal the sealed words (indexes, embeddings, summaries, agent memory)", still a SHOULD
  and still cooperation.
- Section 4 or 5 gains A's client guidance (provenance, or a lifetime no longer than the
  key).
- The §13.4 question goes to the 0.4 queue (or to the book's retention chapter) as its
  own item.

**Four-question test.**

1. Yes, arguably: it widens what a conforming reader SHOULD do on lapse. No 0.5 reader
   exists, so nobody actually has to change.
2. No.
3. Yes: it reinterprets the item 15 ruling of #106 (Fable's RFC edits), and its
   §13.4 half would reinterpret #18(c) and §13.4.
4. —

**Fable-tier.**

### A3. "Clear for a wholly sealed item" does not fit link collections (RFC-6 section 3.7, item 6)

**The comment.** "For a reading list, a curated set, or any item whose content is mostly
its references, the references are the content. Sealed with clear `links[]`, it publishes
its whole membership and seals only the title." It asks that "the client recommendation
name this case: inside when the references are the substance of the item." The motivating
case: sharing "marks (named/annotated/tagged sets of items from my reader …) with a smaller
group, such as PI people."

**RFC text.** Section 3.7 row: "A reference made only inside sealed text | the publisher's
choice, per reference: clear, or inside the plaintext (Fable, at the edit) | … Recommended
to clients: inside for a span, clear for a wholly sealed item". #106 and v0.5-plan §13.2
justify "clear" for a sealed item from #44's reasoning: "using someone's words without
telling them should not be the silent path".

**Analysis. A genuine gap in the recommendation. The wire rule is untouched.**

- The #44 argument concerns **words carried**: transclusions and generation sources, which
  are the relations that move a target's words. A reading list is made of links, which
  #79 classes as notices that carry no words. So the argument for "clear" is weakest
  exactly where A's case sits, while the cost of "clear" (publishing the whole membership)
  is greatest there.
- A sharper recommendation could split by what the reference does rather than by item
  size. For a wholly sealed item: references that carry the target's words (transclusion,
  source) clear; bare links inside when they are the item's substance. A's own wording
  ("inside when the references are the substance") is simpler, and a client can apply it.
- **Related, and outside RFC-6 as written.** A's "marks" match what DEVLOG session 83
  ruled for named notebooks: "a notebook shared with a group is a hopper whose visibility
  is a group" (RFC-6 Phase 3). A hopper is not an item, so RFC-6 does not seal it. Its
  membership belongs to the list (#86), and a group-visible hopper must not have a public
  hopper feed. A sealed reading-list item is the wire-level form of the same thing.
  Fable may want to say which of the two the protocol recommends for "share a set with a
  group".

**Proposed disposition: accept with change.** Name the case in item 6's recommendation:
inside when the references are the substance of the item. Optionally, split the
recommendation by relation as above. Note the hopper question as a build-plan item, not
an RFC change.

**Four-question test.**

1. No.
2. No.
3. Yes: it amends a recommendation that #106 (Fable's RFC edits) ruled.
4. Yes: #79's notice/response split supports it.

Fable-tier because of question 3, but low stakes.

### B. A Substack alternative (RFC-6 section 1, RFC-7)

**The comment.** "RFC-6 also seems like a nice synergy with RFC-7 as the rails for an
alternative to substack? Enable private sharing that's only available to folks with a key,
ie people that are paid subscribers."

**Analysis.** This is support for the design's intended use, not a gap. It is outside
evidence for RFC-7 assumption 8 ("Subscriptions are a main relation"), and the lock's door
plus epochs already deliver it (RFC-7 section 5).

**Proposed disposition:** no change. Record it in the note's "Comments received". Not
Fable-tier: there is nothing to rule.

### C. The owner's lean: agent-delegated micropayments, and a budget split by reading (RFC-7)

**The reply.** "I'm thinking the default mode for blyg payments might be agent-delegated
p2p micropayments using x402/MPP as a starting point. I don't like tipping models but
something like a capped automated flow ('give blygs I read a share of my monthly $50
budget in the following proportions')". Also: "I think the substack model is on the verge
of collapse."

**RFC text.** RFC-7 Summary: "Payment supervenes on permission. A payment is one more
ground on which a lock's home grants a key." Section 10: "not on the wire, ever: a price,
a currency, a rail …". Assumptions 1 and 2 (agent-first; "People set policy, not
purchases").

**Analysis. Two readings, and they differ.**

- **(a) The budget buys keys** to sealed content, allocated by reading. RFC-7 covers this
  already. The cap and the proportions are the person's spending policy (section 8, "set
  by a person … the delegate cannot raise them"), which is client territory. Agent-first
  x402/MPP is assumption 1 and the door (section 3).
- **(b) The budget pays blygs the person reads, sealed or not.** This is not covered.
  RFC-7 has no path for paying where there is no lock, because payment only ever earns a
  key. An agent paying a blyg for public reading needs somewhere to send money:
  - HTML `rel="payment"` on the blyg's pages already exists (IANA-registered, and RFC-7
    section 3 uses it for people). It is presentation, not wire, so it needs no ruling.
  - A manifest key would be new wire, and it would sit uneasily with section 10's "no rail
    in any protocol document" unless it named only a URL.
  - Structurally, (b) is patronage. The objection Venkat states is to tipping as a
    per-item gesture, not to paying for public reading.
- C is the owner's own position, written during the period, so Fable should read it as
  direction from Venkat to confirm with him, not as an outside comment.

**Venkat's answer (session 93): reading (a) only; (b) is out of scope** (see the head of
this brief). The options below are kept for the record.

**Proposed disposition (superseded): needs a ruling with Venkat.** Either (i) record (b) in RFC-7
section 9 as "disclosed, not designed: payment not tied to access", with `rel="payment"`
named as the existing hook, or (ii) open it as a direction of its own after the close.
Reading (a) needs no change.

**Four-question test.** Reading (a): all no. Reading (b) with a manifest key: question 2
is yes, and it touches #104's "payment supervenes on permission". **Fable-tier.**

## 4. #106's open items, and what bears on them

| #106 (Fable's RFC edits) left open | Waiting on | What arrived |
|---|---|---|
| Suite (item 3) | R8 | **R8 ran** (finding 1). It works without flags in Node, Chromium, WebKit, workerd and Python. WebCrypto has no HPKE; a 40-line composition interoperates with OpenSSL's. Go and Firefox were not run. No comment bears on it. |
| Padding buckets (item 4) | R8 | R8 finding 4: keep the 256-byte floor. Above it, powers of two cost up to 2.7×. The alternatives are Padmé or 4 KiB steps. No comment bears on it. |
| The proof's exact bytes (item 28) | R8 | R8 findings 3 and 6. The proof works once the encodings are fixed. **Finding 3 is a gap in the text**: bare `‖` is ambiguous (`lock ‖ epoch`), and the epoch encoding, wrap-key layout, base32 alphabet, HKDF lengths, `at` format and HPKE `info` are all unstated. No comment bears on it. |
| `about`'s cap (item 18) | implementers' answers | **None arrived.** |
| The pass (item 20; RFC-6 section 10 question 1, RFC-7 assumption 9) | implementers' answers | **None arrived.** B and C assume readers with blygs. |
| Terms (item 22; not split out before the close) | the close | No comment. |
| Commitment (item 2), ruled but "the probe confirms" | R8 | Confirmed: a real two-key AES-GCM ciphertext (salamander) is rejected by the commitment in every runtime (finding 2). |
| Item 14 (generation across a boundary), ruled | — | **A1 reopens it.** |
| Item 15 (lapse), ruled | — | **A2 reopens its scope.** |
| Item 6 (what stays clear), ruled with one change | — | **A3 refines its recommendation.** |

The comments touch none of the wire-shape items, which carry the most risk. The questions
that hung on implementers' answers stay without evidence.

## 5. Process facts for the close

- **#90 (an RFC becomes a note at its close) and Venkat's session-90 hold pull in
  opposite directions.** #90 calls a closed RFC that is neither open nor a note "an
  orphan state the genre does not have". The hold puts RFC-6 and RFC-7 in exactly that
  state. Issues #34 and #35 are still open. RFC-1 and RFC-2's issues were closed with
  pointers to their notes.
- **Note numbers.** tn-8 is taken (contributor guide) and tn-10 is reserved for RFC-5;
  tn-9 is the Common Fabric draft. RFC-6 section 12 still says RFC-5 is "to become tn-8",
  which the fable-brief flags for fixing at this close. A search of `docs/`, `plans/`,
  `CLAUDE.md`, `DEVLOG.md` and `ROADMAP.md` found no reservation for tn-11 or tn-12.
- **The book.** The fable-brief records Venkat's instruction for the spec-as-book work:
  "assume RFC-6 and RFC-7 pass largely unchanged". Nothing in the comments contradicts
  that. A1 to A3 are client-recommendation and reader-guidance changes, and C's reading
  (b) is the only point that could add wire.

## 6. Questions for Fable

1. **Item 14 (generation across a boundary).** Replace "narrowest lock among its sources"
   with "one nested layer per sealed source, each carrying that source's wraps, unless the
   author says otherwise", with "refuse and ask" as a permitted client choice, and adopt
   A1's test? Yes, or another default?
2. **Lapse scope (item 15).** Does "decrypted copies" include anything derived from the
   plaintext (indexes, embeddings, summaries, agent memory), with client guidance to keep
   provenance or keep derivatives no longer than the key? And does the same question for
   withdrawal (§13.4) go to the 0.4 queue as its own item, or wait for the book?
3. **Item 6's recommendation.** Add "inside when the references are the substance of the
   item"? Or split the recommendation by relation (word-carrying references clear in a
   sealed item, bare links inside when they are its substance)?
4. **Sharing a set with a group.** Is the protocol's answer a sealed reading-list item,
   with a group-visible hopper as studio presentation only (no public hopper feed)? Or
   does RFC-6 need to say something about hoppers?
5. *Answered by Venkat: out of scope; patronage is the implementers' business.* Fable
   only decides whether RFC-7 section 9 or 10 says so in a sentence. Original question:
   **Paying where nothing is sealed (C, reading (b)).** Record it in RFC-7 section 9 as
   disclosed-not-designed with HTML `rel="payment"` as the existing hook, or open it as a
   direction to rule with Venkat? Is a manifest payment URL ever acceptable under #104 and
   RFC-7 section 10?
6. **Items with no implementer evidence** (`about`'s cap, the pass, terms). Rule them now
   on the reasoning alone, or carry them into the note as open, with a test that names the
   evidence that would settle each?
7. **R8's findings.** Rule the suite (item 3) and confirm item 2. Choose the padding above
   256 bytes (powers of two, Padmé, or 4 KiB steps). Require fixed field encodings and the
   subject-bound HPKE `info` (finding 3), with Opus drafting that section from `seal.mjs`.
8. *Answered by Venkat: promote now as unbuilt notes.* Fable confirms the numbers
   (tn-11 and tn-12, unreserved) and the shape. Original question:
   **Promotion under #90 and the hold.** Promote RFC-6 and RFC-7 now as notes (a
   "Comments received" section, status *unbuilt*, the A1 to A3 revisions pending), or
   keep them as RFCs until the hold lifts and record why #90's orphan-state objection
   does not apply? Which numbers: tn-11 and tn-12?
9. **Terms (item 22).** Split it out at the close as a 0.4 revision, as section 9 allowed,
   or keep it in the RFC-6 note?
