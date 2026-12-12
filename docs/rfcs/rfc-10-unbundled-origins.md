# RFC-10 — Unbundled origins: publication identity, locators, and bindings

**Request for comments · non-normative · OPEN FOR COMMENT until 2027-01-12 on
[blyg.blygger.org](https://blyg.blygger.org/t/63shrwsgbxj0rtnpqc3ewbx94k/) (#66); without a blyg, comment on [blygger-spec#55](https://github.com/blygger/blygger-spec/issues/55) ·
published session 100, 2026-12-12 · version 2, the same day.** Drafted by Opus 5.5 in
session 100 from Venkat Rao's soft proposal
[*BlyggerMesh: a physical thicket*](https://venkateshrao.com/blyg/t/451gd9pk6h4evm833bpg5s87cm/),
written the same day. That proposal names the unbundling of origins as the principal
architectural change to settle before 1.0. This RFC is about that change only. The radios,
devices and pilot are the proposal's subject, and appendix A lists what they ask of the
spec. Like a technical note, an RFC constrains nothing. Written against protocol 0.4 at its
current revision; no pre-1.0 version promises anything (#21).

**What changed in version 2.** Version 1 was posted before review. Fable 5.2's first-pass
round on it the same day
([`docs/reviews/2026-12-12-fable-first-pass-rfc-9-11.md`](https://github.com/blygger/blygger-spec/blob/main/docs/reviews/2026-12-12-fable-first-pass-rfc-9-11.md))
found the identity / locator / binding model sound and its framing not. It named three
show-stoppers and six further comments, and Venkat Rao asked for them folded in. Version 2:
- **Scope:** replaces "one new version before 1.0" with a **staged plan** (section 6).
- **Readers:** makes checking key-rooted identities an **opt-in capability**, not a duty on
  every reader (section 5.1).
- **What is signed:** says it exactly, including documents rewritten in place (section 3.4).
- **Withdrawal:** adds a section on withdrawal and retention (section 4).
- **The two big asks:** narrows the ask on #122, and corrects the argument about invariant 4
  (section 8).
- **Hazards:** adds rules for upgrade capture, forked key logs, pins off the web, and
  references to a blyg with no web address.

Version 1 stays pinned and citable. Fable's detailed review and the ruling come after the
close.

## Summary

- **Today one string does three jobs.** A blyg's *origin* is its name, where its files
  are fetched, and the basis of trust: a document speaks for an origin because it was
  fetched from there. So every change of address is a change of identity (§16.13), and a
  copy that arrives any other way can't be believed.
- **The model separates the three:**
  - a **publication identity** that belongs to the blyg and never changes;
  - **locators**, typed addresses where its files can be fetched, which come and go;
  - a **binding**, a record signed by the identity that says which locators are current.
- **Trust can move from location to signature.** A key-rooted blyg signs its surface, so
  a document verifies wherever it came from: a web host, a mirror, a radio relay or a
  phone that carried it.
- **Verifying signatures is a capability, not a baseline duty.** A reader that doesn't
  opt in reads every blyg as it does today. That keeps the conformance-cost rule (§3,
  #103) intact.
- **Web-rooted identity is permanent and first-class.** Today's origins stay valid
  forever. A web blyg may also publish a key identity beside its origin.
- **Signatures don't defeat withdrawal.** Signed heads expire. Carried unpinned content
  lapses with them, and pinned bytes may travel indefinitely: §13.4's own line.
- **People stay out.** The key authenticates a publication, never a person.
- **Staged.** Before 1.0, only what is additive: the ideas named in the 1.0 text, the
  shapes ruled in §16, and optional keys on web blygs. Key-only blygs and radio transports
  come in a later version, gated on a BlyggerMesh pilot.

## 1. Why

The BlyggerMesh proposal pictures a blyg born on a microcontroller in a forest. It
circulates by radio for years, gains a web address when a gateway appears, and later
loses it. Under 0.4 that blyg can't exist:
- it has no origin until it has a URL;
- each URL it gains or loses is a new identity;
- a copy relayed by radio or carried by a phone is unverifiable, because §15.4 believes a
  document only "if it was fetched from that origin" (§12.2).

The proposal is a forcing function, but the strain already shows on the web:

- **Moves.** Florian Lohse's move on 2026-10-25 broke a stub because the name changed
  with the address. #88 answered it with two statements and a receiver-side substitution
  (§16.13), which is unbundling done by hand, for one move at a time.
- **Relocated surfaces.** #51 let the manifest name where its files live, and #84 had to
  separate "known by membership" from "known by location" for templated blygs. #87 then
  had to pin the manifest's fixed name to the identity.
- **Copies elsewhere.** `syndication` (§5.10) lists copies on other networks, and `cid`
  (§16.9) names pinned bytes on IPFS. Both are locators in all but name, and readers can
  trust neither copy except by going back to the origin.
- **Pins outliving hosts.** A pin is a hosting promise made by an address (§8). When the
  domain lapses, the promise and the means of checking it lapse together, even when the
  bytes survive in a hundred readers' stores.

## 2. What the 0.4 text binds together

| Where | What the origin string does today |
|---|---|
| Invariant 4 | "The only authenticated entity is the publishing client at its domain. DNS is the namespace." |
| Invariant 2, #4 | Every blyg feed is valid RSS, and L0 is the floor any blyg meets |
| §12.2, #17 | Subscription identity = the manifest's final fetch URL minus its last segment |
| §5.9 references | `origin` names the target's identity, and is also where to fetch it |
| §5.1, §13.1 | An id is scoped to the origin it was learned from |
| §8, #8 | A pin is "200 forever" at a URL; unpinned history is withheld |
| §13.4, #18(c) | A reader may retain only what the origin still serves |
| §13.5, #12 | Imported items are never re-emitted |
| §15.4 step 2, #61 | A stranger's document is believed only if served at `{origin}items/{id}.json` |
| #87 | `{identity}blyg.json` MUST serve the manifest |
| §16.13, #88 | A move is an HTTP redirect plus `moved_from` |
| tn-11 §6, #122 | An origin MAY publish one key, for encryption only: "never a signing key" |

## 3. The model

### 3.1 Publication identity

A key-rooted identity is a **self-certifying identifier**: the hash of a small
**inception record** the blyg signs when the identity is created. The record names:
- the current **root key**;
- a commitment to the **next** root key (pre-rotation);
- optionally, a **recovery** key.

Anyone holding the record can check that it hashes to the identifier and is signed by the
key it names. Nothing depends on DNS, a host, a device or a directory. A name derived from
the record rather than from one key can rotate keys without changing. A name anchored in a
directory would put a service in the path of every resolution, against invariant 1.

**This is not content-addressed identity.** §16.8 and #2 refuse ids derived from content,
because editing changes content but not identity. An inception record is never edited.
Item ids stay random (§5.1), and the identifier names the publication, not an item.

**Spelling: the smallest self-certifying profile that can be stated as a property.** #71
favours an existing method, and #103 favours a rule checkable without a resolver library.
Full KERI (`did:keri`, `did:webs`) brings CESR encoding and witness machinery that a
reader shouldn't need. The lean is a minimal profile, with one encoding and Ed25519 only,
spelled as a DID if an existing method fits it exactly. Question 1 asks.

### 3.2 Locators

A **locator** is a typed address at which a blyg's surface can be requested. It is written
as a URI whose scheme names a **transport profile**:

| Locator | Profile |
|---|---|
| `https://example.com/blyg/` | The 0.4 surface unchanged: §4's files, §6.1's templates, §7's feed |
| A LoRa mesh address (MeshCore) | A radio profile: compact announcements, resource requests (BlyggerMesh) |
| A local-network address | HTTP on a LAN, or a local discovery profile |
| `dtn:` / `ipn:` endpoint | Bundle Protocol v7 (RFC 9171), if store-and-forward is needed |
| `ipfs://` | Content-addressed retrieval of signed bytes (generalizes `cid`) |

A **transport profile** says how to request the same five resources the 0.4 surface
defines: the manifest, the archive index, an item document, a pinned version and the
change signal. It also says how mentions are delivered, if they are. The spec defines what
the resources are and how they verify. Profiles are separate documents, and the HTTPS
profile is today's text.

### 3.3 The binding

A **binding** is a record signed by the identity that lists its current locators. It
carries a sequence number (higher wins), an expiry, and, for each locator, optionally a
profile version and a priority. It travels in the manifest and can be announced alone.

Precedents: IPNS records, Nostr's NIP-65 relay lists, and AT Protocol DID documents
naming a PDS.

**Losing a locator is not a move.** A blyg whose web address lapses publishes a new
binding without it, and references that name the identity keep working. That applies only
to references that carry the identity, which section 5.3 limits until the later version.

### 3.4 What is signed

Version 1 said "one signature per publish event". That was wrong, because the spec rewrites
documents in place with no publish event: the pin flag (§8), `pinned_at` and `cid` (#73,
#74), and `syndication` (#98, "never worth a version"). Version 2 says this instead:

- **A signed head per change to the surface, not per publish.** A **head** lists each
  item document's hash **as served**, plus the manifest's. It is signed whenever any of
  those bytes change, whether by a publish, a pin, a `cid` or a syndication entry. A
  document whose bytes don't match the newest head the reader holds is stale or forged.
- **Whole document bytes, never a subset.** Signing only what `content_hash` covers would
  leave `stub_of`, `transclusions[]`, `links[]` and `generated[]` unsigned. Those are what
  §15.4 reads to verify a mention, and what a reader trusts about provenance. The hash
  covers the exact bytes served, as `content_hash` does (§5.1), with no JSON
  canonicalization (#35).
- **Pinned files verify by hash.** A pin's bytes never change (§8), so its hash in any head
  verifies it forever. That hash is what `cid` already names.
- **Heads carry an expiry** (section 4).
- **Announcements are small.** A LoRa frame holds at most 255 bytes, and a mesh packet's
  payload holds less. An announcement carries the identity, the head's sequence number and
  digest, and a signature. The rest is fetched on request. The encoding belongs to a
  profile; that it verifies against the identity belongs to the spec.

**What a signature does not claim.** It says this publication published these bytes. It
says nothing about which person wrote them. `author` stays opaque (#11), and #35's proofs
stay a practice.

## 4. Withdrawal and retention

Location-authenticated text is deniable once withdrawn: after the origin stops serving it,
a kept copy proves nothing. A signature convinces everyone, permanently. tn-11 §3.11 made
its request proof a MAC precisely because a MAC "convinces the home and nobody else".
Version 1 didn't face this, and it touches #8, #18(c) with §13.4, and #12 with §13.5.
Version 2's positions:

1. **Heads expire.** Each head carries an expiry, and a publisher re-signs before it
   lapses. A reader treats a document as current only under an unexpired head.
2. **Carried unpinned content lapses with its head.** A relay, cache or phone may carry a
   blyg's unpinned bytes only while the head that covers them is unexpired. After that,
   carrying them is re-emission (§13.5), and a reader may no longer retain them unless it
   is the blyg's own subscriber, holding them under §13.4's rules.
3. **Pinned bytes may be carried indefinitely.** A pin is the publisher's promise that the
   bytes are public for good (§8). This is §13.4's line restated: what the publisher
   promises forever may be held forever.
4. **The endcap is signed** and carried like any version. "Detectably stale" holds only for
   a reader that later hears a newer head. A reader that never does falls back on expiry:
   an expired head means "not known to be current", never "current".
5. **The residual cost, stated honestly.** Expiry limits *carrying*, not *provability*.
   Someone who kept a signed unpinned version can still prove, after withdrawal, that the
   blyg published it. That is a real loss of deniability compared with today. A blyg that
   doesn't want it can stay web-rooted, since signing is optional for web blygs
   (section 6). Question 4 asks whether the cost is acceptable.

## 5. Readers, receivers, and references

### 5.1 Verification is a capability

§3 (#103) admits a reader rule only if a standard library can meet it, and it lists
SHA-256, not signatures. So checking a key-rooted identity is a **capability a reader opts
into**, as Level 3 decryption is under #99. It is never a baseline duty.
- A reader without the capability reads a web blyg's key members as unknown members and
  ignores them, by the ignore-unknown rule. It authenticates the blyg by location, as
  today.
- A reader with the capability verifies signatures and may accept copies from other
  locators.

### 5.2 Receivers may rank key-only senders lower

A domain is owned by a reachable party and costs something. #38's origin-level
attribution, #93's compelled removal and #28's per-host rate limit all rest on that. A key
is controlled but not accountable in the same way, and is free to mint. A receiver MAY
therefore hold mentions from key-only senders as a lower class, as §15.6 holds plain
mentions. This matters only after the later version (section 6).

### 5.3 References

§5.9 requires `origin` on a remote reference, and §12.2 compares it byte for byte. In the
staged plan every key-rooted blyg still has a web origin, so a reference carries `origin`
exactly as today. `ident` beside it is OPTIONAL, ignored by readers without the
capability. What a reference to a blyg with **no** web locator holds, and which locator it
names when there are several, is left to the later version. Question 6 asks.

### 5.4 The upgrade: no capture, no silent forks

- **Capture.** A web blyg that publishes an inception record binds itself to a key.
  Whoever controls the manifest for an hour could do that, and locking readers to that key
  would turn a brief compromise into permanent capture. So a reader treats a new or
  changed inception record exactly as §12.2 treats an identity change: user-confirmed, never
  automatic. A record must also have been served consistently for a settling period before
  a reader treats the binding as one-way. The period is the client's, like every timing
  quantity (#123).
- **Forked key logs.** Two valid rotation histories for one identity (a stolen root key and
  the owner's rotation, or a partition) are surfaced as a suspected history rewrite (§13.3,
  #18(b)). They never resolve silently. "The longest valid log" from version 1 is
  withdrawn: without witnesses and first-seen ordering, which a partitioned radio network
  lacks, it isn't safe.

### 5.5 What a pin means off the web

§8 rule 1 promises "200 forever" at a URL. An identity with no host can promise
*verifiability* (the bytes, wherever found, check out forever) but not *availability*. The
staged plan keeps §8 unchanged: a pin is still availability at the web locator, and adds
verifiability. Whether a key-only blyg's pin means verifiability alone, and what that does
to §13.4's retention test and §5.6's lineage rule, is left to the later version. Question 5
asks.

## 6. The staged plan

| Step | What | Grade |
|---|---|---|
| **1** | The 1.0 text names *publication identity* and *locator* as separate ideas, inside #109's rewrite. A web origin is one kind of identity that is also its locator. | Text only |
| **2** | `ident`, the inception record, the binding and the signed head go into §16 as ruled shapes (#42), with section 4's withdrawal rules | Ruled, not normative |
| **3** | A web-rooted blyg MAY publish them. A reader that ignores them stays correct, so this is a revision by #43. It is exercised on two live nodes, with one reader that has the capability verifying signed copies fetched from a second locator. | Revision, then normative per #21 |
| **4** | Key-only blygs, transport profiles beyond HTTPS, references without a web origin, pins off the web, and the §15.4 replacement for key-rooted senders | A later protocol version, gated on a BlyggerMesh pilot with a second implementation |

1.0 forecloses less than version 1 feared: `ident` beside `origin` is additive after any
freeze. The step that can't wait is step 1, so that 1.0's text doesn't define a blyg *as*
its address.

## 7. What changes in the spec, by step

| Section | Steps 1–3 | Step 4 |
|---|---|---|
| Invariant 4 | "The only authenticated entity is the publication." "DNS is the namespace" becomes "a web origin's namespace is DNS; a key-rooted identity is self-certifying." Personal identity stays out. | — |
| §2 | *Publication identity*, *locator*, *binding*, *head* defined | — |
| §5.9, §10.2 | OPTIONAL `ident`; `data-blyg-ident` in bakes | `origin` for key-only blygs |
| §6.1 | OPTIONAL inception record, binding, head in the manifest | — |
| §8 | Pins also verify by hash | Pins off the web |
| §9, §13.4, §13.5 | Section 4's rules for heads, expiry and carried bytes | — |
| §12 | A resolved manifest may reveal a key identity; the upgrade is user-confirmed with a settling period | Resolution from an identity to its binding to a locator |
| §13.3 | Forked key logs are a suspected rewrite | — |
| §15.4 | Unchanged | Signature verification for key-only senders; a lower class allowed |
| §16.13 | Unchanged | A locator change is not a move |
| Invariant 2, #4 | Unchanged: every blyg in steps 1–3 has a web feed | A key-only blyg has no RSS feed and no L0 floor: a new conformance kind outside L0–L3, or a profile's own floor |

## 8. Locked decisions this touches

- **Invariant 4 and #11, "DNS is the namespace".** The load-bearing clauses are "identity
  is never in the protocol" and "the only authenticated entity is the publication". #11's
  "DNS remains the namespace" was written against a shared namespace of people
  (`user@server`). A self-certifying publication identifier is neither shared nor
  personal, so #11's purpose survives. Version 1 argued that "a key is as accountable as a
  domain". That argument is withdrawn: a key is controlled, not accountable (section 5.2).
  The case rests on two conditions instead. Web-rooted identity stays a permanent
  first-class kind, and receivers may rank key-only senders lower.
- **#122 and tn-11 §6, "never a signing key".** Narrowed, not reversed. tn-11 §6's sentence
  stands for the **encryption** key, which still signs nothing (#101's second condition,
  and rejected design 11). A **separate publication signing key** is admissible on the same
  two conditions transposed: one per publication, never in `author`, and it claims
  publication, never authorship. That depends on section 4 holding. One correction to
  version 1: tn-11's grant paths are unaffected only while a web locator exists, since the
  home document, grant files and request endpoint are authenticated by location.
- **#17 and #61, identity and trust by location.** Unchanged for web-rooted identities, and
  for every reader without the capability.
- **#8, #18(c), #12: withdrawal, retention, re-emission.** Section 4.
- **#2 and §16.8, no content-addressed identity.** Not violated (section 3.1).
- **Invariant 2 and #4, the RSS floor.** Untouched by steps 1–3. Step 4 must answer it
  (section 7).
- **#1, the static file contract.** It survives as "a file contract over any transport".
- **#87, the fixed name.** Holds for the HTTPS profile.
- **#88, succession.** Unchanged until step 4, when a locator change stops being a move.

## 9. Positions held

1. Identity, locator and binding are three separate concepts, and the 1.0 text names them.
2. A key-rooted identity is self-certifying, from an inception record with pre-rotation,
   in the smallest profile that can be stated as a property, Ed25519 only.
3. Signed heads cover whole document bytes as served, are re-signed on every change to the
   surface, and expire.
4. Carried unpinned content lapses with its head; pinned bytes may be carried indefinitely.
5. Verifying signatures is a capability a reader opts into, never a baseline duty.
6. Web-rooted identity is permanent and first-class. A web blyg's key is optional.
7. The upgrade to a key is user-confirmed with a settling period; forked key logs surface
   as a suspected rewrite.
8. A separate publication signing key, one per publication, never in `author`; tn-11's
   encryption key still signs nothing.
9. Personal identity stays out.
10. Staged: steps 1–3 before 1.0 as text, ruled shapes and a revision; step 4 in a later
    version after a BlyggerMesh pilot.

## 10. Questions for comment

1. **Spelling.** Which existing DID method, if any, fits a minimal self-certifying profile
   exactly? If none does, is a Blygger-specific spelling with the same properties
   acceptable under #71?
2. **Algorithms.** Ed25519 only? Python's standard library has no Ed25519, which is one
   reason verification is a capability and not a duty (section 5.1). Is that enough, or
   does the gap argue against keys at all?
3. **Signing-key placement.** Is "root key offline, publishing keys on devices, delegations
   listed in the binding" the right split? Or is it too much machinery for step 3, where
   one key per web blyg might do?
4. **Deniability.** Section 4 position 5: is the loss of deniability for signed unpinned
   versions acceptable, given that signing stays optional for web blygs?
5. **Pins off the web.** Verifiability alone, or must a key-only blyg name a locator that
   promises availability?
6. **References without a web origin.** What does `origin` hold for a key-only blyg, and
   which of several locators does a reference name?
7. **Expiry and settling quantities.** Client values set by measurement (#123), or a
   protocol floor?
8. **Locality.** Should a position or radio footprint ever be a manifest member, or stay
   entirely in profiles?
9. **Relation to RFC-4** (responding from anywhere). Does a reader's own key identity give
   RFC-4 its "find the reader's studio" answer?

## Appendix A. What BlyggerMesh asks of the spec, and what it doesn't

| Proposal section | Needs from the spec | Stays outside | Step |
|---|---|---|---|
| §2 identity–locator bindings | Sections 3, 5 | Key storage on devices | 1–3 |
| §3 publication rather than messaging | Nothing new | — | — |
| §3 discovery without connection | Announcements that verify (§3.4) | Packet encoding, airtime, rate limits | 4 |
| §3 locality first-class | Question 8 | Direct vs relayed encounters | — |
| §5 window gateway | Publishing keys, if question 3 keeps them | Firmware, Wi-Fi provisioning | 3–4 |
| §7 carry data onward | Signed bytes, expiry, pinned bytes carried forever (section 4) | Mule scheduling | 4 |
| §8 larger artifacts | Hash-verified retrieval over any locator | Wi-Fi wake-up, BPv7 | 4 |
| §13 authentication from untrusted relays | Sections 3.4 and 4 | — | 3–4 |

**Not opened:** a radio profile in the spec, any vendor dependency, personal identity,
person-to-person messaging.

## Appendix B. Precedents

- **Name separate from address:** HIP (RFC 7401); LISP (RFC 9300); Named Data Networking.
- **Self-certifying names:** libp2p Peer IDs, `did:key`, SSB feed ids and Nostr public
  keys, each a single key that can't rotate; KERI autonomic identifiers, with
  pre-rotation and witnesses.
- **Signed locator records:** IPNS records; Nostr NIP-65; AT Protocol DID documents.
- **Signed histories verified at relays:** AT Protocol repository commits; SSB logs.
- **Store and forward:** Bundle Protocol v7 (RFC 9171).
- **Typed addresses:** libp2p multiaddr.
