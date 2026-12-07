# RFC-5 close brief (enterprise deployment)

**Written:** session 94 (2026-12-06), by Opus 5.5, at Venkat's word (`opus-brief.md`
session 94 item 6). The comment period closed on 2026-12-03. **An inventory, not a ruling:**
Fable closes RFC-5 together with RFC-3 (#123) on or after 2026-12-10, and promotes it as
`tn-10` under #90.

## 1. Where I looked

- **The blyg item:** `https://blyg.blygger.org/t/3t4kfb63bsyqajphwz14ngz52t/`, v1, published
  2026-11-05, never revised (changelog: one entry, "RFC-5 open for comment until
  2026-12-03").
- **Its public responses list:** none. Calibration: the same blyg's RFC-6 page, which did
  receive stubs (Allethrin, PAtwater), shows a Responses section; RFC-5's shows none. The
  owner's mention inbox on blyg.blygger.org was **not** read, because the browser used for
  the scan was not signed in to that studio. A pending or hidden mention would not show
  publicly. Venkat, or a session signed in there, can confirm with
  `GET /api/mentions?targetItemId=3t4kfb63bsyqajphwz14ngz52t`.
- **The anchor issue:** [blygger-spec#27](https://github.com/blygger/blygger-spec/issues/27),
  open, **0 comments**.

## 2. Inventory

Nothing was received. None of section 7's nine implementer questions was answered:
1. one origin per audience;
2. reader credentials;
3. outbound mentions from inside;
4. promotion;
5. retention;
6. hosting;
7. audit;
8. teams;
9. the boundary rule as spec text.

F1–F5 were ruled before the period opened (#93), so nothing is left for comments to revise.

## 3. What the close has to decide

1. **Promote as written.** By #90 the close is the promotion. The note gets:
   - the status line *unbuilt*;
   - a "Comments received" section that says "none";
   - section 7 kept as the open implementer questions, each with the evidence that would
     settle it (the shape #122(g) used for RFC-6's unexercised items).
2. **Number:** `tn-10` (reserved since session 78; tn-11 to tn-13 are now taken by RFC-6,
   RFC-7 and RFC-3).
3. **Cross-references to fix at promotion:**
   - RFC-6 section 12 says "RFC-5 (to become tn-8)", fixed to tn-10 by #122(i);
   - any "becomes `tn-8`" left in `CLAUDE.md`'s document map.
4. **Enterprise is a separate client** (memory and `rfc-5` itself): nothing in the close
   should pull enterprise behaviour into the reference studio.

## 4. Process facts

- **Publishing:** the note publishes as v2 of item `3t4kfb63bsyqajphwz14ngz52t`, pinned, via
  `publish_blyg.py` (`--dry-run` first, every line read).
- **The issue:** blygger-spec#27 stays open for late comments, as #14's did.
