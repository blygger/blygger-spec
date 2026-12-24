# Web install and automated updates for Blygger Studio

**Status:** PLAN, for review (session 101, 2026-12-13, Opus 5.5 with Venkat). Discussion: [studio#243](https://github.com/blygger/blygger-studio/issues/243). Builds ROADMAP row 173
("self-install without an agent") and adds browser updates and opt-in automatic updates. Client
tooling, not protocol surface: nothing here touches the wire. Supersedes the update half of
`self-host-plan.md` §5 for Worker-download installs; `npm run upgrade` stays the path for source installs.

**Superseded in direction by RFC-12 (session 107, 2026-12-23).** Kyle Mathews' response on studio#243 is
now the draft [`docs/rfcs/rfc-12-studio-update-command.md`](rfcs/rfc-12-studio-update-command.md). It keeps
this plan's goals, its platform table (§2, still the measured record) and laws U1–U10, but changes the order
and the shape. A terminal command comes first, and the hosted button becomes phase 2. The engine is a
reconcile loop in its own repo, rollback re-uploads code, and the lock moves to a separate engine database.
RFC-12 §3 lists every change. Until RFC-12 closes, read this plan for §2 and §10's rulings, and RFC-12 for
the design. What happened to the code built from this plan (studio branch `feat/web-install`):

| Built from this plan | Under RFC-12 |
|---|---|
| Step 1: migrations over D1's HTTP API (`migrate.ts`) | **Kept.** The ledger, one request per migration, and the prefix check are RFC-12 §5.5 step 5 and §7.2. To change: the lock moves from `installer_lock` in Studio's D1 to the engine database, and the prefix check must ignore `9000_` migrations. |
| Step 2: the code update (`update-worker.ts`) | **Binding rule kept.** It sends readable bindings explicitly, keeps only secrets, and refuses when the newest upload is neither the serving version nor the engine's own. That is the answer to review point 3 (row 14). To change: rollback redeploys the base version (RFC-12 §5.6 re-uploads its code), and health is one immediate probe (row 16; review point 1). |
| Step 3a: the signed release check (`release.ts`) | **Kept.** Ed25519 over the exact manifest bytes, with a list of trusted keys. RFC-12 §6 adds a signed release index and stock index under the same key. |
| Step 3b: the target found by a database proof (`target.ts`, `installer_proof`) | **Reverted** session 107 (`9559eb3`). RFC-12 §5.2 adopts installs from Cloudflare's API with no Studio change. |
| Live probes (`scripts/probe-cf-d1.ts`, `probe-cf-workers.ts`) | **Kept.** They are the seed of RFC-12 §11's phase-0 probes. |
| Not built: `installer_proof` and `api/install-info` endpoints, the hosted service, the Update button | **Dropped** (proof, install info) or **moved to phase 2** (service, button). `api/health` stays, as RFC-12 §8. |

**Why now.** The session-101 census: **29 of 36 live Studio nodes run an older build than 0.80.0**, several
10–30 releases back (0.47, 0.49, 0.59–0.65). Every operator today needs Node, Wrangler and a terminal (or a
coding agent) to install or update. That is the bottleneck, not release cadence.

**Design stance.** Verifiable first. Every behaviour below is stated as a law that an oracle can judge
(§7), and the engine is a pure planner plus a thin Cloudflare driver so the laws can be checked against a
fake Cloudflare at scale and against real Cloudflare in a sandbox account.

---

## 1. Goals and non-goals

**Goals**

1. A person with only a browser and a Cloudflare account installs a working Studio in their own account.
2. An installed Studio's owner clicks **Update** in Settings and is updated, with migrations, without a terminal.
3. Optionally, an owner turns on **automatic updates** that run in their own account, without any standing
   credential held by us.
4. The central service is a convenience, never a dependency: installs keep running if it disappears, and
   every install stays updatable by Wrangler and `npm run upgrade`.
5. Every step is checked by oracles before it ships (§7).

**Non-goals (for this plan)**

- Updating installs that carry local patches, `extensions.local.json` mods or `models.local.json`. These
  stay on `npm run upgrade`; the updater detects them and refuses (§5.4).
- Path-mounted installs (`MOUNT` set, a route on a zone the host app also uses). Install supports
  `workers.dev` and a custom subdomain only, as `self-host-plan.md` §2.2 ruled. The updater can update
  a path-mounted install, because updating never touches routes.
- Hosting blygs for people. We never run anyone's Studio.
- Any wire construct.

---

## 2. What the platform offers today (verified 2026-12-13)

Each row was settled by experiment against Venkat's personal Cloudflare account (throwaway Worker
`blyg-update-probe-tmp`, throwaway D1 and R2 bucket, all deleted) or by Cloudflare's docs, as marked.

