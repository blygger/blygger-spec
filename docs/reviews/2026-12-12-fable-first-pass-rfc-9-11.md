# First-pass round on RFC-9, RFC-10 and RFC-11

**Fable 5.2, session 100, 2026-12-12, at Venkat Rao's request.** A quick first pass on the broad
shape of three RFCs posted the same day before review. **Not a ruling under #90 and not a detailed
review.** Nothing here edits an RFC or amends a decision. The detailed review and the rulings come
after the comment period closes on 2027-01-12. Positions below are leans to carry into that review.
"Show-stopper" means unacceptable *as framed*; each one found can be repaired without abandoning the
RFC's direction. RFC-9 and RFC-11 can close on schedule; RFC-10 should be re-framed before the
close, so that comments argue with a shape that could be ruled.

| RFC | Verdict on broad shape | Show-stoppers |
|---|---|---|
| RFC-9, verification budget | Sound with reservations | None |
| RFC-10, unbundled origins | Direction sound; needs reshaping before the close | Three |
| RFC-11, client RAG | Sound | None |

## RFC-9: a verification budget

**Verdict: sound with reservations.** Tiering by the kind of failure is right, and so is the rule
that requirement language must match a check.

**Show-stoppers: none.** Comment 1 is an internal tension the edit must remove.

**Initial comments**

