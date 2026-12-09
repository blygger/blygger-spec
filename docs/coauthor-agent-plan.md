# Coauthor: a writer/editor agent for a blyg (design, draft)

Session 97, 2026-12-08, Opus 5.5 with Venkat. **Status: draft. Nothing is built.**
Every decision is answered (§11). Nothing is built until Venkat says go on C0.

Coauthor drafts and copyedits for a blyg through the studio's own OAuth. It runs on a
persistent machine, and other agents can hand it work: the robotics project sending notes
and a video, Venkat asking for a post, a copyedit pass on an existing item. It writes under
the owner's name until multi-author ships. After that, what it wrote can be credited to it.

**Two halves, kept apart (D1).**
- The **agent** is public reference code under the blygger org, and anyone can run it.
- The **blyg folder** is the owner's own private repository: voice, configuration,
  materials and job records. Venkat's is `Publishing/vgr-blyg/`.

The split is the recommended pattern for every operator (§3).

## 1. What already settles most of this

No new protocol is needed. Every hard question is already ruled:

- **#38, #39.** The protocol never asks who acted. An agent at the studio is a
  third-party tool holding a scoped token. #39's reference agent is this contract:
  - write: #31's tokens
  - read: the state plane plus a read scope
  - signals: polling, not webhooks
  - provenance: `generated[]`

  Its intelligence is pluggable. Here, the intelligence (model, voice, house style) is
  what the blyg folder plugs in. The reference code stays the contract and the harness,
  as #39 wanted.
- **tn-6 §5.6 item 2: the token scope decides the byline.**
  - A draft-only token means a human approves and publishes. The item carries **the
    human's byline and one `generated[]` span naming the model**. That is "under my name,
    for now", and it is honest as ruled.
  - A publish-scope token means the agent's own byline with `operator`. That is the M5
    future.
- **#66(b), the official blyg.** The accountable human who commissioned and approved the
  text is the byline, with a whole-item generated span. Same pattern, already in use.
- **#115 (row 145): corrections are not generation.** A proofread fix the author accepts
  publishes undisclosed. A pass that rephrases is generation. The copyedit job is built on
  this line (§6.2).
- **#37.** Text generated elsewhere reaches the studio as `[TK]impyrt <model>=…[/TK]`.
  Publishing strips the marker and emits the `generated[]` span. Since contract 7.0.0, a
  client cannot send `provenance` itself.
- **tn-6 §5.6 item 4.** No pin or withdraw for agent tokens by default.

## 2. Shape

```
owner's machines (online or not)          rendezvous             persistent host (VM or desktop)
────────────────────────────────          ──────────             ──────────────────────────────
Publishing/vgr-blyg/ (git, Dropbox) ──push──▶  GitHub  ──pull (read-only deploy key)──▶  coauthor service
  config, voice/, inbox/, jobs/              (private)                                     │
coauthor CLI ── materials, job calls, reports over HTTPS ──────────────────────────────▶ jobs, MCP, REST
other agents (robotics…) ── MCP / REST, or drop into inbox/ ───────────────────────────▶ │
                                                                                           ▼
                                                                       studio REST {mount}/api
                                                                       OAuth: owner:read + owner:draft
```

- **The agent host** runs one Node service under systemd. For Venkat this is an exe.dev
  VM named `coauthor`, per the exe.dev policy. Any always-on machine works, a desktop
  included.
- **The blyg folder** lives on the owner's machines and may be offline. A git remote is
  the meeting point, so the agent never depends on the laptop being up.
- **The agent never writes to the blyg folder.** Its deploy key is read-only, and job
  reports come back through the CLI (§3.3). A prompt-injected job therefore cannot edit
  the voice or configuration that later jobs trust.

## 3. The pattern: a blyg folder plus an agent host

### 3.1 The blyg folder (`Publishing/vgr-blyg/`, private repo `vgururao/vgr-blyg`)

