# RFC-9 — A verification budget: governed where it matters, looser further out

**Request for comments · non-normative · OPEN FOR COMMENT until 2027-01-12 on
[blyg.blygger.org](https://blyg.blygger.org/t/67k63zfevsh05ryw3fkdw4j00m/) (#66); without a blyg, comment on [blygger-spec#54](https://github.com/blygger/blygger-spec/issues/54) ·
published session 100, 2026-12-12.** Drafted by Opus 5.5 in session 100 from a design
principle Venkat Rao stated the same day. It was posted before review, and Fable 5.2 reviews
it during the comment period. Like a technical note, an RFC constrains nothing. Unlike most
RFCs, this one is about how the reference client is built, not about the protocol. It is
posted as an RFC because other clients and contributors will meet the result in every
studio PR.

## Summary

- **Verification is a cost:** the studio spends about 1.5 lines of tests per line of
  product code.
- **The studio gets a verification budget.** Full verification goes to the features where
  a failure loses, leaks or corrupts something. Everything else gets less.
- **Looser further out.** Below the governed core, verification loosens step by step:
  tested, then guided, then laissez-faire. Past the studio's edge is an ungoverned design
  space it doesn't verify at all.
- **A requirement says which tier it is in.** "Required" is used only where a check
  enforces it. An unenforced rule is written as a guideline, with the leeway it allows.

## 1. Why

The studio is the protocol's reference client, and since session 84 its features have
been built verification-first:
- model-based oracles with calibrations;
- gap checks that mutate the code and look for surviving mutants;
- an independent review before a fix is called fixed.

That regime has caught real bugs that the author's own tests missed. It also has a price.

At `fd03528` (0.78.2), the studio has 47,205 lines of TypeScript under `src/` and 73,849
lines of tests: 43,598 Worker tests, 14,801 UI tests, 5,323 oracle harness lines, 9,379
end-to-end and 748 browser tests. That's **1.56 lines of verification per line of product
code**. A full Check run takes about two hours, and every release waits for it.

Many large features are still to come. If every one is verified to the full standard, the
studio grows two and a half lines for every line a user can see. Its CI time grows with it,
and so does the time a contributor waits to learn whether a PR is acceptable. The result
is the opposite of a boring reference client.

## 2. The budget

Verification is spent where a failure is worst, the way a project spends its engineering
time. The budget is a ceiling, not a target:
- **Lines:** the verification-to-product ratio stays near today's 1.5, not above it.
- **CI time:** a full Check run takes no longer than it does today.

When a new feature would push either one over, something gives:
- the new feature takes a lower tier; or
- an existing feature moves down a tier, and its heaviest checks are retired.

## 3. The tiers

| Tier | What it gets | What belongs there |
|---|---|---|
| **0 · Governed** | Model-based oracle with calibrations; gap check; independent review before merge | Anything whose failure loses an author's words, leaks private content, breaks authorization, or publishes something other than what the author published: auth and grants, private visibility, the publish path and the wire format, the working copy, verified quotes, migrations |
| **1 · Tested** | Example tests and the key invariants, written with the feature; no oracle, no gap check | Behaviour a user relies on but can recover from: editorial actions, scheduling, feed decisions, imports |
| **2 · Guided** | A stated target with its leeway, measured in production and recorded where people can see it; nothing in the suite asserts it | Timing, pacing and performance shapes; heuristics; layout under unusual content |
| **3 · Laissez-faire** | Code review and the typecheck; it may break, and a fix or revert is cheap | Cosmetics, copy, settings pages, conveniences, experimental toggles |
| **4 · Ungoverned** | Nothing from the studio | Extensions, mods (blykker), other clients, a fork's experiments: the open design space the studio stays boring for |

**What decides a feature's tier is the failure, not the feature's size or how new it is.**
A small change to the publish path is tier 0. A large new settings page is tier 3. One
feature can span tiers: its data path can be governed while its presentation is
laissez-faire.

## 4. How a requirement states its tier

- **Tiers 0 and 1:** "must", "required" or "asserted by a test", and the check exists
  in the same PR.
- **Tier 2:** a target, the leeway readers or users tolerate, and where the measurement is
  recorded. Example: *"batches publish in tight bursts, about a second apart. Readers
  tolerate gaps up to 15 s. Each run records its largest gap."*
- **Tiers 3 and 4:** no requirement language at all.

**A rule written as required with nothing enforcing it is a defect in the document.** Fix
it by adding the check or by rewriting the rule as a guideline. The second is usually the
right fix.

## 5. Moving between tiers

- **Up:** a failure escapes and does real harm, or a feature starts carrying private or
  authored data. The next PR on that feature brings it up to its new tier.
- **Down:** the feature's checks cost more CI time or upkeep than the failures they
  prevent. Retire the checks, keep the tests that document behaviour, and note the move in
  the CHANGELOG.
- **Out:** a feature that keeps wanting room to vary moves out of the studio, to an
  extension, a mod or another client. Tier 4 is where it can.

## 6. Worked example: the two-second train

The session-93 plan for pace-layered first refusal (`first-refusal-plan.md` §8.2) asked
the studio's batch publishes to sit "≤ 2 s apart, asserted by a test". Readers treat gaps
of up to 15 s as one train, so 2 s was headroom, chosen before any measurement. Nothing
asserted it.

During the review of studio PR 228, the cost of enforcing it became clear. The quote-refresh
run would need to commit the whole train first and do the post-publish work afterwards.
That would add a durable record of mentions still owed, so that a crash between the two
steps doesn't lose them. All of that would protect against a display quirk: if the bound
breaks badly, a batch shows as separate updates instead of one.

Under this RFC the bound is **tier 2**. The target is about a second, the leeway is the
reader's 15 s, and each refresh run records its largest gap between publishes.

## 7. Positions held

1. The budget is measured in lines of verification and CI minutes, both against today's
   levels.
2. Tier 0 is chosen by failure: loss, leak, corruption, or an authorization failure.
3. Requirement language has to match a check. Unenforced rules are written as guidelines.
4. The studio doesn't verify tier 4. Its only duty to tier 4 is the hooks extensions and
   mods need.
5. This applies to the studio. The spec has its own discipline: conformance tests and
   reasons written into every rule.

## 8. Questions for comment

1. **Contributors:** should a PR declare its tier in its description, so a reviewer knows
   which regime to hold it to?
2. **Ratio or minutes:** is 1.5 the right ceiling, or should CI minutes be the only budget?
   Lines are a crude proxy for upkeep.
3. **Tier 2 records:** where should guided targets report: the run record, a status page,
   or the release notes?
4. **What's already governed:** some existing tier-0 suites guard features that would rank
   lower under this RFC. Should the studio demote them now, or only when the budget is
   exceeded?
5. **Other clients:** would a client built on the studio want the tier table as a way to
   decide which upstream checks to keep?