| # | Question | Answer | How settled |
|---|---|---|---|
| 1 | Can a third-party OAuth client get R2 rights? | **Yes.** Scopes `workers-r2.write`, `workers-r2.read` exist. Bucket create/delete worked through the API. | Scope list (`GET /client/v4/oauth/scopes`, 410 scopes); live create/delete |
| 2 | Custom domains? | Scopes exist: `workers-routes.write`, `zone.read`, `dns.write`. **Not yet exercised on a zone** (would leave an Advanced Certificate behind); done in phase 0 on a test zone. | Scope list |
| 3 | Can an update keep existing secrets without reading them? | **Yes, but only if asked.** `keep_bindings: ["secret_text"]` on upload kept a random secret byte-for-byte (fingerprint matched). **Omitting it silently deleted the secret** on the new version (no error). | Live: legacy script PUT and the Versions API |
| 4 | Is there a non-deprecated deploy route with rollback? | **Yes.** `POST …/scripts/{name}/versions` then `POST …/deployments` (percentage strategy). The legacy script PUT is marked deprecated. Versions are immutable snapshots *including secret values*: redeploying an older version restored its secret. | Live |
| 5 | Can migrations be applied over HTTP so Wrangler still agrees? | **Yes.** `POST …/d1/database/{id}/query` with the migration SQL plus `INSERT INTO d1_migrations (name) …` in one request; `wrangler d1 migrations list` then showed it applied. | Live |
| 6 | Is a multi-statement migration atomic? | **Yes.** A migration whose second statement failed left no trace of its first statement and no ledger row. | Live |
| 7 | Does `d1_migrations` give us a lock? | Its `name` column is `UNIQUE`, so two writers racing the same migration cannot both record it; combined with (6) the loser's whole migration rolls back. Not a full job lock (§5.3). | Schema read live |
| 8 | Can a browser page call the Cloudflare API directly? | **No.** `api.cloudflare.com` rejects CORS preflight from a foreign origin (HTTP 400). The token endpoint allows only registered origins. So the engine runs server-side. | Live preflight |
| 9 | Public OAuth clients? | **Yes**, since 2026-06-03. Private by default; public after DNS TXT domain verification of the client URL; the switch to public is permanent. Authorization code only; PKCE S256 for public clients. Docs mention no Cloudflare review step. | Docs |
| 10 | Can a user choose which account to grant? | The consent screen offers account selection and read-only vs full access, and optional scopes can be declined. **How the client learns which account was granted is undocumented.** | Docs; phase 0 |
| 11 | Token lifetime, refresh tokens | Undocumented for self-managed clients. Discovery advertises `offline_access` and the `refresh_token` grant. Wrangler's first-party token: ~1 h access token plus a refresh token. | Docs, Wrangler config; phase 0 |
| 12 | Deploy to Cloudflare button | Exists. Provisions D1/R2 from `wrangler.jsonc`, runs migrations from the `deploy` script, **but clones the repo into the user's GitHub/GitLab account** and builds there. Fine for technical users; not the default. | Docs |
| 13 | Temporary accounts ("claim deployments") | Exist, 60-minute claim window. D1 capped at 100 MB, **R2 not supported**, platform keeps no access after claim. Not usable: the Studio needs R2. | Docs |
| 14 | Does `keep_bindings` keep what is serving? | **No.** It copies from the newest *uploaded* version, deployed or not, and works for every type (`plain_text`, `d1`, `r2_bucket`, secrets). A type not listed is dropped without an error; a binding sent explicitly replaces a kept one. After a rollback, or an operator's `wrangler versions upload`, keeping everything inherits the wrong version's settings. Hence §5.2's rule (session 101). | Live, 2026-12-14 |
| 15 | Do D1's HTTP API and comments behave as the engine assumes? | **Yes.** `INSERT … RETURNING` returns its row (the lock); a block comment holding `;` and `--` inside a string are fine; a last statement with no semicolon before a comment works with the engine's `\n;\n` join (Wrangler itself fails on such a file). A column added with a trailing comment breaks SQLite's schema text in every tool. | Live (`scripts/probe-cf-d1.ts`, 8/8) |
| 16 | Does a deploy serve at once? | **No.** A deploy or rollback took up to ~90 s to answer on workers.dev. The health check must wait for the new release to answer, or it rolls back healthy releases. | Live (`scripts/probe-cf-workers.ts`, 5/5) |