```
vgr-blyg/
  coauthor.json       blygs (node URLs, mounts), agent host URL, models (§5), notifications
  voice/voice.md      the owner's voice: diction, what never to say, openings and closings
  voice/examples/     optional pinned exemplar items (ids), beside live retrieval (§7)
  style/house.md      house style: spelling, vocabulary (blyg, Blygger), the othering rule
  inbox/<slug>/       work dropped by the owner or other agents: brief.md plus small materials
  jobs/<job-id>.md    reports pulled back by the CLI: what was done, draft link, ledger lines
  .gitignore          large media (video, audio) and .env
  .env                Dropbox-ignored and gitignored: the local CLI's caller token only
```

- **Credentials never enter git.**
  - `coauthor.json` names keys by pointer: a registry plus a key name.
  - The values live in the agent host's `.env` (`chmod 600`) and in `Code/.env.keys`.
  - The studio OAuth grant belongs to the agent and lives only on the host.
  - The folder's own `.env` holds the one caller token the local CLI uses. It is
    Dropbox-ignored (security policy Rule 6).
- **Other agents** have two ways in:
  - call the agent directly (§8)
  - when they work on the same machine and the host is unreachable, write
    `inbox/<slug>/brief.md` and their materials. The robotics project would do this from
    `phyint/`.
- **Large materials** (video, audio) never go into git. The CLI uploads them to the host
  when it is online, and until then they wait in `inbox/`.
- **This folder becomes the home of Venkat's personal blyg deployment** when there is
  one, as `Code/CLAUDE.md` anticipates for `Publishing/`.

### 3.2 The reference agent (`blygger/blygger-coauthor`, public)

- **Contents:** the harness, job kinds, prompt templates, the studio client, provider
  adapters, the MCP and REST interface, the CLI, the systemd unit and a provisioning
  script.
