# RFC-11 — Retrieval over a client's own history: an index keyed to protocol identity

**Request for comments · non-normative · OPEN FOR COMMENT until 2027-01-12 on
[blyg.blygger.org](https://blyg.blygger.org/t/5h5gjfwevr882mfzv6w7grxvy5/) (#66); without a blyg, comment on [blygger-spec#56](https://github.com/blygger/blygger-spec/issues/56) ·
published session 100, 2026-12-12.** Drafted by Opus 5.5 in session 100 from Venkat Rao's
proposal the same day: "a basic proposal to enable RAG for a client over its history of
reading and writing". It was posted before review, and Fable 5.2 reviews it with RFC-9 and
RFC-10 during the comment period. Like a technical note, an RFC constrains nothing; at its
close this one becomes a note (#90). It is client guidance with no wire construct. It is
posted as an RFC because other clients would copy it, and a client that builds retrieval
differently should be able to say where and why. Written against protocol 0.4 at its
current revision; no pre-1.0 version promises anything (#21).

## Summary

- **A client already holds a corpus.** Its own published items, its drafts and private
  items, everything it imported from subscriptions, and whatever reading signals it keeps.
  Retrieval over that corpus (RAG) is a studio feature, like generation.
- **The index obeys the protocol's retention rules.** What the reader may no longer hold,
  the index may no longer hold: a withdrawn item's chunks and embeddings go when the endcap
  arrives, unless a pinned version retains them.
- **Every chunk carries `{origin, id, version}`, and a passage carries a text-quote
  selector.** A retrieval hit is then already a reference (§5.9) and, when shown
  verbatim, already a partial quote (§10.1–§10.3).
- **Citations use what exists.** Retrieved text that informs published prose is
  disclosed in `generated[].sources` (§5.7, #39). Remote sources send `source` mentions.
  Verbatim passages are partial transclusions. No spec change is needed.
- **Nothing about retrieval reaches the wire.** No embedding model, vector store or
  ranking in the spec (invariant 3). Reading history stays with the owner.

## 1. Why

Decision #39 said in 2026-09 that "RAG hooks already exist": `generated[].sources` is how
the archive items an agent drew on are disclosed, and RAG authorship "can and should
happen". §5.7 rule 1 says the same in the spec: `sources` names what was drawn on
"whether the generator was handed them by an author or retrieved them itself from the
archive". What nobody has written down is the client side: what goes in the index, what
must leave it, and how a hit becomes a citation.

Venkat Rao's own projects show the shape. `c3po` (Protocol Institute) embeds a corpus with
Voyage, stores vectors in Pinecone, and answers with Claude; `humboldt` queries the same
index. A blyg studio holds a better corpus than either started with. Every item is
versioned and hashed, every import names its origin, and the reader already tracks
withdrawal. The risk is that a client builds an index that forgets those properties: one
that keeps a withdrawn post's words, cites a version nobody serves, or sends a stranger's
text to a provider the owner never chose. This RFC is guidance against that.

## 2. The corpus

| Part | What it holds | May inform owner-only answers | May inform published output |
|---|---|---|---|
| **Own published items** | Current version of each item; pinned versions | Yes | Yes; disclosed as own-origin sources (§5.7 rule 1) |
| **Own unpinned history** | Superseded versions the studio kept | Yes | No (section 3) |
| **Drafts and working copies** | Never-published text (#7) | Yes | Only as the author's own words; no reference exists to disclose |
| **Private items** | Owner-only items (the studio's notebook) | Yes, to a caller allowed to see them | Only by the owner's choice, with the studio's taint rule (section 6) |
| **Imported items** | The reading history: snapshots from subscriptions and one-off fetches (#82) | Yes | Yes; disclosed as remote sources, with mentions (§5.7 rule 9) |
| **L0 imports** | Plain RSS entries (§13.6) | Yes | Yes; disclosed as a web page, `{url, cited}` (§16.16) |
| **Reading signals** | Read state, saves, highlights, opt-in attention signals | For ranking and filtering | Never as content, never cited |

Three things follow from the table.

- **Signals rank; they are not sources.** That an owner saved or lingered on an item may
  raise it in a ranking. The item's words are what a generator draws on, and the item is
  the source. A signal is never named in a document. §16.8 rules out metrics on the wire,
  and the agentic-feed plan (§8 answer 4) keeps attention signals studio-private, opt-in
  and clearable.
- **A highlight is already half a citation.** If a client stores a highlight as
  `{origin, id, version}` plus a text-quote selector, it can become a partial quote in one
  step.
- **Drafts have no identity on the wire.** Retrieved draft text that lands in published
  prose is the author's own writing reused. If a model rewrote it, the span is generated
  and disclosed (§5.7 rule 7) with whatever published sources it drew on. An unpublished
  draft cannot be named.

## 3. The index keeps what the reader may keep

The rule is decision #18(c) applied to derived data: **the index holds no more than the
reader may hold.**

- **Withdrawn imports.** When an endcap arrives, §13.4 rolls the item to null. The
  index drops that item's chunks, embeddings and cached summaries in the same step. A
  version the origin has pinned may stay, labelled as that pinned version, because the
  origin still serves those bytes (§8). Whether §13.4's "stored copy" covers derived data
  is round-queue item 35, a reader rule for Fable. This RFC recommends that clients act as
  if it does. tn-11 already says it for Level 3: a lapse reaches "a search index, an
  embedding, a summary, an agent's memory" (#122).
- **Aggregates.** A summary or cluster built over many items is rebuilt without the
  withdrawn input at its next rebuild, as tn-11's lapse rule says. A client that cannot
  trace an aggregate to its inputs keeps it no longer than its inputs.
- **Superseded versions of others' items.** The index holds the current version and
  pinned versions, nothing else. The reason is mechanical as well as principled. §5.7
  rule 8 feeds a generator the publisher's *local snapshot*, which is the current version.
  A chunk from a superseded, unpinned version cannot be fed or disclosed as that version,
  and nobody can fetch it to check (§8.4). A client may keep its own history for diffs
  (the studio does), outside the retrieval index.
- **Own unpinned history.** The owner may search it. It is never fed into published
  generation, for the same reason: a reference to a version the origin does not serve is
  a reference nobody can follow.
- **Unsubscribing** does not by itself require dropping imported items; that is the
  client's existing policy. Whatever the client deletes, it deletes from the index too.

## 4. Chunks keyed to protocol identity

Each chunk records:

```json
{ "origin": "https://example.com/blyg/",
  "id": "1vgtgz0gq5b2c9k7d3m8r4n6xy", "version": 3,
  "selector": { "exact": "The second sentence of the passage",
                "prefix": "the first one. ", "suffix": ", and the third" },
  "part": "imported" }
```

- `origin`, `id` and `version` are §5.9's reference, with `origin` the identity origin
  of §12.2. Own items may omit `origin`, as the wire does.
- `selector` is the §10.3 text-quote shape. `exact` is taken from the snapshot's **text
  content** as §2 defines it (#118), the same normalization a partial transclusion is
  checked against. A chunk boundary is a block boundary in that text where possible.
- `part` is the corpus part from section 2. It decides what the chunk may be used for.
  Private and sealed chunks carry enough to apply section 6's rules.
- An L0 chunk carries the entry's `url` instead of an identity, since an L0 wrapper id
  is local and may not be named on the wire (#76).

With this shape a hit maps to a reference with no lookup, and the selector maps to a
partial quote whose substring check will pass at publish. The vector, the model that
made it and the chunking parameters are the client's. They are rebuildable from the
snapshots and never leave the studio.

## 5. Citations: the one place the spec is touched

Nothing new is needed. Four existing rules cover it.

1. **Retrieval-informed prose is a generated span.** Its `generated[]` entry names the
   items drawn on in `sources`, in §5.9's shape, `origin` present for remote items (§5.7
   rule 1, #39, #44). A web page fed to the generator is `{url, cited}` (§16.16, #117,
   #119).
2. **Remote sources notify.** Each remote source SHOULD send a mention with relation
   `source` (§5.7 rule 9). An answer drawn from twenty imported items sends twenty
   mentions. Rule 9 says that is legitimate, because each says a model at this origin
   used those words.
3. **Verbatim passages are transclusions.** If published output shows a retrieved
   passage word for word, it is a partial transclusion: the directive, the attached
   blockquote, substring-checked against the local snapshot at publish (§10.1–§10.3).
   It is never a generated span (§5.7 rule 3). A chunk's selector makes this cheap.
4. **The duty is the publishing origin's wherever the model ran** (#125). An outside agent
   with a token, such as the reference coauthor agent, names its sources in an `impyrt`
   scope's instruction slot and the server resolves them. A client-written `sources`
   field is not restored.

**Which hits are sources.** A retriever returns a ranked list. Some hits go into the
generator's context and some are dropped before it. This RFC holds that **the sources are
the items whose passages were fed to the generator for that span**. A hit dropped before
the generator saw it is not a source. A passage that was fed is a source even if the
output seems not to use it, because §16.16 says the list is "built from what was read,
never inferred from the output", and judging use from the output is a guess. Venkat
Rao's framing was "retrieved and *used*". This RFC reads "used" as "fed", for that
reason. It is already what §5.7 rule 1's "drawn on" means, so no spec text is needed. A
one-sentence clarification in rule 1 is offered as question 1.

Two consequences:

- A client SHOULD show the source list before publish. An owner who does not want a
  source disclosed removes the passage from the context and generates again. Keeping the
  output while deleting the source would be a false disclosure.
- Sources survive later passes. A span rewritten by a later generation keeps the sources
  its entry named (§5.7 rule 11, #126).

## 6. Guidance, not protocol

- **Invariant 3 holds.** The spec names no embedding model, vector store, chunk size or
  ranking, and will not. §16.8 refuses "AI constructs on the wire beyond the passive
  provenance of §5.7". Two clients with different retrievers publish the same kind of
  document.
- **Embeddings are studio-private and rebuildable.** Losing the index loses nothing; it is
  rebuilt from snapshots. A client that cannot rebuild it from what it holds is keeping
  something the reader may not keep (section 3).
- **Optional interop (a suggestion, not a contract).** Two surfaces would let outside
  agents use a client's index without copying it:
  - *A search operation on the owner API and MCP* (#39b, #52), returning hits in section
    4's shape. It would sit naturally in the studio's helpers catalogue
    (`helpers-plan.md`), with its cost class set by the embedding model. It obeys the same
    scopes as every other read (section 7).
  - *An export of chunks* as JSON lines in section 4's shape, text included and vectors
    left out, since vectors are tied to one model. A second tool can re-embed it.

  Neither is a protocol surface (#31). If one is built, its shape goes in the studio's
  `client-access.md`.

## 7. Privacy

- **Reading history is personal.** What someone imported, read and saved is the record
  the protocol keeps off every public surface: subscription is invisible (§1) and
  attention signals are opt-in (agentic-feed plan §8). The index stays on the owner's node
  or under the owner's control.
- **Agents need an explicit read scope.** A token that queries imported text needs a
  scope for it. The studio's `owner:read` reads drafts as well; the agentic-feed plan
  proposes a narrower `reading:read` for imported text and signals, not yet built. Hits
  from private items appear only to a token with `owner:private`, and a hidden item
  answers as an unknown id (studio `client-access.md`). The coauthor agent's current
  grant (`owner:read owner:draft`) does not include private items.
- **Private sources taint.** The studio already hides a working copy whose generated text
  drew on a private item from tokens without `owner:private`. Retrieval should feed the
  same rule: a private chunk fed to a generator taints the result exactly as a named
  private source does.
- **Sealed sources never widen.** Once Level 3 is built, output drawn from sealed content
  follows #122: "a default never widens a source's audience". Chunks from sealed
  plaintext record the entry and lock they came from, so a lapse can drop them (tn-11
  section 5).
- **Third-party providers are the owner's choice.** Sending imported text to an embedding
  or generation provider gives a stranger's words to a fourth party. A client SHOULD NOT
  do it for imported items unless the owner chose that provider for that purpose. The
  choice of a generation model in settings does not imply consent to embed the whole
  reading history with a hosted service. A local embedding model is a reasonable default.
- **Disclosure reveals some reading.** A published source list and its `source` mentions
  tell the cited origins and every reader that the owner read those items. That is the
  price of honest disclosure, and the source list shown before publish (section 5) is
  where the owner sees it.

## 8. Positions held

1. RAG over a client's history is client guidance. No wire construct, no spec section,
   no conformance clause.
2. The index holds no more than the reader may hold: withdrawn items leave it at the
   endcap, pinned versions may stay, superseded unpinned versions of others' items do not
   enter it.
3. Every chunk carries `{origin, id, version}` and a §10.3 text-quote selector taken from
   §2's text content.
4. Sources are the items fed to the generator for a span, not every hit and not a guess
   from the output. This is §5.7 rule 1 as written.
5. Verbatim retrieved passages in published output are partial transclusions.
6. Reading signals rank and are never cited.
7. Embeddings and vectors never leave the studio. Imported text goes to a third-party
   provider only by the owner's choice.
8. Any search or export surface is a client contract under a read scope, not protocol.

## 9. Questions for comment

1. **Clarify rule 1?** Should §5.7 rule 1 gain one sentence: "for a retrieving generator,
   the items whose content was fed to it, not every item a search returned"? It changes no
   obligation. It may save a client author from reading this RFC.
2. **Item 35.** Is there any reader that would be harmed if §13.4's "stored copy" were
   ruled to include indexes and embeddings?
3. **Own unpinned history.** Is owner-only search over one's own superseded versions
   useful enough to keep, or should the index hold only what could be cited?
4. **Signals.** Should a client let the owner exclude subscriptions or items from
   retrieval entirely, beyond withdrawal? (For example, a feed read for work that should
   never inform personal writing.)
5. **Interop.** Would another client or agent use a chunk export, or is a search operation
   on the owner API enough?
6. **Volume of mentions.** Rule 9 makes many `source` mentions legitimate. Should a
   client cap how many passages it feeds into one span, so the source list and its
   mentions stay short? Cutting the list after generation is not an option (section 5).