Rows 2, 10 and 11 need a test OAuth client, which needs a signed-in dashboard session: phase 0 (§9)
finishes them with a script (`scripts/probe-cf-oauth.ts`, below) and records the results here.

---

## 3. Architecture

```
GitHub release vX.Y.Z  ──►  release artifacts (worker.js, migrations, upload metadata,
                            release.json, SHA256SUMS, signature)
                                      │
                         ┌────────────┴─────────────┐
                         ▼                          ▼
           install.blygger.org                updater Worker in the
           (hosted engine, OAuth per job)     owner's account (opt-in, auto-updates)
                         │                          │
                         └──────────┬───────────────┘
                                    ▼
                       Cloudflare API (owner's account)
                                    ▼
                    Studio Worker + D1 + R2 (+ domain)
```

One **engine** (a TypeScript library, `src/installer/` or a sibling package) is used in three hosts:

1. **Hosted service** at `install.blygger.org` (install and manual updates). OAuth per job, nothing kept.
2. **Updater Worker** in the owner's account (automatic updates, opt-in). No dependency on us at run time.
3. **Node CLI** (`npm run cf-update`), the same engine for operators and for tests, and the fallback if the
   hosted service is gone.

The engine is split into a **planner** (pure: inputs are observed state plus a release; output is a list
of steps) and a **driver** (performs one step against Cloudflare and reports the observation). The planner
has no I/O, so it can be judged directly against a model; the driver is thin enough to check against a
fake and against real Cloudflare.

### 3.1 Why a hosted engine and not a browser-only page

A browser-only page holding the token would have been the strongest trust story, but row 8 rules it out.
The hosted engine is the next best: it receives an authorization code, exchanges it with the browser's
PKCE verifier, holds the token **in memory for one job only** (a Durable Object per job, no storage
writes of the token), requests no `offline_access`, and revokes the token at the end. The engine's code is
open source in this repo, so anyone can run their own copy with a **private OAuth client in their own
account** (row 9: private clients work for members of the creating account), trusting no one.

### 3.2 Where the hosted service lives

`install.blygger.org`, a Worker plus Durable Object. The OAuth client is created in the account that
owns `blygger.org` and made public after domain verification. **Decision for Venkat** (§10, Q1): which
Cloudflare account (personal or a Blygger-project account); several accounts are in play, so the target is pinned.

---

## 4. Release artifacts

Today each release ships `blygger-worker-X.Y.Z.tar.gz` (bundled `worker.js`, `migrations/`, generic
`wrangler.jsonc`), `release.json` (tag, versions, commit, artifacts) and `SHA256SUMS`. Add:

1. **`upload-metadata.json`** — the exact metadata Wrangler would send for this release (main module,
   compatibility date and flags, `exports`/cache settings, cron triggers, binding *shapes* with
   placeholders for installation IDs). Produced in CI by running `wrangler versions upload` against a
   local mock of the Cloudflare API (`CLOUDFLARE_API_BASE_URL`) and capturing the request, so Wrangler is
   the reference and we never hand-maintain a second copy of `wrangler.jsonc`'s meaning.
2. **`migrations.json`** — ordered list of `{ name, sha256, class }` where `class` is `additive` or
   `destructive` (declared in a header comment in each migration file; CI refuses an unclassified
   migration from the first release that ships this).
3. **Compatibility fields in `release.json`**: `schemaFloor` (the oldest migration this code can run
   against, for rollback), `upgradeFrom` (oldest release the engine will update from in one job),
   `requiredBindings` (names and types the code needs, e.g. a new secret).
4. **`release.json.sig`** — an Ed25519 signature over `release.json`, which lists every artifact's
   SHA-256. Workers verify Ed25519 with WebCrypto, so the updater Worker checks it without dependencies.
   The public key is pinned in the engine. Key generation and custody follow
   the maintainers' key policy (Venkat generates; the private key lives only in a GitHub Actions
   secret for the release job and in `.env.keys`). Signed from phase 1 (§10, Q2).
   **Key handover:** the signature carries a key id, and the engine and every updater Worker hold a
   *list* of trusted public keys from day one. A change of lead or a rotation is then a release, signed
   by the old key, that adds the new key, and a later release that drops the old one. No owner has to
   reinstall, and the private key never has to be handed over. The signing key, not the Cloudflare
   account, is the one thing in this design that outlives a change of maintainer.
