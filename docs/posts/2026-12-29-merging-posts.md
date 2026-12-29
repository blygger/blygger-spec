# Merging posts: raw merges and finished merges

*Merge shipped in Blygger Studio 0.87.0. This post explains what it is for, how to use it, and where its work stops and yours begins.*

Writing in public leaves loose ends. You post about an idea on Monday, forget, and post about the same idea on Thursday. Or you try an argument two ways, as two posts, and a month later you know the answer is a mix of both. Either way, two items now hold one piece of thinking, and readers find half of it at a time.

Venkat Rao asked for a way to fold one post into another, after the page merge in Roam. In Blygger Studio that is now **merge**: take a pinned version of one item, and add its text to another of your items.

## Two stages: the raw merge and the finished merge

A merge happens in two stages, and the studio does only the first.

**The raw merge** is mechanical. The studio copies the source's text to the **bottom** of the target, and doesn't touch anything above it. Quotes in the source arrive as attributed blockquotes, and any machine-generated passages stay marked as generated, just as when you fork. The target now holds both texts, one after the other, with any repetition intact.

**The finished merge** is editorial: turning the two texts into one piece. That means cutting what's said twice, choosing the better of two phrasings, reordering, and deciding which version of a claim you still hold. No rule can do that for you, so the studio doesn't try. It's the author's responsibility.

It's also work you can delegate, in either of two ways:

- **With TK.** Wrap the whole raw merge in a `[TK]` scope, and start the scope with an instruction such as *"Merge these two drafts into one post. Remove repetition, keep the clearer phrasing of each point, and keep every quote word for word."* Press Generate, read the result, and edit it until it says what you mean. Publishing strips the scope down to its output. TK is the quickest route, and it has real limits, listed below.
- **With a coauthor agent.** An agent that edits your drafts can do the same job, then hand the draft back for you to review and publish. The reference agent, [blygger-coauthor](https://github.com/blygger/blygger-coauthor), works through a grant that can edit working copies but never publish. Its jobs today are writing a post and copyediting one, and finishing a merge is a natural next job.

Either way, you publish. Nothing about a merge goes public until you press Publish.

### The limits of finishing a merge with TK

A TK scope was built for generating a passage from an instruction. Using it to rewrite a whole post works, but it brings some consequences that are easy to miss:

- **Everything in the scope comes out as machine-generated.** The output is disclosed as generated text, including the sentences that were originally yours and passed through unchanged. If you want your own words to publish as your own, keep them outside the scope, or finish those parts by hand.
- **Quotes can stop being quotes.** In the raw merge, the source's quotes are attributed blockquotes. A model asked to merge may trim, paraphrase or drop them, or lose the attribution line beneath them. A changed quote is no longer what its author wrote. Check every quote against the original before you publish.
- **A scope can't contain another scope.** If the raw merge brought in passages already marked as generated, they arrive as their own spans and can't sit inside your scope. Keep them outside it, or unwrap them first.
- **The scope's text is the instruction, and instructions are read.** Every link inside the scope is followed before generation: web pages are fetched (up to eight), linked items are read, and each one is disclosed as a source of the generated text. A merged post full of links can turn into a long list of sources, and a page that can't be read stops generation until you say whether to go on without it.
- **Long merges are harder.** The whole raw merge goes to the model in one request. The longer it is, the more likely the model is to skip a passage, repeat one, or blur two claims that should stay distinct.

### Complex merges need a person

Merging prose is like merging code. When two branches touched different parts of a file, a merge tool resolves them cleanly. When both changed the same lines in different directions, someone who understands the intent has to decide. Two posts that repeat each other merge easily, by machine or by hand. Two posts that disagree, or that develop an idea in different directions, don't, because only the author knows which version of a claim they now hold. Expect to stay in the loop for those: read the finished merge against both sources, and treat whatever an agent or TK hands back as a proposal to review, not a result to publish.

## Two examples

**Two posts on the same topic.** You posted *"Notes on pace layers"* in October, and *"Pace layers, again"* in December without remembering the first. Open the December post's ⋯ menu in Reading and choose **merge**. The studio offers to pin its current version if it isn't pinned, and then asks which of your items to merge it into: choose the October post. Its editor opens with December's text at the bottom. Finish the merge yourself, or ask TK or a coauthor to, and publish. The October post's next version records that it took in December's words. Then the studio offers to **withdraw** the December post, leaving a pointer behind. Anyone who arrives at it reads **Merged into "Notes on pace layers"**, with a link.

**Two takes on one idea.** You aren't sure whether an argument works better as a story or as a list of claims. So you fork your post, write the other version in the fork, and publish both. Readers can respond to either. A month later you know the best version uses parts of each. Open the original's editor, choose **merge from…** in its ⋯ menu, and pick the fork. Both versions are now in one draft, and the finished merge is a synthesis, not a deduplication. When you publish, the record says the new version took in the fork's words. Then withdraw the fork, or keep it, if the two takes are still worth reading side by side.

## How to start a merge

- **merge** is in the reading ⋯ menu, just below **fork**, and beside fork on a pinned version in an item's history. Start there when you're looking at the item to be absorbed.
- **merge from…** is in the editor's ⋯ menu. Start there when you're in the item that absorbs. It works on drafts too.
- The source must be a **pinned** version. For your own posts, the studio offers to pin it for you, and it says before you confirm that a pin is permanent. For someone else's post, it offers only the versions its author has pinned.
- Until you publish, the editor says **"merging …"** above the text. Discarding your changes cancels the merge.

## What it isn't

**A merge is not a retraction.** It pins the source's version for good, and a withdrawn item's pinned versions stay readable. If you want words gone, a merge doesn't do that.

**A merge is not lineage.** The absorbing item keeps its own history. It doesn't become a fork of what it took in, and readers aren't told it still resembles the source.

**The pointer needs both sides to agree.** A withdrawn post says "merged into …" only when the post it names records the merge in its own changelog and is still published. Withdraw the target later, and the pointer quietly disappears.

**Merging someone else's post notifies them as a notice.** If you merge a pinned post from another blyg, its author's studio receives a mention and verifies it. It's filed as a notice, beside links, never as a response, because taking in someone's words isn't replying to them. Their post stays theirs. The studio offers to withdraw only items of your own.

On the wire, a merge is two small citations, `merged_from` on the absorbing version's changelog entry and `merged_into` on the withdrawal endcap, specified in §16.17 of the [0.4 draft](https://blygger.org/spec/0.4/). They were tested across live blygs on 29 December 2026, and other clients can read or ignore them as they choose.
