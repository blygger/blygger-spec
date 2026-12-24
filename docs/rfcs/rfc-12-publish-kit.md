# RFC-12 publish kit (staging, delete after publication)

Staged session 107, 2026-12-23, while Kyle Mathews answers the review points
([studio#243 comment](https://github.com/blygger/blygger-studio/issues/243#issuecomment-8006846616)).
Nothing here is live. The order follows the RFC publish sequence (ids first, then the issue, then
header links, push, publish).

**Why the map entry waits here and not in `docs/blyg-published.json`.** `publish_blyg.py` run with no
flags creates a draft for every entry without an id and then publishes and pins it. An entry added
early would go out pinned the next time anyone published a post without `--only`.

## 0. Before starting

- [x] Kyle's answers folded into `rfc-12-studio-update-command.md` (session 108, from
  [his reply](https://github.com/blygger/blygger-studio/issues/243#issuecomment-8021655393)): all seven points
  accepted, Q2/Q4/Q5 updated, P11–P12 added.
- [x] Kyle's answer on the model: drafted with a model he asks not to name. The entry below has
  `"model": null, "generated": true`, which `publish_blyg.py` (session 108) publishes as one bare `impyrt`
  span, so `generated[]` names no model.
- [ ] Venkat's ruling on Q4 (row 18 before phase 3): Kyle proposes settling it in the RFC; Venkat had said
  he would rule in the comment period. Either way the text stands as written.
- [x] Q2 (sandbox account) answered in the RFC text: Blygger Sandbox, `b9ea8fa1f0f372be9193c5cd595e18b2` (2026-12-23). Recorded in `Code/devops/warnings-keys.md` → *Cloudflare accounts*.
- [ ] Close date fixed. Proposed: **2027-01-23** (one month). It goes in three places: the map note, the header, the issue title.
- [ ] Venkat's go for each outward step: the push, the issue, the pinned publish, and the blygger.org deploy.

## 1. Map entry

Add this to `items` in `docs/blyg-published.json`, after RFC-11's entry:

```json
{
  "file": "docs/rfcs/rfc-12-studio-update-command.md",
  "model": null,
  "generated": true,
  "pin": true,
  "notes": {
    "first": "RFC-12 open for comment until 2027-01-23.",
    "revision": "RFC-12 revised during its comment period."
  }
}
```

`notes.first` must keep that exact sentence, because `sync_spec.py` parses it for `/rfcs/`.

Then, from `blygger-org/`:
1. `./publish_blyg.py --only docs/rfcs/rfc-12-studio-update-command.md --dry-run`, which must print only "would create";
2. the same command with `--create`, which records the id in the map.

## 2. Comment issue (blygger-spec, label `roadmap`)

Title: `RFC-12 comments: an update command for Studio (closes 2027-01-23)`

```markdown
RFC-12 is open for comment until **2027-01-23**.

- **Read it:** https://blyg.blygger.org/t/{ID}/ (source: [`docs/rfcs/rfc-12-studio-update-command.md`](https://github.com/blygger/blygger-spec/blob/main/docs/rfcs/rfc-12-studio-update-command.md))
- **What it covers:** how a Studio install is updated, from one terminal command now to opt-in automatic updates later. It is client tooling, with no wire construct.
  - **Phase 1:** `npx @blygger/studio-update` (name is a placeholder). It adopts a stale install, refuses code that isn't a stock release, takes a D1 restore point, jumps along upgrade paths CI has tested, and rolls back by itself if the new release is unhealthy.
  - **The engine:** a reconcile loop that observes, takes one step and observes again. An interrupted update is simply run again.
  - **Releases:** one signed manifest per release, a signed release index with withdrawal, a stock index of bundle hashes, and CI gates (N-1, remote D1, an upgrade matrix).
  - **Later phases:** an Update button in Settings (2), browser sign-up (3), automatic updates with a staged rollout across installs (4), and automatic promotion (5).

  Written by Kyle Mathews on [blygger-studio#243](https://github.com/blygger/blygger-studio/issues/243) in response to the web install and update plan.
- **The questions that matter most** are in its §14. The main ones: whether to keep a second confirmation before destructive migrations, and how an install with local extensions or patches is identified and updated.

**How to comment.** If you run a blyg, respond to the item from your own blyg: a stub is a comment, a partial quote names the passage you're answering, and a fork of the pinned version is a counter-proposal. Responses show under the item. If you don't run a blyg, comment here.

At the close, the RFC is ruled on and promoted to a technical note.
```

## 3. Header

Replace the header's first sentence with:

```markdown
**Request for comments · non-normative · OPEN FOR COMMENT until 2027-01-23 on
[blyg.blygger.org](https://blyg.blygger.org/t/{ID}/) (#66); without a blyg, comment on
[blygger-spec#{N}](https://github.com/blygger/blygger-spec/issues/{N}) · published session {S}, {DATE}.**
```

Then commit and push blygger-spec, because the footer links the GitHub source.

## 4. Publish

1. `./publish_blyg.py --only docs/rfcs/rfc-12-studio-update-command.md --dry-run`, which must print only "would publish".
2. The same command without `--dry-run`. This pins v1, and the pin can't be undone.
3. Commit the map. Run `blygger-org/deploy.sh` so `/rfcs/` lists the RFC, then commit the two census files it dirties.

## 5. After

- Tell Kyle on studio#243, with the item and issue links.
- Update the RFC row in `blygger-spec/CLAUDE.md`'s doc map. Add the ROADMAP row-173 link, a DEVLOG entry, and a carry-over with the close date.
- Delete this kit.