5. **`stock-fingerprints.json`** — the SHA-256 of `worker.js` for this release, so the engine can tell a
   stock install from a modified one (§5.4).

---

## 5. Behaviour

### 5.1 Install (hosted)

1. Owner opens `install.blygger.org`, chooses a name and optionally a custom subdomain of a zone in
   their account.
2. OAuth consent (PKCE). Scopes: `account.read` (assumed; the exact id is checked in phase 0),
   `workers-scripts.write`, `d1.write`, `workers-r2.write`, and, only if a custom domain was chosen,
   `workers-routes.write` and `zone.read` as optional scopes. No `offline_access`.
3. Engine determines the granted account (row 10). If more than one account is granted, the owner picks
   one and the choice is shown in every later step.
4. Engine fetches and verifies the release (§4), then runs the plan: create D1 → apply all migrations
   (§5.3) → create R2 bucket → upload version with bindings and generated `COOKIE_SECRET` → set cron
   triggers → deploy → enable `workers.dev` or attach the custom domain → health check (§5.5).
5. **Owner password: pass-through.** The owner types `OWNER_PASSWORD` into the installer page and the
   engine passes it straight to the secret API, never logging or storing it (law U9). This is the
   design, not a stopgap (§10 Q4): the job's token already gives the engine more power than the
   password does. When ROADMAP row 18 (studio-set password, a salted hash in D1) ships on its own
   schedule, the installer can switch to a one-time setup code handed to the owner's browser in the
   final redirect's URL fragment, so the owner chooses the password on the Studio's first-run page.
6. Engine records an **install record** in the Studio's own D1 (`installer_meta`: account id, script
   name, D1 id, R2 bucket, domain, release, engine version). Nothing about the install is kept centrally
   beyond an anonymous job log (step names, durations, outcome; no account id, no domain).
7. Token revoked; job object deletes itself.

### 5.2 Update (manual)

1. Studio's existing update notice gains an **Update** button for the owner. It links to
   `install.blygger.org/update` with the Studio's origin; the engine reads `GET {origin}/api/install-info`
   (owner-authenticated, returns the install record and running version) via the owner's browser
   session, never with the owner's cookie on the server.
2. OAuth consent with the same scopes minus R2/domain unless the release needs them.
3. **Target check (law U6).** The engine refuses unless the granted account contains a Worker with the
   recorded script name whose bindings name the recorded D1 id. This is the guard against the
   wrong-account deploy that incident `2026-09-12-01` was about.
4. **Stock check (§5.4).**
5. Plan: acquire job lock → Time Travel bookmark of D1 recorded in the job log → apply outstanding
   migrations in order → upload version with `keep_bindings: ["secret_text", "secret_key"]` plus the
   release's required bindings → deploy → health check → record outcome in `installer_meta` → release
   lock → revoke token.
6. Destructive migrations (class `destructive`) need an explicit second confirmation naming them, and the
   engine shows the bookmark id with the one-line restore command.

**As built (session 101, studio branch `feat/web-install`):** the target is found by a **database proof**, not
by `install-info` and route matching: the Studio writes a one-time token into its own D1 (`installer_proof`)
at its owner's request, and the engine takes the one Worker whose serving versions bind a database holding
it (`src/installer/target.ts`). The update sends the serving version's readable bindings back explicitly and
keeps only secrets, and proceeds only when the newest uploaded version is the serving one or the engine's own
upload based on it; otherwise it refuses before any write (`src/installer/update-worker.ts`; row 14).

### 5.3 Migrations

- **Ledger:** Wrangler's `d1_migrations` table, unchanged, so `npm run upgrade` and the engine can take
  turns on the same install (verified, row 5).
- **One migration, one request:** the migration's SQL and its ledger insert are sent as one `/query` call,
  which D1 executes atomically (row 6). An interrupted job leaves the database at a migration boundary.
- **Job lock:** a row in `installer_meta` (`lock_holder`, `lock_expires`) taken with a conditional
  `UPDATE … WHERE lock_holder IS NULL OR lock_expires < now`. The ledger's `UNIQUE(name)` is a second
  line of defence (row 7).
