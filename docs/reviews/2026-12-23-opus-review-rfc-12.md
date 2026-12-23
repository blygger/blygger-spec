# Opus review of RFC-12 (Kyle Mathews' update-command RFC), 2026-12-23

Session 107, Opus 5.5. Source: Kyle's comment on
[blygger-studio#243](https://github.com/blygger/blygger-studio/issues/243), converted to
[`docs/rfcs/rfc-12-studio-update-command.md`](../rfcs/rfc-12-studio-update-command.md). Checked against
[`docs/web-install-update-plan.md`](../web-install-update-plan.md) (cited as "#243"), its platform table
(§2) and rulings (§10), and against what the live nodes are known to do.

## Verdict

Kyle's design is better than #243's on its main points, and the conversion keeps all of them. Shipping a
command first reaches stale installs without a hosted service. The reconcile loop makes an interrupted run
recover by observing instead of by replaying a plan. Rollback as a re-upload avoids #243 row 4's
secret-restore trap. A separate engine database keeps the lock out of reach of Studio's code and of a
restore. Classifying migrations from their SQL can't drift the way a header comment can.

Four findings should be fixed in the text before it is published (1–4). Three are smaller (5–7). The
rest are decisions for Venkat, listed in RFC §14.

## Findings

**1. The health check would roll back healthy releases (§5.5 step 8).** "A wrong version, or 3 failed
probes in a row, means unhealthy." But a deploy does not serve at once. #243 row 16 measured up to ~90 s on
workers.dev, and in session 62 (2026-11-09) all three of our nodes served the previous release for about
15 minutes after a successful deploy. A stale version in that window is propagation, not failure.
Suggested rule: during a propagation window (say 20 minutes, inside the 30-minute deadline), a wrong
version counts as "not yet". Only errors (5xx, a D1 failure in `/api/health`, a schema mismatch) count
toward the 3 failures. Add a probe: how long until every hostname in the record serves the new version?
It could be P11, or part of P7.

**2. The stock check refuses all three of Venkat's nodes (§5.3, §10 "before release").** All three are
deployed from a checkout whose `extensions.local.json` compiles `word-count`, so their bundles never match
a stock hash. The RFC's final test ("then on venkateshrao") would be refused. Running it with
`--replace-local-code` would drop the word count. That isn't only our problem: any owner who has vendored
an extension (#89's surface 2) is in the same position. The RFC should say what such an owner does. Either
they stay on `npm run upgrade` (then say so, and choose a different install for the final test), or
compiled-in extensions become part of the build the command reproduces. That second route is close to the
build-time self-report pending in #243 §5.4 (RFC Q5).

**3. Rollback inherits the target's bindings (§5.6), #243 row 14.** `keep_bindings` copies from the newest
*uploaded* version, deployed or not. By rollback time that is the target. So "re-upload the old code with
`keep_bindings`" gives the old code the target's plain-text vars and binding set, not the ones it ran with.
A spare version left by a retried upload (§5.5 step 6) causes the same problem on the forward path. #243
§5.2 already has a rule for this, written after row 14 was measured. The RFC should keep secrets only, and
send every other binding explicitly: from the snapshot taken at job start for a rollback, and from the
record plus the manifest for an upload. Row 14 belongs in the §3 table.

**4. Data tasks on "the first request after the deploy" (§5.5 step 9).** That request may be a reader's,
and a Worker request has CPU and wall-time limits, so a large normalization would fail or time out halfway.
The text should require tasks to run in bounded batches, with progress kept in `data_tasks` (from
`waitUntil` or the cron, not inside the request's response path). It should also say who starts them when
the command isn't running: a phase-4 updater, or an owner who deploys with Wrangler.

**5. Rulings #243 recorded that the RFC doesn't mention.** Kyle answered §10's questions 1–4 as open,
but Venkat ruled on all four on 2026-12-13: Q1 personal account, Q2 sign from phase 1, Q3 manual until
necessary, Q4 row 18 not needed. The RFC differs on two of them:
- it needs a CI-held sandbox token;
- dropping the password pass-through makes row 18 necessary.

Both differences have good reasons, but they reopen rulings. RFC §14 now asks Q2 and Q4 in those terms.
Kyle may not have seen the rulings, because the issue body shows the plan as it stood before them.

**6. The signing job's approval adds one maintainer click per release (§6).** Studio tagged 7 releases from 0.80.0 to
0.83.0 in 11 days (2026-12-12 to 12-23), hotfixes included. That is acceptable, but it should be stated, and it
needs a rule for when Venkat is away (Kyle and Aneesh are admins).

**7. The engine database is a new resource in the owner's account (§5.2 step 6).** The confirmation in
step 5 should name it before it is created. The Free plan limits D1 databases per account, and an owner
near the limit would otherwise get a failure with no explanation.

## On the dropped second confirmation (RFC Q1)

I'd accept Kyle's reasoning for phase 1. The single prompt already names the destructive migration and
the restore point, so the owner's "y" is an informed one. A second prompt asks the owner to judge SQL they
can't evaluate. What protects the data is expand/contract, admission's classification, the preflight and
the bookmark. Venkat's call.

## Not findings

Two points checked and found consistent:
- The `{origin}{mount}` health and `blyg.json` paths agree with the node mounts (venkateshrao at `/blyg/`,
  API under the mount since 0.49.12).
- The lock's `UPDATE … RETURNING` is covered by #243 row 15 for `INSERT`; P4 covers `UPDATE`.

## Relation to work in progress

Studio branch `feat/web-install` holds four local, unpushed commits of #243's engine (carry-over from
session 101). RFC-12 replaces their plan-runner shape with a reconcile loop and moves the engine to its own
repo. Whether that branch is kept as a reference or dropped is Venkat's call. It shouldn't be pushed as-is
while this RFC is open.
