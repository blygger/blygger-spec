# Writing brief — who writes the book, and how

**Written:** session 97 (2026-12-08), by Fable 5.2, at Venkat's request. He read the two
sample chapters (Pins, Withdrawal) and approved the style: "The style is fine, go with it."
He then ruled that **Opus or Sonnet does most of the writing**, with the task defined here.

This brief is for the session that writes. Read it, then
[`editorial-sheet.md`](editorial-sheet.md), then both sample chapters in
[`part-3/`](part-3/), then [`../spec-refactor-plan.md`](../spec-refactor-plan.md) §8 and §11.
The samples are the standard. When this brief and the editorial sheet disagree, the sheet
wins and the disagreement is reported.

## 1. Who does what

| Work | Who | Notes |
|---|---|---|
| Chapters of Parts II to VII | **Opus** writes | One chapter at a time, by the procedure in section 3 |
| Chapters that are mostly tables and carried-over rules (Manifest and index, The blogroll, Hopper feeds, Legacy RSS, Terms) | **Sonnet** may write, **Opus** reviews | Opus decides per chapter; a chapter with any merge, split or finding goes back to Opus |
| Clause-map rows, the section map (Annex D), the glossary, the index, examples moved to files, cross-reference checks | **Sonnet** | Mechanical; each is checkable by script |
| Part I, the doctrine | **Opus** drafts, **Fable** edits | The same route as an RFC. It has no rules, so the clause map cannot guard it, and it is the part the rest leans on |
| Findings (a rule found wrong, unclear or without a keyword) | **Fable** rules | The writer records and moves on. Nothing is fixed in the book |
| Review of each finished part | **Fable**, in batch | Reads the part and its clause map; returns edits or approves |
| Part VIII | Held | It waits on the first exercised Level 3 construct and on the session-90 hold |
| The read-through and the draft for comment | **Fable** with Venkat | After Parts I to VII are approved |

Venkat reads Part I and one chapter of his choosing before the draft goes to implementers
(plan §11, the reader test).

## 2. Before the first chapter

The working papers date from session 73, when 0.4 was at its sixteenth revision. It is now
at its twenty-seventh. These come first, and they are Opus's:

1. **Refresh the disposition.** Walk §17's revision history from the seventeenth revision
   to the latest. For each, add, move or reword the affected rows in
   [`disposition.md`](disposition.md), section and clause. State the new clause count.
2. **Confirm the clause register is rebuilt** on the current text (plan §10; ROADMAP row
   122's follow-ups). If it is not, rebuild it. The register is the baseline; a stale one
   makes the clause map meaningless.
3. **Recheck the two samples** against the refreshed disposition and fix their clause-map
   rows. Do not restyle them.
4. **Report** the three results in the devlog before writing anything.

## 3. Writing a chapter

For each chapter, in the order of section 5:

1. **Gather.** From `disposition.md`, list every 0.4 clause and passage assigned to the
   chapter. Read those passages in `protocol-v0.4.md` in full, with their reasons.
2. **Sort the reasons** using [`reasons-inventory.md`](reasons-inventory.md): a principle
   is cited by name in the chapter's "Leans on" line and at the rule; a one-off reason
   becomes a note; history, rejected designs and reference-client asides leave the book
   for the places the inventory names.
3. **Write the five movements** (editorial sheet §5): What it is, The shape, The rules,
   Notes, Elsewhere. "What it is" uses the cast ([`cast.md`](cast.md)) and no other
   characters. Extend the cast only by adding a step to `cast.md` first.
4. **Write each rule** as the sheet's §4 says: one actor, one keyword, one sentence where
   it can be, a new opaque id. Carry what the 0.4 clause requires. Do not carry its
   sentence.
5. **Map.** Add a row to [`clause-map.md`](clause-map.md) for every rule: its id, the 0.4
   clause or clauses it carries, the keyword, the subject. List every merge and split.
6. **Record findings** in [`findings.md`](findings.md): a requirement with no keyword, two
   clauses that disagree, a clause no chapter owns, a rule the writer thinks is wrong.
7. **Update** the chapter table in [`README.md`](README.md).

### What a writer must not do

- **Change a rule.** Same keyword, same actor, same condition as 0.4. A stronger or weaker
  keyword is a change.
- **Promote a keywordless requirement.** It stays a definition with the force it had, and
  it goes in the findings.
- **Let a principle carry a requirement.** Every MUST and SHOULD is a rule in a chapter.
- **Add history.** No dates, decision numbers, issue numbers, names of contributors or
  version comparisons in Parts II to VIII.
- **Describe the reference client.** That text belongs to the studio style.
- **Invent an example the protocol would refuse.** Every example is built from the cast and
  will become a file the conformance suite validates.

### Done, for a chapter

- Every clause the disposition assigns to it appears in the clause map exactly once.
- No rule in the chapter maps to nothing.
- The chapter reads from its first line to its last without needing 0.4 open.
- Word count is within a quarter of the chapter's share of the part's budget (plan §5).
- The banned-content check passes: no date, no `#` decision number, no "session", no
  "reference client" outside a note that points away.

## 4. When to stop and ask

Stop the chapter and record an open thread for Fable when:

- Two 0.4 clauses cannot both be carried as written.
- A clause belongs to no chapter in the outline, or to two.
- Carrying a rule faithfully would need a sentence the editorial sheet forbids.
- A principle would have to be cited for something its one-sentence statement does not
  cover.

Go on to the next chapter meanwhile. Do not wait.

A 0.4 revision made while the book is being written is applied to the book in the same
sitting, by whoever makes the revision (standing rule, plan §9).

## 5. Order and size

1. Section 2's preparation.
2. **Part I draft** (Opus), from the inventory's §1, the candidates that did not become
   principles, and plan §7. About 5,000 words. Prose, no requirement keyword. It opens on
   the four invariants of 0.4 §1 and shows where each went. Fable edits before Part II is
   reviewed, but Part II's writing does not wait for the edit.
3. **Parts II to VII in order**, a part to a sitting or two. Finish Part III around the
   two samples first, since its template is proven.
4. Each sitting ends with a commit holding the chapters, their clause-map rows, any
   findings and the README table, and with a devlog line giving words written, rules
   mapped, merges, splits and findings.
5. **Fable's batch review** after each part. A part is not approved until the review says so.

Annexes, glossary, index and front matter follow Part VII. The read-through follows those.

## 6. Open with Venkat

Recommended by Fable in session 97 and **not yet confirmed**. Until he answers, write
against the inventory as it stands and keep principle names easy to change:

- **Doctrine, seventeen to fifteen.** Demote "A standard library is enough" to a note;
  merge "Honest promises" into "Everything said is a claim". (Pins cites "Honest promises"
  in its "Leans on" line and would change with it.)
- **"Quote" for "transclusion"** in the prose, with the wire names introduced once.
- **The outline as proposed** in plan §5, with Part IV's size reviewed once it is drafted.