- **Order and integrity:** the engine refuses if the ledger contains a name not in the release's
  `migrations.json`, a gap, or an applied migration whose file hash changed (renamed or edited
  migrations are how `hotfix-release-ordering` went wrong before).
- **Expand/contract rule for authors:** from the first release that ships `schemaFloor`, a release's code
  must run against the schema of the previous release (so a code rollback is safe), and destructive
  migrations land one release after the code stops using what they drop. Enforced by the N-1 check (§7.3).
- Large data migrations stay subject to D1's per-query limits; a migration that would exceed them is
  split by its author. The engine reports the D1 error verbatim and stops at the boundary.

### 5.4 Stock and modified installs

The engine reads the installed version's `worker.js` (`workers-scripts.content_read` is implied by
write) and compares its hash with that release's `stock-fingerprints.json`. A mismatch means local patches
or local extensions: the engine refuses and points to `npm run upgrade`. **Adoption:** a source install
whose running code is byte-identical to a stock release (an operator who never patched) is updatable;
`installer_meta` is created on first update from the observed bindings, with the owner confirming each
identified resource.

**Proposed session 101, waiting on Venkat:** a hash of the serving code cannot identify a stock install,
because source installs bundle their own code and would never match. Instead the Studio reports at build
time whether it carries local patches, local extensions or local models, and the engine refuses any that
reports one. Self-reported; a false report harms only the reporting install.

### 5.5 Health check and rollback

After deploy, the engine calls `GET {origin}/api/health` (new, public, returns `{version, schema}` and
whether a D1 read succeeded). Pass = version equals target and schema equals the last applied
migration. Fail = deploy the previous version id (row 4: this restores secrets too), mark the job
`rolled_back`, keep the schema (forward-only; the N-1 law makes this safe), and show the owner what
happened. Gradual deploys (10% → 100%) are possible with the percentage strategy but need two versions
compatible with one schema; deferred to phase 5.

### 5.6 Automatic updates (opt-in)

Only in the owner's account, with no credential held by us:

1. At opt-in, a hosted job (with `account-api-tokens.write` as an extra optional scope, explained on the
   consent page) mints an **account-owned API token** limited to Workers Scripts Edit and D1 Edit on
   this account, and deploys a small **updater Worker** that holds it as a secret. The main Studio has
   no deployment credential; it reaches the updater through a service binding that accepts one request:
   "consider updating".
2. The updater runs the same engine daily: fetch release feed → verify signature (§4, mandatory here)
   → apply only if the release is at least `delay_days` old (default 3, so a bad release can be pulled
   first), contains no `destructive` migration, and the stock check passes → health check → rollback on
   failure → write the outcome where the Studio's update notice shows it.
3. Anything outside that envelope (destructive migration, modified install, failed health check twice)
   turns into a manual-update notice. Turning auto-updates off deletes the updater and revokes its token.

A compromised Studio cannot use the token (it is in another Worker) and can only ask the updater to
install a signed release, which is the worst it can do.

### 5.7 Side paths (cheap, for technical operators)

- **Deploy to Cloudflare button** on the README and `blygger.org/start/`: needs the `deploy` script to
  apply migrations first (`wrangler d1 migrations apply DB --remote && wrangler deploy`) and a
  `.dev.vars.example` naming the secrets. Updates then come from the user's own repo copy.
- **`npm run cf-update`**: the engine from a terminal with an API token, for operators who prefer it and
  as the fallback if `install.blygger.org` is gone.

---

## 6. Security

| Threat | Control |
|---|---|
| Central service compromise | No stored tokens; per-job memory only; no `offline_access`; token revoked at job end. Worst case is tampering with jobs in flight during the compromise. Signature check in the engine *and* in the updater Worker limits what code can be deployed. |
| Wrong target | Law U6 target check; the account and script name are shown before any write. |
| Tampered release | SHA-256 per artifact from `release.json`; Ed25519 signature over `release.json` (mandatory for auto-updates). |
| Secret loss | `keep_bindings` always sent; law U3 oracle; the live probe showed omission deletes silently, so this is a release-blocking check. |
| Data loss | Atomic migrations, Time Travel bookmark before each job, destructive migrations need a second confirmation and are never auto-applied. |
| Replay / CSRF on the update link | OAuth `state` bound to the job; the job id is single-use; `install-info` read through the owner's session in the browser only. |
| Concurrent jobs | Job lock plus ledger uniqueness (law U5). |
| Credential in logs | Job log schema has no free-text fields from Cloudflare responses that could echo tokens; law U9 scans logs and DO storage. |