- **No owner data.** It reads the blyg folder's path from its environment.
- **Always the latest design** (Venkat's requirement, D8):
  - **Code.** The host tracks the reference repository's releases. A daily systemd
    timer runs `coauthor upgrade` (D9): it fetches the newest release tag, installs,
    runs the checks, and restarts only if they pass. Otherwise it stays on the running
    version and reports the failure on Telegram. It never upgrades in the middle of a
    job. Owner data is in another repository, so an upgrade never conflicts with it.
    This upgrades the agent's code only. OS security patches are Ubuntu's own
    unattended-upgrades and are not the agent's business.
  - **Job-kind instructions** (what a copyedit is, the #115 line, the `impyrt` wrapping)
    are reference files in the agent repository and update with it. The blyg folder's
    `voice/` and `style/` layer on top, never replacing them.
  - **The studio contract.** `blygger-coauthor` is a dependent subproject of the
    studio, never shipped with it. Each coauthor release declares the **minimum studio
    version** it needs, as `minStudio` in its package metadata and in its release notes,
    and depends on `@blygger/sdk` through a matching version range. At the start of
    each job the agent reads the node's `GET /capabilities` and version. If the node is
    below `minStudio`, it refuses with a message naming both versions rather than
    guessing. A newer studio does not break it.
  - **The repository** is a fifth blygger org repository beside spec, studio, org and
    com. The ROADMAP gains an area `coauthor` when the repository exists.
- **The design itself** is this document. It moves into the agent repository's `docs/` at
  C0, and becomes `tn-5` after it runs (#39).

### 3.3 The local CLI (`coauthor`)

The CLI is part of the reference package and runs on the owner's machines:

- `coauthor submit <inbox/slug>` uploads the brief and materials and returns a job id.
- `coauthor sync` does three things:
  - submits anything new in `inbox/`
  - pulls finished reports into `jobs/`
  - commits and pushes the folder
- `coauthor status`, `coauthor revise <job> "…"` and `coauthor grant` (§4) cover the rest.

## 4. Authorization to the blyg

- **REST, not MCP, toward the studio.** The SDK is typed, media upload is multipart, and
  an MCP grant cannot call REST anyway. The resource is
  `https://venkateshrao.com/blyg/api`, requested explicitly as `client-access.md` requires.
- **Grant.** OAuth authorization code with S256 PKCE.
  - The agent registers as a client named `coauthor` through
    `{mount}/studio/auth/oauth2/register`.
  - Its callback is `https://coauthor.exe.xyz/oauth/callback`, which stays behind the
    exe.dev login.
  - `coauthor grant` opens the consent page on the owner's studio. The password is only
    ever typed there (#31, #52 invariant 1).
- **Scopes: `owner:read` and `owner:draft`, nothing else.**
  - No `owner:publish`: the owner publishes, which also keeps the byline theirs.
  - No `owner:manage`.
  - No `owner:private` (D4). Private items stay invisible to the agent, as the studio
    guarantees.
- **The 30-day ceiling.** A grant ends no later than 30 days after the owner session that
  approved it, and refreshing cannot extend it. The agent sends a Telegram warning 5 days
  ahead (D5). On expiry, jobs queue and wait; nothing fails silently.
- **One grant per blyg.** For v1 that is venkateshrao only (D3).

## 5. Models: provider-neutral, Sonnet by default

- **Configuration.** `coauthor.json` maps each function to a provider, a model and a key
  pointer, in the shape of the studio's `models.json`:

  ```json
  "models": {
    "write":    { "provider": "anthropic", "model": "claude-sonnet-5-5", "key": "ANTHROPIC_KEY_BLYGS_VENKATESHRAO" },
    "copyedit": { "provider": "anthropic", "model": "claude-sonnet-5-5", "key": "ANTHROPIC_KEY_BLYGS_VENKATESHRAO" },
    "vision":   { "provider": "anthropic", "model": "claude-sonnet-5-5", "key": "ANTHROPIC_KEY_BLYGS_VENKATESHRAO" }
  }
  ```

- **Adapters.**
  - `anthropic` uses the official `@anthropic-ai/sdk` with adaptive thinking, streaming,
    and the server-side refusal fallback (`fallbacks: "default"`) for Sonnet 5.5.
  - `openai` uses the official OpenAI SDK, added when a key is configured.
  - Any other provider is one adapter file behind one interface: messages in, text and
    tool calls out, images accepted.
  - The model each job used goes into `[TK]impyrt <model>=…[/TK]`, so the disclosure is
    right whichever provider wrote the text.
- **Workflow first, not an open-ended agent.** A job is a code-orchestrated pipeline of a
  few model calls: gather, outline, draft, self-check. A tool loop runs only inside the
  gather step (search the blyg, read items). This:
  - keeps providers interchangeable, since there is little tool-calling behaviour to port
  - keeps cost predictable
  - keeps every studio write in deterministic code, not in model tool calls
- **Venkat's key** is `ANTHROPIC_KEY_BLYGS_VENKATESHRAO`, the personal blyg key the
  venkateshrao Worker already uses (D2). Under the one-key-per-org rule for blygs, it is
  the personal org's key, so the VM is a new deployment location, not an exception. At C0
  the VM joins its row in `devops/warnings-keys.md` ("rotate all together"). Other
  operators may use any key.
- **Not Managed Agents.** The pattern runs the agent on the owner's own persistent machine
  with any provider, so Anthropic-hosted sessions do not fit.

## 6. Job kinds

### 6.1 `write`: a new post from a brief and materials
1. **Gather.** Read the materials, and search the blyg for related items so it can link
   to them with `[[id]]`.
2. **Draft** in the owner's voice (§7).
3. **Create a draft item** through the API. The kind (thread or fragment) follows the
   length rules. The whole agent-written body is wrapped `[TK]impyrt <model>=…[/TK]`, so
   when the owner publishes it carries a whole-item `generated[]` span. Stills are
   uploaded and attached to the never-published draft, which `owner:draft` allows.
4. **Questions** for the owner go inside the draft as comments to self,
   `/* coauthor: … */`, which never reach a public page.
5. **Report** the draft link to the caller, and to the owner by Telegram.

### 6.2 `copyedit`: a pass on an existing item (draft or published)
The pass is split by #115:
- **Corrections** (spelling, punctuation, grammar, house style, broken links) are applied
  as plain edits with no disclosure, as an accepted spellcheck is.
- **Rephrasings** follow a per-job flag (D6):
  - `mode: "suggest"` (the default) leaves each one as a `/* coauthor: suggest "…" */`
    comment beside its sentence.
  - `mode: "auto"` makes the edit. Under #115 a rephrasing is generation, so each
    rewritten span is wrapped `[TK]impyrt <model>=…[/TK]` and publishes disclosed.
    "Just make the edits" still never means undisclosed rewording.

  Corrections are applied plainly in both modes.
- **Safety.**
  - Every edit is a conditional write on the item's revision.
  - If the working copy is dirty (the owner is mid-edit), the job refuses and says so.
  - It never publishes. The undo is *discard changes*.
  - The change note is drafted as `copyedit: …`.

### 6.3 `revise`: follow-up on the agent's own draft
This reads the owner's replies in `/* coauthor: … */` comments and any `revise`
instructions, and edits the same draft.

### 6.4 Video and other media
The studio hosts images only (5 MiB). PDF attachments are row 169, unbuilt, and there is
no video. So the agent:
- pulls keyframes (`ffmpeg` scene detection) and reads them as images
- transcribes any speech locally (`whisper.cpp`)
- uploads the 1–4 best stills as media on the draft
- links the video if the caller gives a public URL (the studio's embeds render a YouTube
  link as a player on public pages)

### 6.5 Not in scope for v1
- Publishing, pinning, withdrawing, settings and subscriptions.
- Writing on its own initiative. That is the Agentic digest's ground (row 168).
- Acting on mentions.
- Private items (D4).

## 7. Voice

- `voice/voice.md` and `style/house.md` come from the blyg folder. They are written with
  the owner and edited by hand, never by the agent.
- Retrieved examples are the 5–8 published items nearest the brief, read live through
  `owner:read`, plus any pinned in `voice/examples/`.
- No fine-tuning and no stored embeddings in v1.

## 8. The interface other agents use

- **MCP server** at `https://coauthor.exe.xyz/mcp` (Streamable HTTP), with tools:
  - `submit_job({kind, brief, materials[], blyg, item_id?, length?, mode?})` returns `job_id`
  - `job_status(job_id)`
  - `list_jobs({state?})`
  - `add_material(job_id, …)` for large files
  - `revise_job(job_id, instructions)`
  - `cancel_job(job_id)`
- **REST** at `/jobs`: the same operations, used by the CLI.
- **Authentication, two layers.** The exe.dev policy requires the app to authenticate
  even behind the proxy.
  1. exe.dev's gate. A machine caller uses `ssh-key generate-api-key --vm=coauthor --exp=30d`.
  2. A per-caller bearer token issued by the agent (`robotics`, `venkat-cli`, …). Every
     job records who asked for it.
- **Materials** come as text inline, files multipart, or URLs the agent fetches. Each job
  has a size limit, and materials are deleted 30 days after a job closes.
- **Notifications (D5): Telegram.**
  - Sending email from the VM easily would need either a Gmail credential, which is
    account-scoped and so forbidden on a VM, or a new transactional-mail account and key.
    Neither is easy, so Telegram it is.
  - The channel is a dedicated bot (its token project-scoped, in `Code/.env.keys` and the
    VM's `.env`) messaging Venkat's chat.
  - It reports: draft ready, job failed, grant expiring.
  - An email adapter can be added later behind the same notifier interface.

## 9. The ledger, so credit can move later

Every write the agent makes is recorded on the host:

```
(job_id, caller, kind, blyg, item_id, revision_before, revision_after,
 role: 'writer' | 'editor', words_written, words_changed, model, at)
```

- When the owner publishes, the agent records `version` by polling.
- The ledger is copied into `jobs/` reports by `coauthor sync`.
- Nothing is credited on the wire before M5.

**When multi-author M5 ships:**
- Coauthor becomes an `agent:` person with `operator` set to the owner and `model`
  declared (tn-6 §5.6 item 1).
- **Writer credit.** `author_id` on items it wrote can be reassigned to it.
  - Stored bylines are frozen per version, so **past versions keep the owner's byline**.
    That is correct, since they were published under it.
  - The credit appears from the next version. The ledger lists the candidates for a
    maintenance republish.
- **Editor credit** is in no plan yet, because `author_id` is single. Two candidates:
  - (i) a changelog-note convention, `copyedit: … (coauthor)`, which needs nothing new
  - (ii) an `editors` member in the studio's `author` grammar, which reaches the wire

  Recommended: (i) now, and (ii) taken to Fable with the M5 round (identity semantics,
  #58).

## 10. Security and blast radius

- **The studio token** can read drafts, reading material and settings, and can write
  drafts and media. It cannot publish and cannot see private items. The worst case from
  prompt injection is a bad draft the owner sees first.
- **The blyg folder is read-only** to the agent, so injected text cannot rewrite the
  voice or configuration.
- **Inputs are untrusted:** materials, archive items, reading items. They are data in the
  prompt. There is no shell over caller input. `ffmpeg` and `whisper` run with fixed
  arguments.
- **No account-scoped credential on the host** (exe.dev policy). It holds only:
  - two read-only deploy keys (the agent repository and the blyg folder)
  - the per-org blyg Anthropic key
  - the Telegram bot token
  - optional provider keys

  `ssh exe.dev whoami` must fail from the VM, checked on a timer.
- **Revoking** the grant in the studio's Client access page cuts the agent off at once.

## 11. Decisions

**Answered (Venkat, session 97):**
- **D1** The agent is public reference code under the blygger org. Owner data lives in a
  private blyg folder, `Publishing/vgr-blyg/`, which is also where other agents can put
  materials. The recommended pattern is a local blyg folder plus an agent on a persistent
  machine. Agents built on the reference always pull its latest design.
- **D2** API keys. Sonnet 5.5 by default, with room for OpenAI or any provider. Venkat's
  deployment uses the venkateshrao blyg key; other deployments need not share one.
- **D3** venkateshrao.com/blyg only.
- **D4** No private access for now.
- **D5** Email if easy, otherwise Telegram. Email is not easy from a VM (§8), so Telegram.
- **D7** "coauthor" for now: repository `blygger/blygger-coauthor`, CLI and service
  `coauthor`, VM `coauthor`.

- **D6** Copyedit rephrasings follow a flag: `suggest` uses comments, `auto` makes the
  edits (as disclosed spans, by #115). The default is `suggest`.
- **D8** The latest design comes from the blygger org repository
  `blygger/blygger-coauthor`, with its own releases. It is a dependent subproject: it
  does not ship with the studio, and each release may require a minimum studio version
  (`minStudio`, checked through `/capabilities`).
- **D9** The host upgrades the agent's code itself, daily, with the checks gating the
  restart. The OS is out of scope.

## 12. Build order

| Step | What | Done when |
|---|---|---|
| C0 | `blygger-coauthor` and `vgr-blyg` repositories scaffolded; VM `coauthor`, systemd, read-only deploy keys, key placement, Telegram bot, inventory entries | `whoami` fails from the VM; health page behind the exe.dev login |
| C1 | OAuth client: register, PKCE grant, refresh, expiry warning | A grant on venkateshrao with `owner:read owner:draft`, visible and revocable in Client access |
| C2 | Job queue, REST, caller tokens, CLI `submit`/`status`/`sync`, Telegram notifier | A job from `vgr-blyg/inbox/` returns an id; its report lands in `jobs/`; Telegram says so |
| C3 | `write` with text materials, voice, `impyrt`, comments to self; the Anthropic adapter | A draft on venkateshrao; once Venkat publishes it, it shows his byline and one whole-item generated span |
| C4 | MCP over the same operations | A Claude Code session in `phyint/` submits a job through MCP |
| C5 | Video and images | The robotics example end to end |
| C6 | `copyedit` and `revise` | Corrections applied plainly, suggestions as comments; refused on a dirty working copy |
| C7 | Ledger observation; `upgrade`; the OpenAI adapter | The ledger names the published version; an upgrade from one tag to the next on the VM |

A ROADMAP row is added when C0 starts: area `studio` until the repository exists, then
its own.