1. **The budget must not be able to buy down tier 0.** Section 3 says the failure decides the tier.
   Section 2 ("an existing feature moves down a tier") and section 5 ("Down: checks cost more than
   the failures they prevent") let cost decide it. For tiers 1–3 that is fine. For tier 0 it
   contradicts position 2. Lean: tier 0 membership is set by failure class only; if tier 0 alone
   exceeds the budget, the ceiling moves or the feature waits.
2. **A spec MUST is never tier 2.** Whatever the publisher and reader suites fail on (#48, #102) is
   tier 0 or 1 in the reference client by construction. The worked example is safe only because the
   2 s bound was a plan constraint, not spec text (#123 gave the burst no quantity). Say so, or the
   tier table will be read onto wire rules.
3. **Tier 0's list misses the hostile-input failures.** "Loss, leak, corruption, authorization"
   leaves out a stranger's bytes acting in the owner's session: the import sanitizer, the Webmention
   receiver's fetch bounds (§15.4, `self-host-plan.md` §9.1), token minting (#52). Add a fifth
   failure class.
4. **Where it lands.** #89 item 5 put one client's principles in the studio repo and said an RFC is
   for conventions across clients (#66). The RFC argues its own exception, and the comment route is
   harmless. But at the close #90 would make this a technical note, and notes are protocol design
   records. Lean: it closes into a studio document, with at most a pointer note.
5. **Measure minutes, not lines** (question 2). A budget per suite, in CI minutes against bugs
   caught, tells a reviewer what to retire. A 1.5 ratio does not.

## RFC-10: unbundled origins

**Verdict: needs reshaping before the close.** The three-concept model (identity, locator, binding)
is sound. The framing, one new version carrying all of it before 1.0, is not.

**Show-stoppers (three)**

1. **Baseline signature verification against the conformance-cost rule.** Section 5 says "Readers
   support both" identity kinds, and position 8 makes it a new version every reader implements. §3
   of the spec (#103) admits a rule only if a reader or receiver can meet it from a standard
   library, and lists SHA-256, not signatures. The RFC raises this only as question 2, about
   algorithms, citing the session-29 rule and not §3. Repair: verifying key-rooted identities is a
   capability a reader opts into (a level, as Level 3 decryption is under #99), never a baseline
   duty.
2. **"One signature per publish event" does not match how item documents change.** The signed head
   covers "each item's document hash". But the spec rewrites documents in place with no version and
   no publish event: the pin flag (§8), `pinned_at` and `cid` (#73, #74), `syndication` (#98, "never
   worth a version"). Either each of those re-signs, or documents fail their hash. Signing only what
   `content_hash` covers would leave `stub_of` and `transclusions[]` unsigned, and those are exactly
   what §15.4 reads. The RFC has to say what is signed.
3. **Withdrawal is touched and not acknowledged.** Section 7 omits #8, #18(c)/§13.4 and #12/§13.5.
   Three effects:
   - Location-authenticated text is deniable once withdrawn. A signed head makes every unpinned
     version provable forever by anyone who kept the bytes: close to an involuntary pin. (tn-11
     §3.11's request proof is a MAC that "convinces the home and nobody else"; a signature convinces
     everyone, for good.)
   - A relay or mule that serves another blyg's bytes is a re-emitter (§13.5), and §13.4 lets a
     reader retain only what the origin still serves.
   - "Detectably stale" holds only for a reader that later hears a newer head.

   Lean on a repair: heads carry an expiry; carried unpinned content lapses with it; pinned bytes
   may be carried indefinitely, which is §13.4's own line restated.

**First-pass lean on the two big asks**

- **(a) Invariant 4, "DNS is the namespace": lean yes, narrowly, and not on the RFC's argument.**
  The load-bearing clauses are "identity is never in the protocol" and "the only authenticated
  entity is the publication". #11's "DNS remains the namespace" was written against a shared
  namespace of people (`user@server`). A self-certifying publication identifier is neither shared
  nor personal, so #11's purpose survives. But "a key is as accountable as a domain" is wrong: a key
  is controlled, not accountable. #38's origin-level attribution, #93's compelled removal and #28's
  per-host rate limit all lean on DNS being owned by a reachable party and costing something.
  Conditions for yes: web-rooted identity stays a permanent first-class kind (question 3: no key
  requirement at 1.0), and a receiver may hold key-only senders as a lower class, as §15.6 does
  plain mentions.
- **(b) #122's "never a signing key": lean narrow it, do not reverse it.** tn-11 §6's stated reason
  is that the origin's key "signs nothing and claims no authorship", which is #101's second
  condition for sitting inside #11. Rejected design 11 follows from that. That sentence should stand
  for the encryption key. A separate publication signing key is admissible on the same two
  conditions transposed: one per publication, never in `author`, and it claims publication, never
  authorship. Section 3.4 already says this. The lean depends on show-stopper 3 being answered. One
  correction: "tn-11's grant paths are unaffected" is true only with a web locator, since the home
  document, grant files and request endpoint are authenticated by location.
- **Before 1.0: not realistic as a whole; scope it down.** Level 3 is designed and unbuilt, #109's
  rewrite is pending, and #21 makes text normative only after a build is exercised. No radio profile
  or second implementation exists. And 1.0 forecloses less than the RFC fears: `ident` beside
  `origin` is additive after any freeze. A first step:
  1. the 1.0 text names identity and locator as separate ideas (free, inside #109);
  2. `ident`, the inception record and the binding go into §16 as ruled shapes (#42);
  3. a web-rooted blyg may publish them and a signed head. A reader that ignores them stays correct,
     so this is revision-grade by #43 and can run on two live nodes;
  4. key-only blygs, other transport profiles and the §15.4 replacement wait for a later version,
     gated on a BlyggerMesh pilot.

**Initial comments**

1. **The upgrade turns a brief web compromise into permanent capture.** Whoever serves the manifest
   for an hour can publish an inception record, and "one-way" then locks readers to the attacker's
   key. The rule also lives only in the memory of readers who saw the upgrade. It needs §12.2's
   user-confirmed identity change and a settling rule.
2. **"The longest valid log" is not safe without witnesses.** KERI leans on witnesses and first-seen
   ordering, and a partitioned radio network has neither. Two valid forks should surface as a
   suspected history rewrite (§13.3, #18b), never resolve silently.
3. **Section 7's list is incomplete beyond withdrawal.** It should also treat invariant 2 and #4 (a
   key-only blyg has no RSS feed and no L0 floor) and §16.8's "content-addressed identity" with #2.
   First read on the last: not violated, because an inception record never changes, but the RFC must
   say so.
4. **A pin off the web.** §8 rule 1 promises "200 forever" at a URL. An identity with no host can
   promise verifiability, not availability. Which one a pin means decides §13.4's retention test and
   §5.6's lineage rule.
5. **References to a blyg with no web locator.** §5.9 requires `origin` on a remote reference and
   §12.2 compares it byte for byte. "`origin` stays as a locator hint" does not say what it holds
   for a key-only blyg, or which locator when there are several.
6. **Spelling and algorithms** (questions 1, 2). #71 favours an existing method, and #103 favours a
   property checkable without a resolver library. `did:keri` and `did:webs` bring CESR and witness
   machinery. Lean: the smallest self-certifying profile that can be stated as a property, Ed25519
   only.

## RFC-11: retrieval over a client's own history

**Verdict: sound.** Client guidance with no wire construct, which is where #99 put RAG ("Track 2
client work"), built only on text that exists.

**Show-stoppers: none.**

**Initial comments**

1. **"Used" means "fed": agreed.** It follows §16.16 ("built from what was read, never inferred from
   the output") and #117. On question 1, lean yes to one clarifying sentence in §5.7 rule 1 at the
   close. It is revision-grade by #43, and spec text, so Fable's.
2. **Item 35 is not ruled by this RFC.** "Act as if §13.4 covers derived data" matches the expected
   answer under #18(c) and #122's lapse ruling. Rule item 35 in the same round as this RFC's close,
   so the note cites a ruling and not a recommendation.
3. **A weak reason in section 3.** Own unpinned history is kept out of published generation because
   "nobody can follow" the reference. That is true of every reference once its target is edited. The
   real grounds are §5.7 rule 8 (the generator is fed the current snapshot) and #8 with #40:
   withheld text must not come back through a paraphrase.
4. **Hosted providers and withdrawal.** Section 7's provider rule rests on consent. A stronger
   ground is that withdrawal and lapse cannot reach text a provider retains, so §13.4 becomes
   unmeetable. The same applies to the chunk export in section 6: text exported is a copy no endcap
   reaches. Both need a retention sentence.
5. **Coupling to RFC-10.** Describe the chunk key as "the §5.9 reference, whatever it then is", so
   that an `ident` member needs no change here.