Operators are told plainly on the consent page that authorizing a deploy gives the service power over
their Studio and its data for the length of the job.

---

## 7. Verification: laws, oracles and live checks

The engine is built test-first under the Studio's oracle regime (`blygger-studio/docs/oracle-tests.md`,
the pinned `@tanstack/oracles` framework). RFC-9's verification budget puts installer and updater work in
the **full tier**: it can lose or corrupt data and it handles credentials.

### 7.1 Laws

| Law | Statement | Authority |
|---|---|---|
| U1 data preservation | For any history of installs, updates, interruptions and retries, every row present before a job is present after it, except rows a `destructive` migration's declared contract removes. | §5.3 |
| U2 ledger exactness | After any job, the applied migrations are exactly a prefix of the release's `migrations.json`, with no gap, no duplicate and no name outside the list; Wrangler's `migrations list` agrees. | §5.3, row 5 |
| U3 binding preservation | After an update, the set of bindings is the pre-update set plus the release's `requiredBindings`; every pre-existing secret's fingerprint is unchanged. | §5.2, row 3 |
| U4 convergence | Interrupting a job after any driver step and rerunning it reaches the same observable state as an uninterrupted run. | §5.3 |
| U5 mutual exclusion | Two jobs started together on one install never interleave migrations; exactly one proceeds, the other reports the lock. | §5.3 |
| U6 target fidelity | The driver issues no write to any resource not named in the install record (or, at install, not created by this job). | §5.2 |
| U7 rollback safety | After a failed health check, the running version is the pre-job version and passes its own smoke tests against the post-job schema. | §5.5 |
| U8 integrity | The engine deploys no artifact whose hash or signature does not verify. | §4 |
| U9 no residue | After a job, no token is present in DO storage, job logs or `installer_meta`. | §6 |
| U10 stock detection | A modified `worker.js` is never updated by the engine; a byte-identical stock one is never refused. | §5.4 |

### 7.2 Oracles (fake Cloudflare)

- **Model:** a pure state machine over `{ ledger, schema, rows, versions[], activeVersion, bindings,
  secretFingerprints, lock, domains }`. Independent of the planner (ORC-002): it applies migrations by
  name from the fixture list and tracks bindings as sets.
- **Production driver:** the real engine against **FakeCloudflare**, an in-process implementation of the
  endpoints the driver uses (scripts/versions/deployments with `keep_bindings` semantics as observed in
  row 3, D1 `/query` backed by real SQLite with per-request transactions as observed in row 6, R2
  buckets, domains, secrets). Faults are injected at every endpoint: errors, timeouts, success-then-lost
  response.
- **History grammar:** install(v), update(v→w), crash-after-step(k), retry, concurrent-update, manual
  Wrangler deploy in between, operator adds a secret, operator edits a migration file (must be refused),
  rollback, health check fails.
