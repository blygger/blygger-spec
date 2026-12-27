# Proposal: merge-in — folding one item into another

**Status:** RULED, reshaped — decision #127 (Fable 5.2, session 109, 2026-12-27). The ruled shape is spec §16.17, with `merged` renamed `merged_from`, the absorbing version's pin optional, the cross-check unconditional and `merge` a notice; reasoning `v0.4-plan.md` §35. The text below is the proposal as drafted.
**Origin:** Venkat's fragment of 2026-12-27,
[venkateshrao.com/blyg/f/28z44fyzy15kvdr83wy4ps677p](https://venkateshrao.com/blyg/f/28z44fyzy15kvdr83wy4ps677p/):

> One Roam feature that doesn't exist in Blygger is merging two pages into one by
> renaming them to be the same. This would actually be tricky to do. What you want is
> multiple-inheritance fork, where more than one parent can exist for a forked page and
> you must assume the content to be an arbitrary mix of both. I think the missing
> primitive action is merge-in, where you choose an existing target for a forked page you
> merge into.

**Target version:** 0.4 (still DRAFT), additive. Or 0.5 if the ruling prefers it.

## 1. The gap

In Roam, giving two pages the same name merges them: their content is combined, and every
reference to either one now leads to the merged page. Blygger has no equivalent. Today an
author who forked an item (X, `forked_from` a pinned version of someone's S), and who
already has their own item on the topic (Y), can do two things by hand:

- copy X's words into Y and publish a new version of Y;
- withdraw X, perhaps with a note naming Y.

Nothing machine-readable records that Y now contains X. A reader holding X sees it roll up
to null (§13.4) with no successor. A reader or tool following Y's ancestry can't learn that
X's lineage now flows into Y. And S's author never learns that their descendant was folded
into something else.

## 2. Why "multiple-inheritance fork" is the wrong shape

The fragment's first framing, a fork with more than one parent, collides with three
existing commitments:

1. **§5.6 rule 3, lineage is immutable.** It is "fixed when the item is created … a client
   MUST NOT offer a way to add, retarget, or clear it after the fact." Merging into an
   *existing* target Y means adding a parent to Y after creation. That is exactly the
   forbidden operation. This rule is what lets pins (§8) and endcaps (§9) carry lineage
   without drift.
2. **`forked_from` is one reference.** Making it an array changes the shape of a member
   every 0.3 reader parses. The same objection already came up against multiple parents in
   blygger-spec#12 (Glass Bead Game): it reopens #27's single-target shape
   (`pending-calls.md` item 12, recommendation to decline).
3. **A fork is a copy at creation** (§5.6 rule 6). A merge happens later, to two items that
   both already have histories.

So a merge is not lineage. It is **history**: an event in the life of both items. The
protocol already has an append-only home for events, which is versions and their changelog
entries, and an end-of-life document, which is the withdrawal endcap. The proposal records
the merge in those two places and leaves lineage untouched.

## 3. The design in one sentence

Merge-in is two publishes. First, **the target's next version** carries the combined words
and names what it absorbed in its changelog entry. Then **the absorbed item is withdrawn**
with an endcap that points at that version. No existing member changes meaning, and no
lineage is added after the fact.

## 4. Proposed rules

### 4.1 `merged` on a changelog entry (the target side)

A changelog entry MAY carry `merged`: an array of references (§5.9), each naming the
**pinned** version of an item whose words this version absorbed.

```json
{ "version": 5, "at": "2026-12-28T10:00:00Z", "note": "merged in my fork of S",
  "pinned": true,
  "merged": [ { "origin": "https://venkateshrao.com/blyg/",
                "id": "28z44fyzy15kvdr83wy4ps677p", "version": 3 } ] }
```

1. Each referenced version MUST be pinned at its origin, with the same check-at-publish
   and evidence rules as `forked_from` (§5.6 rule 2).
2. `merged` is fixed with the entry. Changelog entries are already append-only, so §5.6
   rule 3's reasoning carries over: the claim is about one version and never drifts.
3. The version that carries `merged` SHOULD itself be pinned (§8), because the absorbed
   item's endcap points at it (4.2). Pinning the version, rather than the item, is what
   keeps the pointer meaningful after Y changes again.
4. The content is an arbitrary mix. The protocol makes no claim about which words came
   from where. This is the fragment's "assume the content to be an arbitrary mix of
   both", and it matches how forks already treat their copied words (§5.6 rule 6).
5. A cross-origin reference SHOULD send a mention (§15.2) with relation `merge`, a new
   relation. Like `fork`, it is a lineage-class notice and quotes no words.

### 4.2 `merged_into` on a withdrawal endcap (the absorbed side)

A withdrawal endcap (§9) MAY carry `merged_into`: one reference (§5.9) to the pinned
version of the item that absorbed this one. That version's changelog entry SHOULD list
this item in `merged` (4.1).

1. Only an endcap carries it. The endcap is already the protocol's end-of-life document,
   and it already keeps `page` and `forked_from` because "where an item lives and where it
   came from are not what it said" (§9). Where it went belongs to the same class.
2. Withdrawal stays reversible. Republishing the item drops `merged_into` along with the
   endcap, as it does today for the empty content.
3. Readers that roll a withdrawn item up to null (§13.4) MAY instead offer, or follow, the
   successor. A reader SHOULD NOT follow it automatically across origins unless the
   successor's entry names this item in `merged` (4.1). That cross-check stops a stranger's
   endcap from redirecting readers to arbitrary items.
4. No cascade, as now (§9): a thread that baked the absorbed item keeps its snapshot, pins
   of it still resolve, and stubs of it stay stubs of it.
5. `forked_from` on the endcap is kept (§9), so the chain from the successor back through
   the absorbed item to its source stays walkable.

### 4.3 Ordering

1. Publish Y's new version, carrying `merged`, and pin it.
2. Withdraw X with `merged_into` pointing at that version.

The reference graph stays acyclic: Y's entry names X's last authored pin, which already
exists, and X's endcap names Y's new pin.

## 5. What a client would do

The Studio's "merge into…" action on a published item:

1. Choose a target among the owner's items.
2. Open the target as a draft, with the source's words appended in an editable block.
3. On publish, add the `merged` entry and pin both versions.
4. Withdraw the source with `merged_into` set.

Merging into an item on someone else's origin is not an action: you can only publish
versions of your own items. Pointing your own withdrawn item at someone else's item is
allowed, but readers only follow it if that item's changelog names yours (4.2 rule 3).

## 6. What changes for existing readers and documents

- **Readers:** none required. Both members are optional and additive, and readers ignore
  unknown keys (§3).
- **Documents:** none. No member changes meaning, and no 0.3 document becomes
  non-conformant.
- **Mentions:** one new relation, `merge`, in §15.2's list.

## 7. Alternatives considered

- **Convention only, no members.** Withdraw X with a note naming Y, and put a link in Y's
  changelog note. This needs no spec change, but nothing machine-readable connects the
  items: readers can't offer the successor, and lineage tools can't walk through the
  merge. The Studio could do this today.
- **Multi-parent `forked_from`.** Rejected in §2: it breaks rule 3 and the member's shape.
- **A top-level `merged_from` on the target item.** That would be mutable item-level
  lineage added after creation, which is rule 3's problem again. Keeping the claim on a
  changelog entry is what makes it immutable.
- **`stub_of` from X to Y.** A stub is a response that the stubber is still saying. A
  merged item has stopped speaking. It also overloads §10.6's verification.

## 8. Questions for the ruling

1. Is merge history rather than lineage, so that §5.6 rule 3 isn't engaged? Or does any
   machine-readable "this contains that" count as lineage?
2. Should this be protocol at all, or a convention or TN (§7, first alternative) until a
   second client asks for it? (TN-8's routing question: "would another client change?")
3. `merged` on the changelog entry versus on the version document, and does it have to be
   pinned?
4. Should `merged_into` require same-origin, or is cross-origin with the 4.2 rule 3
   cross-check enough?
5. Is `merge` a new mention relation, or does `fork` cover it?
6. 0.4 (still DRAFT) or 0.5?
