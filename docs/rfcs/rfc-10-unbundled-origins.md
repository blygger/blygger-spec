# RFC-10 — Unbundled origins: publication identity, locators, and bindings

**Request for comments · non-normative · OPEN FOR COMMENT until 2027-01-12 on
[blyg.blygger.org](https://blyg.blygger.org/t/63shrwsgbxj0rtnpqc3ewbx94k/) (#66); without a blyg, comment on [blygger-spec#55](https://github.com/blygger/blygger-spec/issues/55) ·
published session 100, 2026-12-12.** Drafted by Opus 5.5 in session 100 from Venkat Rao's
soft proposal
[*BlyggerMesh: a physical thicket*](https://venkateshrao.com/blyg/t/451gd9pk6h4evm833bpg5s87cm/),
written the same day. That proposal names the unbundling of origins as the principal
architectural change to settle before 1.0. This RFC is about that change only. The radios,
devices and pilot are the proposal's subject, and appendix A lists what they ask of the
spec. It touches identity semantics, invariant 4 and one closed ruling (#122), so under #58
it is Fable's to edit and rule. On Venkat Rao's instruction it was posted before that
review: Fable 5.2 reviews it with RFC-9 and RFC-11 during the comment period. Like a
technical note, an RFC constrains nothing. Written against protocol 0.4 at its current
revision; no pre-1.0 version promises anything (#21).

## Summary

- **Today one string does three jobs.** A blyg's *origin* is its name, where its files
  are fetched, and the basis of trust: a document speaks for an origin because it was
  fetched from there. So every change of address is a change of identity (§16.13), and a
  copy that arrives any other way can't be believed.
- **The model separates the three:**
  - a **publication identity** that belongs to the blyg and never changes;
  - **locators**, typed addresses where its files can be fetched, which come and go;
  - a **binding**, a record signed by the identity that says which locators are current.
- **Trust moves from location to signature.** A key-rooted blyg signs what it publishes,
  so a document is believed because it verifies under the identity's key, wherever it came
  from: a web host, a mirror, a radio relay or a phone that carried it.
- **The identity is self-certifying and can rotate keys.** It is derived from an
  inception record, not from a single key, so a blyg can replace a lost or retired key
  without changing its name.
- **Today's origins stay valid.** A web origin is a *web-rooted* identity: authenticated
  by where it was fetched, exactly as now. A web origin may upgrade, once and irreversibly,
  to a key-rooted identity that keeps its URL as a locator. Every 0.4 document stays a
  valid document.
- **People stay out.** This authenticates publications, not persons. Invariant 4's refusal
  of personal identity stands; its sentence "DNS is the namespace" does not.
- **It is a new protocol version by #43,** since readers and receivers must verify
  signatures and resolve identities. It is meant to land before 1.0, so that 1.0 doesn't
  freeze a model where a blyg is its address.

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
  separate "known by membership" from "known by location" because the two had come apart
  for templated blygs. #87 then had to pin the manifest's fixed name to the identity,
  because three parties held only the identity and needed somewhere to fetch it.
- **Copies elsewhere.** `syndication` (§5.10) lists copies on other networks, and `cid`
  (§16.9) names pinned bytes on IPFS. Both are locators in all but name, and readers can
  trust neither copy except by going back to the origin.
- **Pins outliving hosts.** A pin is an "irrevocable hosting promise" (§8), but the
  promise is made by an address. When the domain lapses, the promise and the means of
  checking it lapse together, even when the bytes survive in a hundred readers' stores.

Each of these was solved locally. The proposal asks for the general solution, and it's
cheaper to adopt before 1.0 than after.

## 2. What the 0.4 text binds together

| Where | What the origin string does today |
|---|---|
| Invariant 4 | "The only authenticated entity is the publishing client at its domain. DNS is the namespace." |
| §12.2, #17 | Subscription identity = the manifest's final fetch URL minus its last segment |
| §5.9 references | `origin` names the target's identity, and is also where to fetch it |
| §5.1, §13.1 | An id is scoped to the origin it was learned from |
| §10.2 bake | `data-blyg-origin` records the quoted identity in the HTML |
| §15.4 step 2, #61 | A stranger's document is believed only if served at `{origin}items/{id}.json` |
| §15.3 step 1, #84 | A target is the receiver's by its own published data (already membership, not location) |
| §8 | A pin is a promise made by the origin and checked by fetching from it |
| #87 | `{identity}blyg.json` MUST serve the manifest, so that identity alone finds the surface |
| §16.13, #88 | A move is an HTTP redirect plus `moved_from`; a reader follows only on both |
| tn-11 §6, #122 | An origin MAY publish one key, for encryption only: "never a signing key" |

The last row matters most. The sealed-content round refused origin signing keys
deliberately. Section 7 says why this RFC asks Fable to revisit that refusal, and what of
it survives.

## 3. The model

### 3.1 Publication identity

A key-rooted blyg's identity is a **self-certifying identifier**: the hash of a small
**inception record** the blyg signs when it is created. The record names:
- the current **root key**;
- a commitment to the **next** root key (the digest of a key not yet used, KERI's
  pre-rotation);
- optionally, a **recovery** key.

Nothing about the identity depends on DNS, a host, a device or a directory. Anyone holding
the inception record can check that it hashes to the identifier and is signed by the key
it names.

Why not just a key (libp2p Peer IDs, `did:key`, Nostr pubkeys, SSB feed ids)? A name that
*is* a key dies with the key. A blyg is meant to outlive devices, and a lost or compromised
key would otherwise end the identity and orphan every reference to it.

Why not a directory-anchored identifier (`did:plc`)? It puts one service in the path of
every resolution. Invariant 1's whole point is that anything that can serve files can
serve a blyg.

**The identity belongs to the blyg, not the device.** One device may host several blygs.
A blyg may move between devices by carrying its keys, or by delegating (section 4).

**Spelling.** One string form, compared byte for byte, as §12.2 already requires of
origins. #71 (received conventions) argues for an existing scheme over a new one. The
candidates are a KERI autonomic identifier spelled as a DID (`did:keri`, or the
web-anchored `did:webs`), or `did:peer`. Section 9 asks.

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
already defines: the manifest, the archive index, an item document, a pinned version and
the change signal (on the web, the feed). It also says how mentions are delivered over
it, if they are. The spec defines what the resources *are* and how they verify. Profiles
are separate documents, and the HTTPS profile is today's text.

This generalizes #51, which made paths templated, and #14, which made mounts free. The
precedent for typed, self-describing addresses is libp2p's multiaddr, and the precedent for
separating name from address is the Host Identity Protocol (HIP, RFC 7401) and LISP
(RFC 9300), from which the proposal's word "locator" comes.

### 3.3 The binding

A **binding** is a record signed by the identity that lists the blyg's current locators.
It carries:
- a sequence number: the higher number wins;
- an optional expiry;
- for each locator, optionally the profile version and a priority.

It travels in the manifest and can also be announced on its own. It is the one object a
reader needs to get from "I know this identity" to "I can fetch it".

Precedents:
- IPNS records: a name signs its current value, with a sequence number and validity;
- Nostr's NIP-65: a key's signed list of its relays;
- the AT Protocol: a DID document names the PDS that hosts a repository.

**Losing a locator is not a move.** A blyg whose web address lapses publishes a new
binding without it. References name the identity, so nothing that cites the blyg breaks.
§16.13's two-statement protocol shrinks to what it was really for, a blyg changing its
*name*. Section 6 covers that, and makes it rare.

### 3.4 Content authentication

On untrusted transports, a document has to carry its own proof. The proposal is:

- **One signature per publish event.** The identity, through a publishing key it has
  delegated (section 4), signs a **state head**: the archive index's bytes as served
  (§6.2), extended with each item's document hash. An item document or pinned file then
  verifies by hash against a signed head. A pin's hash is exactly what `cid` already names.
- **Sign bytes, not JSON.** The signature covers the exact bytes served, the same
  discipline as `content_hash` (§5.1, "the hash is over the bytes served") and #35's
  refusal of JSON canonicalization. A relay carries the bytes verbatim, and a byte it
  changes fails the check.
- **A withdrawn endcap is signed like any version,** so withdrawal (§9) reaches readers
  who never touch the web. This matters more off the web than on it: a relayed copy that
  outlives its withdrawal must be detectably stale. That comes from the head's sequence
  number, not from a fetch.
- **Small heads for small radios.** A LoRa frame holds at most 255 bytes, and a mesh
  packet's payload holds less. An **announcement** therefore carries only the identity,
  the head's sequence number and digest, and a signature, and the rest is fetched on
  request. The fields an announcement may carry are a profile's business. That it must
  verify against the identity is the spec's.

**What a signature does not claim.** A signature by the blyg's key says this blyg
published these bytes, and nothing about which person wrote them. `author` stays opaque
(#11), and #35's proofs of personal authorship stay a practice, not protocol.

## 4. Keys: root, delegation, rotation, recovery

The main cost of the model is here. Section 9 asks the most questions about it.

- **Two levels.** The **root key** signs only the inception record, rotations, bindings
  and delegations. **Publishing keys** sign state heads. The binding (or a delegation
  record it names) lists the publishing keys currently valid, each with a validity window.
  So a window gateway, a field node or a hosted studio holds a publishing key, never the
  root. A stolen gateway is revoked by the next binding, and the blyg goes on. This is the
  AT Protocol's split between rotation keys and the signing key, without its directory.
- **Rotation.** The root rotates by a signed rotation event that reveals the pre-committed
  next key and commits to a new one. Readers keep a short key-event log per identity, and
  the log is small: one entry per rotation, not per publish.
- **Compromise.** An attacker who steals the current root still can't rotate, because the
  next key was committed in advance. The owner rotates to the committed key, and readers
  accept the event with the longest valid log. If both the root and the pre-committed next
  key are lost and there is no recovery key, the identity is over. The blyg can start again
  under a new identity, and nothing cryptographic links the two. The design states this
  rather than inventing an escrow.
- **Where keys live is the client's business.** This includes hardware tokens, an exe.dev
  VM, a phone's secure enclave or a microcontroller's flash. The wire sees only public keys
  and signatures.

## 5. Web compatibility

Every 0.4 blyg is web-rooted, and stays valid.

- **Two identity kinds.** A *web-rooted* identity is an origin string, authenticated by
  where it was fetched: today's §12.2, word for word. A *key-rooted* identity is the
  self-certifying identifier, authenticated by signature. Readers support both. Nothing
  forces a web blyg to adopt keys before 1.0, and section 9 asks whether 1.0 should.
- **The upgrade.** A web origin becomes key-rooted by publishing in its manifest an
  inception record and a binding that lists its own URL as a locator. Readers that fetch
  the manifest from that URL see both statements at once, which is the same trust basis as
  #88's redirect: only the origin's controller can serve them there. From then on:
  - the URL is an alias of the identity, and every 0.4 reference that names it still
    resolves;
  - receivers match it exactly as #88 step 4 already substitutes a former origin.

  **The upgrade is one-way.** A later manifest without the binding is treated as a
  hijack or a failure, never as a downgrade, or the upgrade would protect nothing.
- **References.** A reference to a key-rooted blyg (§5.9) carries a new member, `ident`,
  and keeps `origin` as a locator hint. A 0.4 reader ignores `ident` and fetches `origin`
  as today, so it degrades to today's behaviour. The baked HTML gains `data-blyg-ident`
  beside `data-blyg-origin`.
- **The feed stays RSS on the web.** Invariant 2 is about the web locator, and it holds
  there. Other profiles need their own change signal, which on a radio is the announcement.

## 6. What changes in the spec

| Section | Change |
|---|---|
| Invariant 4 | "The only authenticated entity is the publication: a web origin by where it is fetched, or a key-rooted identity by its signature. Personal identity is never in the protocol." "DNS is the namespace" goes. |
| §4, §6.1 | The surface becomes five resources defined independently of transport. The HTTPS profile is today's text, and the manifest carries the inception record and the binding. |
| §5.1, §13.1 | Ids are scoped to the identity, not the locator where they were learned |
| §5.9, §10.2 | `ident` on references, `data-blyg-ident` in bakes |
| §6.2 | The state head: the index plus document hashes, signed |
| §8 | A pin is the identity's promise. Any locator may serve the bytes, and they verify by hash under a signed head. |
| §9 | The signed endcap. Staleness of a relayed copy comes from the head's sequence number. |
| §12 | Resolution gains a step: from an identity to its binding to a locator. A URL still resolves as today and may reveal a key-rooted identity. |
| §15.4 step 2 | For a key-rooted source, *verifies under the identity's key* replaces *served at the identity's URL*. The template detour of #61 and its third fetch go away. |
| §15 | Mention delivery becomes a per-profile service. The Webmention endpoint is the HTTPS profile's. |
| §16.13 | A locator change is not a move. `moved_from` stays only for web-rooted moves and for the upgrade. |
| New | Key events and delegation records, with their verification rules |

## 7. Locked decisions this touches

Fable rules on these, and the RFC states its case for each.

- **Invariant 4 and #11, "DNS is the namespace".** The invariant's purpose is to keep
  personal identity off the wire and to make the accountable party the publisher. Both
  survive: the identity names a publication, and a key is as accountable as a domain
  (more, since a domain can be lost to a registrar while a key is lost only by its owner).
  What goes is the claim that names must come from DNS.
- **#17 and #61, identity and trust by location.** Kept, word for word, for web-rooted
  identities. Generalized for key-rooted ones: the "location test" was always a proxy
  for "these bytes are the publisher's", and a signature is that claim made directly.
- **#122 and tn-11 §6, "never a signing key".** The refusal had two reasons:
  - a per-author key would make people addressable;
  - a signature on a request would give every origin a signing key that the design
    didn't need.

  The first reason stands: the key is the publication's, one per blyg, never in `author`.
  The second was true of sealed content and isn't true here, because untrusted transports
  can't work without one. The proposal is to keep tn-11's encryption key separate and add
  signing keys under the root. tn-11's grant paths are unaffected.
- **#1, the static file contract.** It survives as "a file contract over any transport".
  The files are the same five resources, a blyg still needs only something that can serve
  bytes, and on a radio that something is a microcontroller.
- **#87, the fixed name.** Holds for the HTTPS profile, and for the same reason: a party
  holding a web locator needs somewhere to start.
- **#88, succession.** It shrinks, as section 3.3 says.

## 8. Positions held

1. Identity, locator and binding are three separate wire concepts, and references name
   identities.
2. A key-rooted identity is self-certifying, derived from an inception record with
   pre-rotation, and needs no directory or DNS.
3. Signatures cover served bytes, once per publish event, through a signed state head.
   Item documents and pins verify by hash.
4. Root and publishing keys are separate, and devices hold only publishing keys.
5. Web-rooted identities stay valid indefinitely, and the upgrade to key-rooted is
   one-way.
6. Transport profiles are separate documents. The spec defines resources and verification,
   not radios.
7. Personal identity stays out: the key authenticates a publication, not an author.
8. This is a new protocol version by #43, scheduled before 1.0.

## 9. Questions for comment

1. **Spelling.** Adopt an existing self-certifying DID method (`did:keri`, `did:webs`,
   `did:peer`), or a Blygger-specific scheme with the same properties? #71 leans toward
   adopting one, provided it can be verified with a standard library (the rule from
   session 29).
2. **Algorithms.** Ed25519 only at first (WebCrypto, Go, every microcontroller library)?
   Or secp256k1 too, for interop with Nostr and Ethereum-derived `ids` (tn-6)? Each added
   algorithm is a conformance cost (#103). One known gap: Python's standard library has no
   Ed25519, so a Python reader would need a dependency to verify. The session-29 rule asks
   that a normative rule be satisfiable from a standard library, and Fable should weigh
   this gap against it.
3. **1.0 and keys.** Should 1.0 require new blygs to be key-rooted, or keep web-rooted as
   a permanent first-class kind? The first makes the medium transport-independent by
   default. The second keeps "anything that can serve files" true for someone with only a
   static host and no wish to hold a key.
4. **What is signed.** Is a signed state head per publish enough, or do relays need
   self-verifying single items, each signed, so that one document can travel alone? The
   second costs a signature per version and helps radios most.
5. **Revocation reach.** A revoked publishing key's signatures from before revocation:
   valid, or suspect? The answer decides whether a stolen gateway's past output must be
   republished.
6. **Locality.** Should a geographic position or radio footprint be a manifest member, or
   left entirely to profiles? The proposal treats locality as first-class. This RFC leaves
   it out, because nothing in verification depends on it.
7. **Mirrors.** With signatures, a third party can serve a blyg's bytes verifiably. Should
   a binding be able to list mirrors the blyg didn't run? Or are such copies retention
   (§13.4, #74), outside the binding?
8. **Relation to RFC-4** (responding from anywhere). Does a key-rooted identity give
   RFC-4 its "find the reader's studio" answer, through the reader's own binding?

## Appendix A. What BlyggerMesh asks of the spec, and what it doesn't

| Proposal section | Needs from the spec | Stays outside |
|---|---|---|
| §2 identity–locator bindings | This RFC, sections 3–5 | Key storage on devices |
| §3 "publication rather than messaging" | Nothing new: items, versions, pins and threads as they are | — |
| §3 discovery without connection | Announcements that verify against an identity (§3.4) | Packet encoding, airtime, rate limits |
| §3 locality first-class | Question 6 | Direct and relayed encounters are a reader's observation |
| §5 window gateway | Publishing keys delegated by the root (§4) | Firmware, Wi-Fi provisioning |
| §6 announcements | The minimum verifiable content: identity, head sequence, digest, signature | The compact encoding: the radio profile |
| §7 "carry cached data onward" | Self-verifying bytes, signed endcaps (§3.4) | Mule scheduling |
| §8 larger artifacts | Hash-verified retrieval over any locator (§8 pins, `cid`) | Wi-Fi wake-up, BPv7 |
| §13 authentication from untrusted relays | Section 3.4: the proposal's hardest open issue is this RFC's core | — |

**Not opened:** a radio profile in the spec, any vendor dependency, personal identity,
person-to-person messaging. The proposal itself says it is "a publication and interaction
layer", not a networking protocol, and the spec should stay one level above that again.

## Appendix B. Precedents

- **Name separate from address:** HIP (RFC 7401); LISP (RFC 9300); Named Data Networking,
  where every data packet is signed and named by content, not location.
- **Self-certifying names:** libp2p Peer IDs; `did:key`; SSB feed ids; Nostr public keys.
  All of these are a single key and can't rotate. KERI autonomic identifiers have
  pre-rotation.
- **Signed locator records:** IPNS records; Nostr NIP-65 relay lists; AT Protocol DID
  documents naming a PDS.
- **Signed histories verified at relays:** AT Protocol repository commits; SSB logs.
- **Store and forward:** Bundle Protocol v7 (RFC 9171).
- **Typed addresses:** libp2p multiaddr.
