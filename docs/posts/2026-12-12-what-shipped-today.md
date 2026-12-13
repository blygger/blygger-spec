# What shipped today: replies that say what they answer, quotes that stay fresh, and posts shown as written

*From the Blygger Project. Three studio releases went out on 12 December 2026: 0.79.0, 0.79.1 and 0.80.0. This is a tour of what you'll notice, with thanks to the people whose reports and reviews shaped it.*

If your blyg runs Blygger Studio, the version on the three nodes the project runs is now 0.80.0, and an upgrade brings all of the below. Each release has its own announcement with the full notes: [[1sd7dks7yg8yhsy9w18k7badfb | 0.79.0]], [[4zqe9pmvdjx6hezxw3np9g5w2c | 0.79.1]], [[04ap85cns258sr1r265b47katw | 0.80.0]].

## Replies say what they answer

A stub is a reply, and it names the one post it answers, but it doesn't have to quote any of it. Read in Reading, a one-line reply could look like a non sequitur. @aneesh put it plainly in a thread this week: a reply "does not show as a reply in stock studio".

Now it does. A reply's card and its full view lead with **↩ in response to …**, naming the post it answers and where it lives. When the reply quotes nothing, the opening lines of the post it answers show underneath, so you can see what's being answered without leaving the card. If your node doesn't follow that blyg, the studio reads the opening from its own blyg when the card appears, and stores nothing.

Two related changes:

- **Every post has a full view.** ⋯ → **open** works for short posts as well as long ones.
- **Select a passage, then stub.** In Reading, select some words in a post and press **stub ↗**, and your reply opens quoting just that passage. With nothing selected it quotes the whole post, as before.

## The "in response to" link goes to a page

@jenna's blyg, and @mikecasey's, showed a bug in how replies are cited. A reply to a post the replying node hadn't yet brought in (because it was made with a tool, or published a few minutes after the post appeared) linked its "In response to" line to the post's data file. Readers clicked through to raw JSON. The studio now looks up the post's own page when the reply is made, so the citation links somewhere a person can read. Replies already published keep the citation they were published with, but your own pages show the page once your node knows it.

## Quotes stay fresh, and you see what changed

When you quote someone, your thread keeps the words as they were when you published. That's deliberate: a quote is what you chose to answer. But the source can be edited later, and until now refreshing every stale quote was manual work. The quote refresh helps with that:

- **Settings → Housekeeping** can re-bake stale quotes for you on a schedule (hourly, every six hours, daily, or weekly), a few threads per run. Each refresh is an ordinary republish with a note that says so. A blyg that upgrades starts on **Run now only**, so nothing happens until you choose.
- **The Updates tab is now Stale Refs.** It shows which threads have quotes behind their sources, lets you refresh one thread or all of them, and asks before refreshing everything.
- **Every re-baked quote leaves a flag** with its old and new words side by side, so you can reread what your thread now quotes and rewrite around it if the meaning shifted.
- **Threads that can't be refreshed are listed with the reason**: a withdrawn source, say, or a passage that's no longer there. There are three standard ways out: replace the quote with a short notice, mark the thread for editing, or withdraw it.

## Generated text stays marked when you move things around

The studio marks the parts of a post a model wrote, and discloses them when you publish. @aneesh found that the marks were kept by position. If you typed, pasted, moved or deleted a `[TK]` scope above a generated one, the wrong words could be published as machine-written, and the model's words with no disclosure at all. 0.79.1 makes the marks follow the words themselves, through edits, cut and paste, and undo. If you've published posts with more than one generated scope, it's worth checking that the right text is marked.

## Posts are shown as written

@jenna reported that a correction like "Specs are for ~~insects~~ agents" showed in the Agentic feed as "Specs are for insects agents", which says the opposite. Looking into it turned up a general habit: wherever the studio showed a post's opening words, it reduced them to plain text. That lost strikethroughs, turned 10^6^ into 106, printed formulas twice, dropped images, and sometimes presented a thread's quoted words as the poster's own.

In 0.80.0, every place in the studio that shows a preview of a post renders it as written, with italics, strikes, superscripts, formulas and images, and leaves out words quoted from someone else. That covers Agentic feed cards (the built-in digest's conversations included), "in response to" lines, Reading titles, search results, the `[[` picker, your list of items on the compose page, and the Signals page. Plain text remains only where the destination can't show anything else, like a feed title or a browser tab, and even there a struck word shows as ~~struck~~.

## A blockquote button

The editor's tool row has a new button that puts `>` before the selected lines: an ordinary quote of anything you like, not a verified quote of a post. Press it again to remove the quoting. It always leaves a blank line around the quote, so it never accidentally attaches to a quoted post above it.

## Smaller things

- The login and consent pages name the blyg you're signing in to.
- The box on public pages that discloses AI-generated text keeps its two columns when a post drew on sources with long names; before, the values could squeeze to one character per line.
- Each version of a post now keeps the byline it was published with.

## Thank you

- **@kyle** (Kyle Mathews) reviewed the 0.79 work closely enough to find problems that would have lost an editor's unsaved words. He also built the testing framework that caught a regression in today's batch before it shipped.
- **@aneesh** (Aneesh Sathe) reported the generated-text bug with eleven careful cases, all of which are now tests, and pointed out that replies didn't read as replies.
- **@jenna** (Jenna Dixon) reported the struck-through text, with screenshots from the studio and from Blyglet, and her own blyg showed the JSON citation links.
- **@mikecasey** (Mike Casey), whose blyg showed the citation bug a second time and made the cause clear.
- Venkat Rao asked for each of today's features and decided what shipped.

Today also brought three requests for comments, on how the studio spends its testing effort, on separating a blyg's identity from its address, and on searching your own reading history. They're explained in [[20exh8ffq152jdz9xa2e0btnk6 | their own post]].
