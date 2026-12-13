# Reader suite: `content_md` → `content_html` fixtures

The reader half of the conformance partition (decision #48): a corpus of
fixtures that a client author runs locally against their own renderer. Each
fixture gives an item's `content_md`, the items it refers to, and what the
spec says the published `content_html`, `transclusions[]`, `links[]` and
`generated[]` must contain. Tracking issue:
[blygger-spec#5](https://github.com/blygger/blygger-spec/issues/5).

Two decisions shape it (Aneesh Sathe's answers to the questions on #5):

1. **Expectations are written from the spec text, not recorded from a
   client.** The reference studio is one renderer checked against the
   fixtures, like any other. Where it disagrees with the text, the fixture
   follows the text and the disagreement is a finding.
2. **It lives here, at `conformance/reader/`**, beside the publisher half.

**Snapshot.** The fixtures were written against `spec/0.4/2026-10-18`, the
only dated 0.4 snapshot, and the living text it grew into:
`docs/protocol-v0.4.md` at blygger-spec `1166a97` (twenty-first revision,
2026-11-21). Revisions two to twenty-one are not snapshotted, and what the
fixtures check from them is: the label bake `data-blyg-label` (#81),
`links[]` (#79), the blockquote's CommonMark extent (#76), LF/CRLF line
endings (#76), the nine readings ruled by #102 (fourteenth revision), MathML
in `content_html` (#105, sixteenth revision), the published text of a
tangled thread (#112, eighteenth revision) and list structure in a partial
bake (#114, twenty-first revision). Every fixture records both.

**Current as of the twenty-seventh revision** (`c384cab`, 2026-12-08). Each
fixture keeps the revision it was written from, which is its provenance and
not a staleness marker: nothing the suite renders has moved since. Between
the twenty-first revision and the twenty-fifth, the only sections to change
are §2 and §10.2 (#118, the twenty-third revision, which cases 111 and 112
cover), §16.16 (#117 and #119, a ruled shape in `generated[].sources[]`,
which no reader resolves), §15.4 (#120, how a receiver locates an item
document's alternate link, which is verification and not rendering) and §17.
Checked by comparing the two texts section by section, not by reading the
revision history. The twenty-sixth and twenty-seventh revisions (`fcb4bd5` to
`c384cab`) change only §6.1, §12 and §15.4 (#124, how a receiver locates the
alternate link and `<link rel="blyg">`, which is verification), §5.7 rule 11
(#126, editing passes, which is the publisher's disclosure) and §17. None of
it is rendering, so no fixture moves.

## Running

No install step. Node 20 or later (`/usr/local/bin/node` on the project
machines).

```sh
cd conformance/reader
node run.mjs --self-check                         # the fixtures against themselves: must be all pass
node run.mjs --cmd "my-renderer --render"         # your renderer, one process per case
node run.mjs --cmd "my-renderer --batch" --batch  # your renderer, one process for every case
node run.mjs --adapter studio                     # blygger-studio (see below)
```

Options: `--only <group|id>[,…]` runs a subset; `--out <dir>` writes
somewhere other than `out/` (use it for a third-party run, so the committed
`out/` keeps the reference results); `--name <label>` names your renderer in
the report. The exit code is 1 when any case fails.

Output: `out/summary.json` (the toolkit's standard shape: one check per
fixture, each with `spec_refs`, `decisions` and `clauses`, plus a census
check), `out/report.html`, and `out/results.json` (the raw renderer output,
gitignored).

## The renderer protocol

The runner writes a case to the command's stdin as JSON:

```json
{
  "id": "partial-remote",
  "kind": "thread",
  "notation": "reference-tk",          // only on generation cases, see below
  "self": { "id": "01j9zq3k4m5n6p7q8r9s0t1vzz", "origin": "https://home.example/" },
  "content_md": "![[7c9wk2mhq0v3xj8tn5rzfd41bg]]\n> Stigmergy is what…",
  "items": [
    { "id": "7c9wk2mhq0v3xj8tn5rzfd41bg", "origin": "https://remote.example/", "local": false,
      "kind": "fragment", "version": 2, "state": "published", "page": "f/7c9wk2mhq0v3xj8tn5rzfd41bg/",
      "content_md": "…", "content_html": "<p>…</p>\n", "pins": { "1": { "content_md": "…", "content_html": "…" } } }
  ]
}
```

`self` is the item being published and the blyg publishing it. `items` are
what the publisher holds: its own items (`local: true`) and the snapshots it
has imported. `state` is `published`, `draft`, `withdrawn` (nothing
retained) or `withdrawn-retained` (withdrawn at its origin, with the pinned
version `retained` still held, §13.4). `page` may be relative to `origin`,
absolute, or `null` (none declared, §5.8). An item whose `content_md`
names the publishing item (`needs_self`) exists only for the closure case;
`self.prior_content_md` is then the version of the publishing item that was
published first.

The command answers on stdout with either bare HTML (the `content_html`), or
JSON:

```json
{ "content_html": "…", "transclusions": [ … ], "links": [ … ], "generated": [ … ] }
{ "error": "why the publish was refused" }
```

A non-zero exit, or `{ "error": … }`, is a publish error. Arrays left out are
skipped, so a renderer that only produces HTML can still run the suite. A
case that passes everything checked but leaves out an array the fixture
expects counts as *unreported*, not as a pass (dashboard status `info`), so
totals stay comparable between a renderer that omits `links[]` and one that
emits a wrong one. In `--batch` mode stdin is
`{ "cases": [ … ] }` and stdout is
`{ "renderer": { "name", "version" }, "results": [ { "id", … } ] }`.

## What is compared: normative and presentation

The spec fixes some of `content_html` and leaves the rest to the publisher.
It does not name a markdown dialect for prose, so paragraphs, emphasis,
entity spelling, attribute order and whitespace are presentation. The
comparison (`lib/html.mjs`, `project()`) keeps only the normative parts:

| Normative | Where |
|---|---|
| Wire wrappers: `blockquote.blyg-transclusion`, `.blyg-partial`, `span.blyg-tk-gen`, `div.blyg-tk-gen`, their tag and wire classes | §10.2, §5.7, `docs/css-contract.md` §1 |
| `data-blyg-id`, `data-blyg-version`, `data-blyg-origin` (only for remote sources), `data-blyg-label` (only with a label) | §10.2 |
| A whole bake's text content (the target's HTML, verbatim); a partial bake's lines, one block each (the selection's plain text), and the lists they sit in | §10.2 |
| Anchors and their hrefs, in document order and tree position; anchor text where the author wrote a label | §10.1, §5.8 |
| Every `href`/`src` in the output is absolute (a bare `#fragment` is a warning) | §5.2 |
| Inert sequences appear as text | §10.1 |
| `transclusions[]` (`id`, `version`, `origin`, `selector.exact`), `links[]` (`id`, `origin`, nothing else), `generated[].sources` | §10.3, §10.3a, §5.7 |

Each fixture carries both forms: `expect.content_html`, a plausible full
rendering written from the text (illustrative), and `expect.normative`, the
projection that is actually compared. An anchor without `text` in the
projection is one whose text is the publisher's choice (an unlabelled
`[[id]]`); an href of `"(absolute)"` must be absolute but its exact value is
not fixed; an href given as a list accepts any of its members.

**Ambiguity.** Where the text left a choice, the fixture says so in
`ambiguous`, chooses a reading, and names in `ambiguous_checks` the
sub-checks the ambiguity covers. A renderer that differs there gets a
warning, not a failure; a failure in any other sub-check still fails. The
ambiguous cases are the questions in the PR description.

## Fixtures

`fixtures/NNN-<id>.json`, one per case, generated from
`fixtures/_source.mjs` (`node fixtures/_source.mjs`, then
`node run.mjs --self-check`). Edit the source, not the JSON. Every item is
synthetic; nothing is copied from a live blyg.

| Group | Cases | Covers |
|---|---|---|
| `grammar` | 17 | §10.1 directive and link recognition, line endings, reserved `@vN`, what is not an id |
| `code` | 12 | §10.1 inert inside code spans, fences (backtick, tilde, unclosed, nested in quotes and lists) and indented code (#54) |
| `label` | 22 | `[[id \| text]]` and `![[id \| text]]` (#70): trimming, pipes, empties, escaping, the first `]]`, `data-blyg-label` (#81) |
| `partial` | 18 | partial transclusion (#49): selector, plain-text bake, emphasis, paragraphs, lazy continuation (#76), escaping, Unicode, mathematics (#105), list structure taken from the target (#114) |
| `resolution` | 14 | §10.2 order and errors: unknown, draft, withdrawn, pin-retained, ambiguous origin, local closure, nesting, a whole quote's `<ol start>` |
| `urls` | 9 | §5.2 absolute URLs and §5.8 pages: local, remote, absolute and missing `page`, relative markdown, baked HTML |
| `disclosure` | 6 | §10.3 `transclusions[]` order and origin, §10.3a `links[]`, the silent markdown link |
| `generation` | 12 | §5.7 `blyg-tk-gen` wrappers and `generated[]` sources, local and remote |

**Generation cases** (`"notation": "reference-tk"`) mark the generated span
in their input with the reference client's TK notation,
`[TK]instruction[=]output[/TK]` (decision #20). The notation is studio
authoring grammar and never reaches the wire (§5.7); here it only says which
span is machine-generated and what its output is. A renderer that marks
generated spans another way maps the notation onto its own, or skips the
group with `--only` on the others.

## The blygger-studio adapter

`adapters/studio/` drives the reference client.

```sh
git clone --branch v0.71.0 https://github.com/blygger/blygger-studio.git /tmp/studio
(cd /tmp/studio && npm ci && npm run build)
STUDIO_DIR=/tmp/studio node run.mjs --adapter studio
```

It boots the studio's Worker in process with `conformance/lib/studio-boot.mjs`,
the toolkit's one way to start the studio, shared with `schemas/` and
`model/` (bundled with the checkout's own esbuild, run in the checkout's own
Miniflare, migrated with the checkout's own migrations) at the fixtures' origin, `https://home.example/`, with fake
remote blygs behind it. It then works the way an author would, through
public surfaces only: it publishes the local items through the owner REST
contract (`src/contract/routes.ts`), subscribes to the remote origins so
their items are imported, creates and publishes each case, and reads the
result from the published item document, `items/{id}.json`. Generation
cases are generated through the contract's `generate` operation against a
fake provider, from a draft holding each scope's instruction only (as an
author's draft does before generating), then given back the fixture's output,
as an author editing generated text would. The instruction-only step matters
from 0.70.0: the studio reads every link in the draft before generating
(#117), so a draft that already held the expected output would make it read
links that only the model's output contains (case 096 failed that way).

**Why this adapter, and not an internals bundle.** The alternative was to
bundle studio internals (`markdown.ts`, `transclusion.ts`, `tk.ts` …) and
run them against a fake D1 that answers exact SQL strings. That breaks
whenever a function signature, a module boundary or a query changes, and
0.49.12 alone renamed the API to camelCase, added migrations 0034–0036 and
moved operations into `routes.ts`. This adapter depends on two things only:
the REST contract, which is versioned and published as an SDK, and the wire
document, which is the protocol. It also checks what the suite exists to
check, the bytes that reach subscribers, rather than a preview: the
contract's `preview` operation returns studio presentation (an unresolved
link renders as a warning span) and is used here only to list a draft's TK
scopes. It runs the same Worker `wrangler dev` would, in the same runtime,
without a port or a seeding script.

Adapting it to a studio change means editing calls in `adapter.mjs`, never
SQL. Things it has to know about the studio, all in comments where they are
used: a TK model must be chosen in settings before `generate` runs, imported
items are retained past withdrawal only when curated into a hopper (a MAY in
§13.4), outbound fetches need `ALLOW_PRIVATE_FETCH` because the fake origins
answer from Miniflare rather than DNS, and Miniflare 5 needs its options
converted.

## Results at blygger-studio 0.80.0

112 pass, 0 fail, 0 warn, against 112 fixtures (2026-12-12, studio `04feec7`,
tagged v0.80.0). No fixture changed (see **Snapshot** above), so this run
measures five studio releases, 0.76.0 through 0.80.0, against unchanged
fixtures. Run under Node 26.15: 0.80.0 declares Node 22.24 or later, and
under Node 20 the adapter dies in `undici` before the first case.

## Results at blygger-studio 0.75.0

112 pass, 0 fail, 0 warn, against 112 fixtures (2026-11-28, studio `3e018c4`,
tagged v0.75.0). No fixture changed: the suite's expectations are current as of
the spec's twenty-fifth revision (see **Snapshot** above), so this run measures
four studio releases, 0.72.0 through 0.75.0, against unchanged fixtures.

Run with `STUDIO_DIR` against a throwaway worktree at the tag, not against the
project machine's `blygger-studio` checkout: that checkout's `node_modules`
dated from 2026-11-06 and could not build 0.75.0 at all (`src/math-render.ts`:
`Could not resolve "temml"`, plus 17 drifted versions). The adapter needs a
checkout whose dependencies match the version under test — reach for
`STUDIO_DIR` rather than reinstalling a shared one.

## Results at blygger-studio 0.71.0

112 pass, 0 fail, against 112 fixtures (2026-11-23, studio `ff8eb07`, tagged
v0.71.0). Cases 111 and 112 are new with the twenty-third revision (#118:
text content is defined, and a tight nested list reads as two lines). The
first run failed case 096 (a link inside a generated span) with one
`generated[].sources` entry too many: the adapter, not the studio; see above.

## Results at blygger-studio 0.69.0

110 pass, 0 fail, against 110 fixtures (2026-11-21, studio `27b5924`, tagged
v0.69.0). The three failures of the 0.65.0 run
are gone: 0.67.0 made the three publisher changes #102 asked for (a
directive line in a fragment is a publish error, case 015; a link to an
imported item with no `page` names its item document, 078; a baked quote in
generated output sits outside `blyg-tk-gen`, 099).

Cases 104 to 110 are new with the twenty-first revision (#114, a quoted
list keeps its structure). The expectation of a list case shows the target's
structure, and the comparison follows §10.2's keywords:

| What the renderer baked | Result |
|---|---|
| One block per line, each line's text as the selection has it | required: anything else fails |
| A line the target has in a list item, as an `<li>` in a list of the same kind | pass |
| The same line as a `<p>` | pass, with a note: the list shape is a MAY |
| A line under a list, or a kind of list, the target does not have there | fail: the structure comes from the target, never from the quoter (109) |
| An `<ol>` numbered differently from the source | warn: `start` is a SHOULD |
| A whole quote of imported HTML that lost its `<ol start>` | warn: the sanitizer SHOULD keep it (110) |

`--self-check` now also tests the comparison itself: every list case must
still pass with its lists flattened to paragraphs, and every paragraph case
must fail when its lines are wrapped in an invented list. The studio bakes
real lists in 104 to 108 (`<ol start="2">`, a nested `<ul>`), so it passes
on the structure and not on the MAY.

One finding from writing these, not a fixture, **for Fable**: §2 says text
content keeps "block boundaries" as line breaks and does not say which
elements make one. In a tight nested list (`<li>second<ul><li>nested</li>…`)
the studio reads `second nested` as one line, because it breaks only at
closing tags and the nested `<ul>` opens inside the item; a reader that
treats an opening block as a boundary reads two lines. The two disagree on
whether a selection is a substring and on whether a bake's text is its
selector. The list cases here use numbered and loose lists, where both
readings agree.

Earlier runs: 0.65.0 passed 100 of 103 with the #102 rulings in the
fixtures; 0.63.0 upstream passed 101 of 101 on the unruled fixtures; 0.49.12
passed 72, 0.57.0 passed 79; 0.50.0 fixed the lazy-continuation partial
quote (blygger-studio#104) and the own-line `![[id]]` in a generated block
(#60), 0.57.0 bakes `data-blyg-label` (#81) and 0.63.0 emits `links[]`
(#79).

## Provenance

Seeded from blygger-desktop's parity corpus, see
[#5](https://github.com/blygger/blygger-spec/issues/5). The inputs and the
case list were taken as a starting point and each case was rechecked against
the 0.4 text; pure-CommonMark cases were dropped, and every expectation was
rewritten from the spec rather than from recorded output. `seeded_from` in a
fixture names the seed case it grew from, where there was one.