- **Refinement check:** after each history, the fake's observable state equals the model's; laws U1–U10
  hold. Mutants (the framework's gap check) target the planner's ordering, the lock condition, the
  `keep_bindings` list, the target check and the stock check.

### 7.3 Keeping the fake honest

- **Live contract suite** runs a small fixed set of histories against real Cloudflare: the row 3–7
  experiments, made permanent as `scripts/probe-cf-deploy.ts`. If real Cloudflare and the fake disagree
  on any observation, the fake is wrong and the release is blocked. **Run by hand before each engine
  release** with a maintainer's `wrangler login`, on throwaway resources it deletes (§10, Q3). No
  Cloudflare credential is held in CI. A sandbox account with a CI-held token, for a nightly run, is
  added only when it becomes necessary; the expected trigger is phase 5, when updates run unattended.
- **Wrangler as reference:** the engine's upload metadata for a release must equal the metadata captured
  from Wrangler (§4.1) modulo installation ids; its migration ledger must be read back identically by
  `wrangler d1 migrations list`.
- **N-1 compatibility (release gate):** CI installs release N-1 with seeded data on local D1, applies
  release N's migrations, then runs N-1's smoke suite against the new schema (law U7). Extends
  `scripts/verify-upgrade.ts`, which already does a version of this for the git path from 0.8.3.
- **Upgrade matrix:** each release is updated from each of the last K stock releases (K set by
  `upgradeFrom`) with the engine against the fake, data seeded from the oracle fixtures.

### 7.4 Browser and live checks

- Playwright drives the hosted installer against FakeCloudflare (consent stubbed) end to end, then the
  Studio's first-run page with the setup code.
- Before launch: one real install and one real update on a sandbox account by a person, recorded.

---

## 8. Studio changes

- `GET {mount}/api/health` (public; version, schema head, D1 reachable).
- `GET {mount}/api/install-info` (owner; install record, running version, stock fingerprint).
- `installer_meta` table (migration).
- Update notice: **Update** button, last update outcome, auto-update toggle and status.
- Later, once row 18 ships: a first-run page that takes the setup code (§5.1 step 5).
- Release build: `upload-metadata.json`, `migrations.json`, compatibility fields, signature,
  `stock-fingerprints.json`; migration class headers and their CI check.

---

## 9. Phases

| Phase | Content | Exit check |
|---|---|---|
| 0 | Finish the platform questions: rows 2, 10, 11 with a private test OAuth client (`scripts/probe-cf-oauth.ts`: local PKCE flow, then account discovery, token TTL, refresh with and without `offline_access`, custom domain on a test zone, revoke). Make the row 3–7 experiments a script (`scripts/probe-cf-deploy.ts`) that later becomes the live contract suite. | §2 table has no open rows |
| 1 | Release artifacts (§4) and the N-1 gate | CI produces and verifies them on a tag; N-1 passes for the current release |
| 2 | Engine: planner, driver, FakeCloudflare, model, oracles U1–U10 | Oracles and gap check green; live contract suite agrees with the fake |
| 3 | Manual updates: hosted service, Studio button, `api/health`, `api/install-info`, `npm run cf-update` | A real stock install updated from two releases back on a sandbox account; venkateshrao node updated by the button |
| 4 | Install: hosted installer (password pass-through), Deploy button side path, `blygger.org/start/` | A person with only a browser installs; Playwright run green |
| 5 | Automatic updates: updater Worker, minted token, delay window, gradual deploy | Two consecutive releases auto-applied on a sandbox install; a deliberately failing release rolled back |

Phases 1 and 2 are the bulk of the work and can run in parallel. Phase 3 is where operators feel it, and
it reaches today's stock installs; source installs with patches stay on `npm run upgrade`.

---

## 10. Open questions

**For Venkat**

1. ~~Which Cloudflare account owns `install.blygger.org` and the public OAuth client?~~ **Ruled
   2026-12-13: Venkat's personal account** (where `blyg.blygger.org` already runs). Not a lock-in: no
   installed Studio stores our client id or a token from us, so a successor creates a new OAuth client in
   their own account, re-verifies the domain and redeploys; the `blygger.org` zone can be moved between
   accounts. Making a client public is permanent, but only for that client.
2. ~~Sign releases from phase 1, or checksums only at first?~~ **Ruled 2026-12-13: sign from phase 1.**
3. ~~A sandbox Cloudflare account with a CI-held token for the live suite?~~ **Ruled 2026-12-13:
   manual until necessary.** An API token can be scoped to an account but not to particular Workers,
   so a CI-held token in the personal account could reach every live Worker there.
4. ~~Does row 18 move ahead of phase 4?~~ **Ruled 2026-12-13: only if logically necessary, and it is
   not.** During a job the engine already holds a token that can read and write the Worker and its D1,
   so seeing the password it passes straight to the secret API adds no power it lacks. The pass-through
   (never logged, never stored) is the design, not a stopgap; §5.1 step 5's setup code becomes an
   improvement for when row 18 ships on its own schedule.
   **Reversed 2026-12-23 for RFC-12's design (Venkat, on Kyle's proposal on #243):** RFC-12 drops the
   pass-through so the engine never sees a password, which makes row 18 a prerequisite of phase 3
   (RFC-12 §12, Q4).

**For Kyle (oracle design)**

5. Is FakeCloudflare plus a nightly live contract suite enough independence for ORC-002, or should the
   driver's observations be judged only against the live suite?
6. Where should FakeCloudflare's D1 come from: real SQLite per request (simple, matches row 6), or
   Miniflare's D1 (closer to production, slower)?
7. The upgrade matrix and N-1 gate add CI time; which lane (required Check, release-only, nightly)?
8. Should the engine live in `blygger-studio` (shares the release build and oracles) or in its own repo
   (smaller blast radius for a service that touches other people's accounts)?
