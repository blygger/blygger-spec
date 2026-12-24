# RFC-12 — An update command for Studio, and the road to automatic updates

**Request for comments · non-normative · OPEN FOR COMMENT until 2027-01-23 on
[blyg.blygger.org](https://blyg.blygger.org/t/02adgwmt70snxxtt6zp478tr4y/) (#66); without a blyg, comment on
[blygger-spec#60](https://github.com/blygger/blygger-spec/issues/60) · published session 108, 2026-12-23.** Written by Kyle Mathews (@kyle) on
[blygger-studio#243](https://github.com/blygger/blygger-studio/issues/243) (2026-12-23) as his response to
Venkat Rao's plan for web installs and updates, which is
[`docs/web-install-update-plan.md`](https://github.com/blygger/blygger-spec/blob/main/docs/web-install-update-plan.md) in this repo. Converted to an
official RFC by Opus 5.5 in session 107, 2026-12-23: the text is Kyle's, with only the title, this
header, the open questions (§14) and clarified references added. Opus's seven review points were then
answered by Kyle on the issue
([comment](https://github.com/blygger/blygger-studio/issues/243#issuecomment-8021655393), 2026-12-23), and
his revisions are folded in (§3, §5.2, §5.3, §5.5, §5.6, §6, §8, §9, §11, §14); they too are his. Kyle drafted
it with a model, so the published item discloses it as generated; at his request it doesn't name the model. "#243 §N" and "#243 row N" refer to that plan's sections and to the rows of its
platform table (§2). Like a technical note, an RFC constrains nothing. This one is client tooling with
no wire construct, like RFC-5 and RFC-9. It is posted as an RFC because it decides how every Studio
install is updated, and because another client that ships updates to its operators would meet the same
platform facts. Opus's review of the draft is in
[`docs/reviews/2026-12-23-opus-review-rfc-12.md`](https://github.com/blygger/blygger-spec/blob/main/docs/reviews/2026-12-23-opus-review-rfc-12.md).

## Summary

- **Phase 1 is one command an owner runs:** `npx @blygger/studio-update`. It signs in through Wrangler: one
  browser approval, or none if the owner already uses Wrangler. It then:
  1. finds the owner's Studio, and refuses to replace code that isn't a stock release unless the owner says so;
  2. takes a D1 restore point;
  3. applies the migrations and deploys the current release;
  4. checks health, and rolls back by itself if the new release is unhealthy.
- **It jumps.** A Studio 30 releases behind reaches the current release in one or a few jobs, along paths CI
  has tested. It doesn't go one release at a time.
- **It is the engine for everything later.** Phase 2 runs the same planner and executor behind an Update
  button on `install.blygger.org`. Phases 4 and 5 run it continuously in the owner's account, under a staged
  rollout across all installs. Each phase keeps the laws phase 1 establishes.
- **An interrupted update is simply run again.** The command decides each step from what it observes, not
  from a stored plan, the way a Kubernetes controller works.
- **Data moves forward, with a restore point.** Migrations follow expand/contract. A rollback deploys the
  previous code against the new schema. CI tests that combination for every jump it allows.

## 1. Why

#243's census found 29 of 36 live Studio nodes on a build older than 0.80.0, several of them 10–30 releases
back. Updating today takes a git checkout, Node and Wrangler. The owner reads the release notes, applies the
migrations and runs any data scripts by hand. #243 named that as the bottleneck, not the release cadence.

#243 removes the terminal by starting with a hosted engine. I'd start one step earlier. Every one of those owners
installed Studio from a terminal, the only way today, so many of them can still run one command. A command that does the whole update safely
reaches them first, with no hosted service to build or trust. It runs the same engine #243 describes, so
the hosted button in phase 2 reuses it. Owners who can't use a terminal wait for phase 2.

## 2. Goals and non-goals

**Goals.** Goals 1–5 are #243's. I added 6–9.
1. A person with only a browser and a Cloudflare account installs a working Studio. *(Phase 3.)*
2. An owner updates without reading release notes or running migrations by hand. *(Phase 1 from a
   terminal; phase 2 from Settings.)*
3. Optionally, automatic updates run in the owner's own account, and we hold no standing credential.
   *(Phase 4.)*
4. The vendor service is never a dependency. If it disappears, installs keep running and stay updatable by
   this command, by Wrangler and by `npm run upgrade`; only automatic rollouts stop. *(All phases.)*
5. Every step is checked by oracles before it ships. *(All phases.)*
6. When automatic updates arrive, a new release reaches a canary install first and the rest in stages. One
   bad release then reaches one install, not all of them. *(Phase 4.)*
7. We, the maintainers, watch and steer rollouts from a Discord channel. Nothing there can change an
   owner's data. *(Phase 4.)*
8. A failure can be debugged without the owner's credentials. *(Phase 1, through a report the owner can
   paste into an issue; phase 4, through the reports installs send.)*
9. The engine is testable in layers: a pure planner, the executor, and the whole loop. *(All phases.)*

**Non-goals:**
- silently replacing code that isn't a stock release (§5.3);
- path-mounted installs at install time (updates handle them, §5.2);
- hosting blygs for people;
- removing a Studio (the owner deletes it in the Cloudflare dashboard);
- any wire construct.

## 3. What changes from #243

**Phases.** The phase numbers differ from #243's:

| #243 | This RFC |
|---|---|
| 0: platform questions with a test OAuth client | 0: platform probes through Wrangler (§11). The OAuth-client rows (custom domains, account selection, token lifetime) move to phase 2, which is the first phase to need OAuth. |
| 1: release artifacts and the N-1 gate | 1 |
| 2: engine, FakeCloudflare, oracles | 1 (planner oracle and live contract suite); FakeCloudflare moves to 2 |
| 3: manual updates: hosted service, Settings button, `npm run cf-update` | 1 (the command) and 2 (the hosted button) |
| 4: install | 3 |
| 5: automatic updates | 4 (updater and staged rollout) and 5 (automatic promotion) |

**Mechanisms.**

| #243 | This RFC | Why |
|---|---|---|
| A plan run from start to end per job | A loop that observes, takes one step and observes again (§4) | A crash, a lost response or a Wrangler deploy between runs is handled by observing, not by recovering a plan |
| Hosted engine first | The command first (§5) | It reaches stale installs without a service to build or trust, and it is the same engine |
| `installer_meta` and the job lock in Studio's D1 | A separate engine database (§5.2) | Studio's code can't change it, and restoring Studio's database doesn't rewind it |
| `GET /api/install-info` | Not needed in phase 1 | The command reads everything through Cloudflare's API |
| `upload-metadata.json`, `stock-fingerprints.json`, `migrations.json`, compatibility fields | One signed manifest per release, plus a signed stock index (§6) | One signature covers all of it |
| Migration class headers | CI classifies the SQL itself (§6) | A header can be wrong; the SQL can't |
| `schemaFloor`, `upgradeFrom` K releases back | `upgradeFrom` lists exactly the tested jumps, and required stops come before destructive migrations (§5.4) | The path is what CI proved, no more |
| A second confirmation for destructive migrations, never auto-applied | Named before the owner confirms, a restore point first, no separate confirmation (§7.1) | See §7.1 |
| Rollback re-deploys the previous version | Re-uploads the previous code as a new version (§5.6) | Redeploying an old version restores its old secret values (#243 row 4) |
| `keep_bindings` for every binding type | `keep_bindings` keeps secrets only; every other binding is sent explicitly (§5.5 step 6, §5.6) | `keep_bindings` copies from the newest *uploaded* version, deployed or not, so a rollback or a spare version left by a retried upload would pass on the wrong bindings (#243 row 14) |
| A wrong version during health counts as unhealthy | Only a failure the new release reports about itself rolls back (§5.5 step 8) | A deploy takes time to serve (#243 row 16), so "not serving yet" can't be told from "broken" by version alone |
| U3 compares secret fingerprints | The engine reads names only; the live suite checks fingerprints with a probe Worker (§10) | The engine never reads a secret |
| Gradual deploy per install and a delay window | Staging across installs in phase 4 (§12) | One canary install tests a release against real data before others get it |

**Kept as #243 had it:**
- the `d1_migrations` ledger, with one request per migration;
- `keep_bindings`, for secrets;
- Ed25519 signatures;
- the N-1 gate and the upgrade matrix;
- the stock check, with adoption of byte-identical source installs;
- the explicit account choice;
- laws U1–U10, adapted in §10.

ROADMAP row 173, self-install without an agent, is phase 3.

## 4. The model, briefly

The engine is a reconcile loop, the shape of a Kubernetes controller:
1. Observe the install.
2. Compare it with the target release.
3. Take one bounded step.
4. Observe again.

The **snapshot** is everything one observation reads:
- the deployed code's hash;
- the versions and deployments;
- the bindings;
- the domains and routes;
- the D1 ledger;
- health;
- the engine database's record and job.

The planner is a pure function, `plan(target, manifest, snapshot, job, now)`. It returns one of:
- `Step(action)`;
- `Wait(until)`;
- `Done`;
- `Held(reason)`;
- `Refused(reason)`.

For example: if the target has migrations the ledger lacks, and the job has recorded no restore point, the
next step is "take a restore point". Once the job records one, the next step is the first missing migration.

Every step is checked by observation afterwards. That is why a crash, a lost response or a second run does no
harm: the next pass sees what actually happened.

**One deliberate departure from Kubernetes: drift is refused, not healed.** Code that isn't a stock release is
never overwritten without the owner's explicit consent.

In phase 1 the loop runs inside one command and ends at `Done`, `Held` or `Refused`. Phase 4 runs the same
loop continuously in a Durable Object.

## 5. Phase 1: the update command

### 5.1 What the owner sees

```
$ npx @blygger/studio-update
Cloudflare sign-in: Wrangler (owner@example.com)
Releases are signed by key 3F2A 9C41 … (blygger.org/keys)

Account: Example (one account)
Studio found: blyg-example  ·  blyg.example.com/  ·  0.59.2 (stock)
Target: 0.82.0  ·  2 jobs: 0.59.2 → 0.71.0 → 0.82.0
  14 migrations, 1 of them destructive. A restore point is taken first;
  restoring it later would also undo anything written after it.
  1 data task (normalize import dates)
Don't publish while the update runs (about 5 minutes per job).
Continue? [y/N]
```

The package name is a placeholder. A *job* is one tested jump between releases (§5.4). A *data task* is an
update step that isn't SQL (§5.5, step 9).

**Sign-in.**
- If the owner isn't signed in, the command runs `npx wrangler login`, which opens Cloudflare's own consent
  page in the browser. It then reads the token with `wrangler auth token --json`.
- The command runs a pinned Wrangler (4.173.1 at the time of writing) through `npx`.
- **The first line always says which credential it uses.** `wrangler auth token` returns
  `CLOUDFLARE_API_TOKEN` instead of the Wrangler sign-in whenever that variable is set. In that case the line
  reads `Cloudflare sign-in: CLOUDFLARE_API_TOKEN from your environment`. An environment token silently
  overrides the Wrangler sign-in, and the project's deploy notes warn about exactly that.
- Owners who don't use Wrangler set `CLOUDFLARE_API_TOKEN` on purpose. The token needs Workers Scripts Edit, D1
  Edit and Account Settings Read on the Studio's account. `--help-token` prints the dashboard steps.
- Wrangler's sign-in covers more of the account than the command needs (limit L3). I accept that for
  phase 1: it is the credential the owner already deploys with, on their own machine, and the command stores
  nothing. Phase 2's hosted jobs ask for narrow per-job scopes, as #243 proposed.

The command calls Cloudflare's API itself and uses Wrangler only for sign-in. Its executor is the one phase 2
runs.

### 5.2 Finding and adopting the install (first run)

A stale Studio has no install record and often no `/api/health`. On the first run, the command adopts it, as
#243 §5.4 proposed:
1. List the accounts the token reaches. If there is more than one, ask which; there is no default.
2. List Worker scripts. A candidate is a script whose bindings include a D1 database and an R2 bucket.
3. Find each candidate's public address and **mount**, the path under the host where Studio is served:
   - a custom domain or `workers.dev` name means mount `/`;
   - a route pattern like `venkateshrao.com/blyg/*` means mount `/blyg/`.

   The candidate is a Studio when `{origin}{mount}blyg.json` names a `blygger-studio/…` generator. If there
   are several, ask which.
4. Observe:
   - the script's code, through the content API;
   - its bindings;
   - its deployments (a split deployment, with two versions serving, refuses);
   - the D1 ledger.
5. Show each identified resource and ask the owner to confirm it. The confirmation also names the engine
   database (step 6) before it is created. The command first checks the account's D1 database count: if the
   account is at its plan's limit (the Free plan caps D1 databases per account), it refuses before changing
   anything and says why.
6. Create a small **engine database**, a D1 named `<script>-engine`. It holds:
   - the install record: account id, script name, D1 id, R2 bucket, domains, address and mount, and an install
     id generated now;
   - the lock;
   - the last signed release index seen;
   - the current job;
   - a log of reports.

   Studio has no binding to it, so Studio's code can't change it, and restoring Studio's database leaves it
   untouched.

On later runs the command reads the record and checks that what it observes still matches. A mismatch
refuses and lists the differences, including a token that reaches a different account. That check is the
guard incident 2026-09-12-01 called for.

### 5.3 Stock check

- **An install's build is a release plus the owner's extension lock**: each compiled-in extension's source
  and pinned version, from `extensions.local.json`. An install with no extensions has an empty lock.
- The command computes the SHA-256 of the deployed code. It rebuilds the running release with the install's
  lock and compares the hashes. With an empty lock, that is the same as looking the hash up in the signed
  **stock index**: the bundle hashes of every stock release, built by CI from each release tag.
- **A match** identifies the running release, and the check passes. An update then rebuilds the target with
  the same lock, so an owner's extensions survive the update.
- **No match** means local patches or `models.local.json`. The command refuses and points to
  `npm run upgrade`; it never silently overwrites a patched install.
- `--replace-local-code` lets the owner accept the replacement after a plain warning. Their data is kept, and
  their patched source stays in their own checkout. The running release is then read from `blyg.json`'s
  generator. The generator is the install's own claim, so it only sets the starting point. The ledger check (§7.2)
  is the real guard: a ledger that doesn't fit the claimed release refuses.
- **Whether a source build matches the stock bundle byte for byte is phase 1's largest open question** (probe
  P2, §11). P2 covers a build with extensions too, because the check rebuilds with the lock. This is close to
  the build-time self-report pending in #243 §5.4. If they don't match, the stock index also records each release's hash as built from source. If that is
  unstable too, phase 1 ships with the refusal as the default and `--replace-local-code` as the way through,
  and says so in the refusal message.
- Studio reserves migrations named `9000_` and above for an owner's own local migrations. The ledger checks
  ignore them, and the report names them.

### 5.4 Target and path

**The release index.** The target comes from a signed **release index** in the release store. It holds:
- a `serial`;
- each release's version and manifest URL;
- `withdrawn` marks;
- `latest`.

The command refuses an index whose serial is below the last one it saw. To stop a bad release reaching anyone
else, a maintainer publishes a new index that marks it withdrawn. A withdrawn release is never a target.
`--to <version>` picks an older target that isn't withdrawn.

**The path.**
- Each release manifest lists `upgradeFrom`: the stock releases CI has tested jumping directly to it (§7.3).
- The planner takes the shortest chain of tested jumps from the running release to the target.
- **Required stops** are the releases just before each *contract migration*, the kind that removes something
  (§7.1). Such a migration may run only once the code that stopped using what it removes is running. Each stop
  is a job target in the path.
- Each job is one jump. The command runs the jobs in order and reports after each one.

### 5.5 A job

The planner chooses each step below from a fresh observation, and each is verified afterwards.
1. **Take the lock.** A conditional write in the engine database:

   ```sql
   UPDATE lock SET holder = ?1, since = ?2
   WHERE holder IS NULL OR holder = ?4 OR since < ?3
   RETURNING holder
   ```

   - `?1` names this install, this run's process id, and this machine (a random id kept in
     `~/.blygger/machine-id`).
   - `?4` is the previous holder. The command passes it only when that holder names this machine and its
     process is no longer running. So a re-run after a crash on the same machine takes the lock back at once,
     and a second terminal on the same machine does not.
   - `?3` is the time 45 minutes ago. Steps 1–8 must finish within the 30-minute job deadline, so a live run
     never holds the lock that long. A rollback (§5.6) first refreshes `since`, so it gets its own 45 minutes.
     A lock left by a crashed run elsewhere expires after 45 minutes. Every request the command makes times out after 2 minutes, so nothing the crashed run sent is
     still in flight.
   - The command reads the returned row and doesn't rely on `meta.changes`. A run that finds another holder's
     live lock shows the holder and its age, then stops.
2. **Verify** the release manifest's Ed25519 signature against the pinned key, and every artifact and
   migration against its hash.
3. **Preflight.** Run the manifest's read-only checks, such as a `SELECT COUNT(*)` of rows that would break a
   new constraint. Any check that finds violations refuses before any change. The report names the check and
   the count.
4. **Restore point.** If the job applies any migration, take a D1 Time Travel bookmark of Studio's database,
   record it, and print it with the one-line restore command.
5. **Migrations.** Apply the pending migrations in filename order. Each one is a single `/query` request with
   its ledger insert, which #243 rows 5–6 showed lands whole or not at all. After a lost response, read the
   ledger: a present row means done, an absent one means apply again.
6. **Upload** the target's Worker bundle, built with the install's extension lock (§5.3), as a new version:
   - `keep_bindings` keeps secrets only, so they survive (#243 row 3);
   - every other binding is sent explicitly, from the record plus the manifest. `keep_bindings` copies from the
     newest *uploaded* version, deployed or not (#243 row 14), so keeping anything else could pass on the
     bindings of a version that never served;
   - the annotations are `workers/message = <release> <bundle sha256>` and `workers/tag = <jobId>`. The job id
     is a UUID, and it is also the deploy id the new release reports (step 8, §8).

   After a lost response, the command looks for the version by its tag in the versions list before
   uploading again.
7. **Deploy.** Make that version serve 100%, then verify through the versions and deployments APIs.
8. **Health.** The command can't tell "the new code is broken" from "the new code isn't serving yet" (a deploy
   took up to ~90 s on workers.dev, #243 row 16). So the new code reports which deploy it is: `{origin}{mount}api/health` returns the `deployId`
   of the version serving the request (§8). The command probes every hostname in the record until the
   deadline, 30 minutes after step 1, and reads each answer as one of:
   - **Healthy:** every hostname reports this job's `deployId`, and health is clean.
   - **Not yet:** a hostname reports another `deployId`, no `deployId` (a release from before `/api/health`), or
     an error without this job's `deployId`. The command keeps probing. None of these counts as a failure.
   - **Failed:** a hostname reports this job's `deployId` *and* a failure (a D1 failure, a schema mismatch).
     Only this rolls back (§5.6).
   - **Past the deadline, neither healthy nor failed:** the job ends `Held(not serving)`. It doesn't roll back,
     because nothing shows the release is broken. The lock is released, and the next run resumes probing
     before it plans anything else.

   Once healthy, the command **releases the lock**. The cost of this rule: a release that throws before the
   health handler runs can never report its own failure, so it ends `Held` and a human decides (limit L12).
   The release gates (§7.3) run every allowed jump against the target's real code, which makes that case
   rare. The rule is kept this small on purpose: one id, and one condition that rolls back.
9. **Data tasks.** Update steps that aren't SQL run inside Studio. One example is the date normalization that
   0.49.12 shipped as a separate script.
   - Studio starts them itself whenever its `deployId` changes, so a Wrangler deploy and the phase-4 updater get
     them the same way as the command. They run in bounded batches from `waitUntil` or the cron, never in the
     response path, because a Worker request has CPU and time limits and the first request may be a reader's.
   - Each task's progress is kept in Studio's own `data_tasks` ledger, so a task resumes where it stopped. A
     task is idempotent. Studio retries a failing batch on its next 3 starts, then marks the task failed.
   - The command only waits: it reads `/api/health` until it reports nothing pending, for up to 1 hour. This
     wait changes nothing, so it runs without the lock and outside the job deadline.
   - **Still pending after the hour:** the job ends `Held(data tasks pending)`. The release stays deployed, and
     running the command again continues the wait.
   - **A task marked failed:** the job ends `Held(data task failed)`. The report carries the task's error and
     the restore point, and a maintainer decides between a fix release and a restore. It is not rolled back
     automatically, because the task may have partly run.
   - The planner won't start the next job while any task is pending or failed.
10. **Finish.** Write the job's report.

**When something fails:**
- **Transient failures** (Cloudflare 5xx, 429, network errors) retry inside the step with backoff, and the
  command observes before re-issuing.
- **The request rate** stays well under Cloudflare's API limit of 1,200 requests per 5 minutes. The limit is
  per user, so the owner's other use counts against it too.
- **A migration failure** leaves no trace, because the request is atomic. The command stops `Refused`, with the
  D1 error and the restore point.
- **A failure the new release reports about itself** rolls back (§5.6). **Past the deadline without one,** the
  job ends `Held(not serving)` and doesn't roll back (step 8).

**If the command is interrupted** (Ctrl-C, a closed laptop), running it again observes the state, takes its own
lock back (step 1), and continues from what it sees. The live contract suite tests this by stopping the command
after each step (§10).

### 5.6 Rollback

- **Rollback is roll-forward.** The command refreshes the lock's `since` (§5.5, step 1), then re-uploads the exact code it observed at job start as a new
  version, and deploys it at 100%. It already downloaded that code during adoption or verification.
- **Bindings follow the same rule as an upload:** `keep_bindings` keeps secrets only, and every other binding is
  sent explicitly, here from the snapshot taken at job start. Keeping them would copy the target's bindings,
  because by rollback time the target is the newest uploaded version (#243 row 14).
- It never re-deploys the old version itself. A Worker version is a snapshot that includes the secret values
  it was created with (#243 row 4). Re-deploying it would quietly restore secrets the owner has since changed.
- The schema stays where the migrations left it. CI tests the job-start release against the target's schema
  for every jump it allows (§7.3).
- The rollback is an upload with its own id, so it is verified by health the same way (§5.5 step 8). For a
  release from before `/api/health`, that check goes through `blyg.json`'s generator.
- If the rollback itself fails health, the command stops with `RollbackFailed`. It prints the restore point,
  the restore command and a link for filing an issue, and a human resolves it.

### 5.7 Reports

- Every job writes a report to the engine database and to `~/.blygger/updates/<install>-<time>.json`. A report
  holds:
  - the job id and transition;
  - the outcome: `Succeeded`, `RolledBack`, `RollbackFailed`, `Held` or `Refused`;
  - the failing step and the reasons;
  - timings, the bookmark id, preflight counts and the Wrangler version.
- Reports have a fixed schema, with no free text from Cloudflare responses and no secret material. A CI law
  scans them (#243's U9).
- `--report` prints a report ready to paste into an issue. Phase 1 sends nothing to us.

## 6. Releases

**Two CI jobs.**
- The **build job** holds no key. It builds from a clean checkout of the tag, refuses a dirty tree, and uses no
  cached artifact; a dependency cache pinned by the lockfile is allowed. It outputs the artifacts and a SLSA
  provenance attestation, produced by GitHub's attestation service rather than by the build itself.
- The **signing job** runs in a GitHub environment that needs a maintainer's approval. It receives only the
  artifacts and the attestation. It checks that the attestation names the tag's commit, runs admission, and
  signs.
- **That approval is one more click per release.** Venkat Rao, Kyle Mathews and Aneesh Sathe can all approve,
  and any one of them is enough when the others are away.

**Admission** (run by the signing job):
- allow-list the archive's contents and scan them for secrets;
- parse every artifact by type, so a truncated file fails;
- classify each migration's SQL. `DROP`, a column drop or rename, and `DELETE` or `UPDATE` without `WHERE` are
  destructive, and are allowed only in a file marked as a contract migration;
- refuse `BEGIN`, `COMMIT`, `ROLLBACK`, and every `PRAGMA` except a listed few;
- check that the release gates (§7.3) passed for this commit.

**The manifest** is signed canonical JSON (RFC 8785), with an Ed25519 signature. It holds:
- `type: "release"`, the version (semver, which orders releases) and the build id;
- every artifact, with its SHA-256 and size;
- every migration, with its SHA-256 and class;
- the data tasks;
- the preflight checks;
- the required and retired secret names;
- the bindings the release defines;
- `upgradeFrom`;
- the bundle hash, for the stock index.

**Immutable.** A published release is never deleted or edited. CI refuses to publish a version or migration
name that already exists with different bytes. A release is published, and fetched back, before the index
names it.

**Keys in phase 1.**
- One release key signs the manifests, the release index and the stock index.
- Its public half is pinned in the npm package, which is published with npm provenance. The command prints the
  key's fingerprint, and `blygger.org/keys` publishes it.
- A rotation ships the new key in a new package release, with release notes signed by the old key. The
  procedure is documented in `docs/release-keys.md`.
- The offline root key and the separate per-role keys come with phases 2 and 4, when the hosted engine and the
  fleet controller need keys of their own.

## 7. Migrations, data tasks and the release gates

### 7.1 Expand/contract, and no separate confirmation

- A destructive migration goes only in a contract file, in a release that comes after the code stopped using
  what it removes.
- The command names each destructive migration before the owner confirms the update, and takes the restore
  point first.
- **This drops #243's second confirmation.** An owner who runs a signed
  release already trusts it with their data. The release's code can delete rows at runtime as easily as a
  migration can. A second prompt asks the owner to judge SQL they can't evaluate, and in phase 4 there is no
  one to ask. What protects the data is expand/contract, CI's classification of the SQL, the preflight, and
  the restore point. Keeping the confirmation for phase 1 would cost one prompt; it is open question Q1 (§14).
- Restoring is a human action, because it loses everything written after the bookmark. Time Travel keeps 30
  days on Workers Paid and 7 on Free. The report says which applies.

### 7.2 The ledger

- The ledger is Wrangler's `d1_migrations` table, so `wrangler d1 migrations list` and `npm run upgrade` keep
  working (#243 rows 5–7).
- The ledger must be a clean prefix of the target's migration list, ignoring local `9000_` migrations. A gap,
  an unknown name or an edited migration refuses.
- After a rollback, the ledger is ahead of the running code. That is expected.

### 7.3 Release gates (CI, required on release tags)

- **N-1:** each release runs against the previous release's schema, and the previous release runs against the
  new one.
- **Remote D1:** the migrations are applied to a remote D1 in a sandbox account, once empty and once seeded with
  the e2e fixture data. D1's remote executor accepts less than local apply does, and Studio already has a test
  for one such shape.
- **Upgrade matrix.** For each pair (N, T) listed in T's `upgradeFrom`, CI:
  1. starts from N's stock build with seeded data;
  2. applies every migration up to T;
  3. runs T's data tasks;
  4. runs T's suite;
  5. runs N's smoke suite against T's schema, so a rollback after the jump is tested.

  The matrix covers every release #243's census found (0.47, 0.49 and 0.59–0.65) and the last 12 releases. A
  pair that fails is not listed.
- **Stock index:** CI builds each listed release from its tag and records the bundle hash.

## 8. Health

- **Studio gains `GET {mount}api/health`.** It needs no auth and returns no secrets. It reports:
  - `version` and `buildId`;
  - `deployId`: the `workers/tag` of the version serving this request, which is the job id that uploaded it
    (§5.5 step 6). Studio reads it through a `version_metadata` binding;
  - `schemaHead`, read live from D1, so a D1 failure fails health;
  - `dataTasksPending` and `dataTasksFailed`.
- It sends `Cache-Control: no-store`, and the prober adds a nonce query so no edge cache answers.
- **The first phase-1 release adds it,** together with the `data_tasks` ledger. A stale install reaches both
  through its first jump. Until then, health is checked through `blyg.json`'s generator.

## 9. Limits (phase 1)

These are the limits phase 1 accepts.

- **L1** A wrong secret value can't be seen. Health catches a Studio that fails because of one.
- **L2** A change made with Wrangler or the dashboard during a job is found only at the next observation.
- **L3** Wrangler's own sign-in covers more of the account than the command needs (§5.1). A token made by hand
  can be narrower.
- **L4** Secrets carry no ownership marker.
- **L5** The N-1 suite and the upgrade matrix prove only what they exercise.
- **L6** Builds are not claimed reproducible beyond what the stock index needs (§5.3).
- **L7** Cloudflare's API takes no preconditions, so an outside write between the command's check and its own
  write is overwritten unseen.
- **L8** Real owner data first meets a migration on that owner's install. A preflight catches only what it
  declares.
- **L9** A retired secret stays until the owner deletes it.
- **L10** A stolen release key can sign releases until a rotation reaches owners. Admission doesn't apply to
  releases the thief signs.
- **L11** Studio's own code can't touch the engine database. It can still corrupt its own data, which the
  restore point covers.
- **L12** A release that fails before its health handler runs can't report its own failure, so it ends
  `Held(not serving)` rather than rolling back, and a human decides (§5.5 step 8).

## 10. Verification (phase 1)

Under RFC-9 (the verification budget), the command's safety core is tier 0, #243's "full tier": an oracle, a
gap check and an independent review before merge. Its prompts, output and reports are tier 1.

- **Planner oracle.** `plan` is pure, so it is checked over generated inputs, against a model written apart from
  the planner (#243's ORC-002). Its laws:
  - equal inputs give equal outputs;
  - after each step's observed result, the next plan is the next step, and after the last step it is `Done`;
  - every refusal in §5 is returned for its state;
  - the path never crosses a contract migration without stopping before it;
  - the path never targets a withdrawn release;
  - after a rollback, the plan never applies the target again in the same job;
  - only a hostname reporting this job's `deployId` with a failure leads to a rollback;
  - an intent in flight gives only "observe and resolve";
  - no next job starts while a data task is pending or failed.
- **Executor: the live contract suite** on a sandbox account. This is the phase-0 probes made permanent (§11).
  It runs on release tags and nightly. It:
  - updates a sandbox install along each tested jump;
  - stops the command after each step and runs it again, checking that it reaches the same state as an
    uninterrupted run (#243's U4);
  - checks secret fingerprints through a probe Worker, as #243 row 3 did (U3).

  FakeCloudflare with fault injection comes in phase 2, when the hosted engine makes a second caller.
- **Laws U1–U10 from #243** apply, adapted:
  - U3: the engine reads binding names only, and the live suite checks fingerprints;
  - U5 is met by the lock;
  - U7 is met by roll-forward;
  - U10 is met by the stock check.
- **Tier 0** is about 1.5k product lines: the planner's refusals and path rules, the ledger checks, the lock, the
  restore point, the stock check, rollback and signature verification.
- **Size.** About 2–2.5k product lines and as many test lines, plus the CI gates.
- **Order of work:**
  1. the phase-0 probes;
  2. a Studio release with `/api/health` and the `data_tasks` ledger;
  3. the release pipeline and gates;
  4. the command.
- **Before release,** we run the command on a sandbox install of each stale version and then on venkateshrao,
  which is path-mounted, and record each run.

## 11. Phase 0: platform probes

These run before phase 1's build. `scripts/probe-cf-phase0.ts` runs them on a throwaway Worker and D1 in a
sandbox account, and each answer goes into a table like #243 §2.

| # | Question | Why it matters |
|---|---|---|
| P1 | Does `wrangler auth token --json` refresh an expired OAuth token, and which scopes does Wrangler's token carry? | Sign-in (§5.1) |
| P2 | Is a Studio built from source at a tag byte-identical to the release bundle, and does the content API return the uploaded bytes? | Stock check (§5.3) |
| P3 | Can downloaded script content be re-uploaded as a new version with the same behaviour? | Rollback (§5.6) |
| P4 | Is a `/query` request with several statements atomic? Does `RETURNING` work through it? | Migrations, lock |
| P5 | Can a Time Travel bookmark be read, and a restore run, with Wrangler's OAuth token? | Restore point |
| P6 | Which binding types does `keep_bindings` accept, and what happens to secrets when one is omitted? | Upload |
| P7 | Is repeating a 100% deployment of the same version harmless? | Deploy after a lost response |
| P8 | How is a split deployment shown? | Adoption refuses it |
| P9 | Are custom domains listable per script, and is `workers/tag` readable in the versions list? | Adoption, lost upload |
| P10 | How many versions does a script keep? | Spare versions from retries |
| P11 | Does a `version_metadata` binding report the tag of the version actually serving the request? | Health (§5.5 step 8, §8) |
| P12 | How long does a deploy take to serve on every hostname in the record? | Sets the health deadline |

P1 and P5 test Wrangler's own sign-in, so a person signed in with `wrangler login` runs them. The rest can run
in CI on a token scoped to the sandbox account: Workers Scripts Edit, D1 Edit and Account Settings Read, nothing
zone-level. The sandbox has no zone, so P9's custom-domain half is answered read-only from a live node.
A first draft of the script, not yet run, is in Kyle's
[reply on #243](https://github.com/blygger/blygger-studio/issues/243#issuecomment-8021655393); it doesn't yet
cover P11 and P12.

## 12. Phases 2–5: direction

None of this is designed in full yet. Each phase is specified when the one before it has shipped. Each phase
below lists the questions it must settle first.

**Phase 2: the Update button.**
- The same planner and executor run on `install.blygger.org`, behind an **Update** button in Studio's
  Settings. The owner grants a short-lived Cloudflare OAuth token for that one job, with #243's narrow
  scopes. There is no terminal and no token to create.
- The token is held in memory only, with no `offline_access`. It is revoked at the end, and the revoke is read
  back.
- This phase adds:
  - the OAuth-client rows from #243's phase 0;
  - the offline root key, held by Venkat Rao and Kyle Mathews, which signs the list of other keys;
  - the hosted engine's own key;
  - FakeCloudflare with fault injection;
  - fencing between the hosted engine and the command, through an epoch in the engine database.

**Phase 3: sign-up.**
- A browser-only installer, as #243 §5.1 describes.
- An explicit account choice, plus the install record and the engine database.
- A one-time setup code in the URL fragment, which can be reissued.
- A first-run page where the owner sets a password. The engine never sees a password.
- This needs the studio-set password (ROADMAP row 18) first.

**Phase 4: automatic updates and staged rollout.**
- An opt-in updater Worker in the owner's account. It holds one Durable Object per install, which runs the same
  loop continuously.
- A fleet controller run by us. It publishes a signed feed and runs a standard staged rollout: canary, then
  10%, 50% and 100%, a limited number of installs at a time. It halts on failures the release causes.
- A Discord channel where we watch and steer: status, promote, halt, resume, undo and reconcile, with an audit
  log.
- What an install sends us: its release, outcome and failing step, signed, with no content and no
  credentials. It sends this only when the owner has turned on automatic updates.
- The updater's token is scoped to the Studio script ("Specified Workers").
- If the fleet controller disappears, installs keep running and stay updatable by hand. Only the rollouts stop
  (goal 4).
- To settle before building:
  - which failures count as the release's;
  - how an install set aside for its owner rejoins;
  - how a rollout slot is freed;
  - two-maintainer rules for undo and expedite;
  - the D1 permission bookmarks need;
  - halting a rollout while the fleet controller is down;
  - whether to hold an owner's contact email.

**Phase 5: automatic promotion.** The fleet controller moves to the next step on its own after each bake, under
the same checks.

## 13. Next

Run the phase-0 probes on a sandbox account, record the answers beside #243 §2, and revise §5 where they
differ from what it assumes.

## 14. Open questions

Added at conversion. These are the questions the comment period should settle; the first four are Kyle's
to Venkat Rao on #243.

- **Q1. A second confirmation for destructive migrations in phase 1?** §7.1 drops it; #243 §5.2 step 6 had it.
- **Q2. Which sandbox Cloudflare account** runs the phase-0 probes, the remote-D1 gate and the live contract
  suite, with a CI-held token? #243 §10 ruled on 2026-12-13 against a CI-held token in Venkat's personal
  account, because a token can't be scoped to particular Workers. A separate account with no live Workers
  removes that reason.
  *Answered 2026-12-23:* Venkat created a separate account, **Blygger Sandbox** (account ID
  `b9ea8fa1f0f372be9193c5cd595e18b2`). It holds nothing live, ever, so a CI token scoped to it is allowed;
  Kyle is invited as Administrator. Production infrastructure (phase 2) goes in another account, not this one.
  Kyle, on #243: this answers the reason against a CI-held token, so the live suite runs in CI with a token
  scoped to Blygger Sandbox (§11).
- **Q3. Who holds the offline root key** (phase 2), and is it split?
- **Q4. Does the studio-set password (ROADMAP row 18) come before phase 3?** #243 §10 ruled it not
  necessary, because the installer passed `OWNER_PASSWORD` through. This RFC drops the pass-through, which
  makes row 18 a prerequisite.
  *Answered 2026-12-23:* yes. Kyle proposed settling it here, and Venkat agreed: row 18 lands before phase 3,
  because the engine never sees a password (§12). Phases 1 and 2 don't depend on it, because neither handles
  the owner's password. This reverses #243 §10's ruling 4 for the design in this RFC.
- **Q5. Stock detection.** §5.3 now rebuilds the running release with the install's extension lock and
  compares hashes, so an install with compiled-in extensions is updatable; P2 tests whether that can work.
  #243 §5.4's pending alternative was a build-time self-report of local patches, extensions or models. Is the
  rebuild enough, or is the self-report still wanted, for instance for local patches?
