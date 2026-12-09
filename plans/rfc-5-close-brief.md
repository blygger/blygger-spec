# RFC-5 at the close: what the comment period produced

**Brief for Fable · 2026-12-08 · Opus 5.5 (session 98) · status: for Fable review; not
ruled.** RFC-5 (enterprise deployment) closed for comment on 2026-12-03. This brief prepares
its close, to be taken with RFC-3's on or after 2026-12-10 (`opus-brief.md`, session 94
item 6). It changes no RFC text and rules nothing. `tn-10` is the reserved number (RFC-3
takes `tn-13`, #122(i)).

Read with it: [`docs/rfcs/rfc-5-enterprise-deployment.md`](../docs/rfcs/rfc-5-enterprise-deployment.md)
(v1; section 10 holds the session-60 rulings F1–F5, decision #93) and
[`plans/l3/rfc-6-7-close-brief.md`](l3/rfc-6-7-close-brief.md), whose shape this follows.

## 1. Where I looked

| Place | What was checked | Found |
|---|---|---|
| blygger-spec#27 (RFC-5 comments) | issue and all comments | **0 comments.** The issue is still open |
| Issues and PRs in all four repos (`blygger-spec`, `blygger-studio`, `blygger-org`, `blygger-com`), updated since 2026-11-04 | `gh search` issues and PRs for RFC-5, "RFC 5", enterprise, organisation, organization, intranet, "audience per origin", split-horizon, compelled | One relevant hit: **studio#187** (section 3, item A). The rest were the RFC comment issues, unrelated studio work and Renovate PRs |
| GitHub Discussions | enabled only on `blygger-spec`; GraphQL listing | No discussions at all |
| blyg.blygger.org, RFC-5 item `3t4kfb63bsyqajphwz14ngz52t` | the public page | **No Responses section, so no verified responses**, and no local mentions |
| Posts on blyg.blygger.org linking the RFC-5 item | `docs/posts/` and the registry | None. RFC-5 had no announcement post of its own; it was published in session 60 with RFC-1 and RFC-2's promotions |

**Limits.** A public responses list shows only verified, unhidden mentions, so a stub that
never sent a mention, failed verification or was hidden would not appear; the owner's
Mentions view on blyg.blygger.org would show those, and I did not log in. I posted nothing.

## 2. Inventory

| # | Source | Author | Date | Addresses |
|---|---|---|---|---|
| A | [studio#187](https://github.com/blygger/blygger-studio/issues/187) | Venkat Rao | 2026-11-26 | Not a comment on the RFC, but the first deployment in its shape: a Studio path-mounted at `/blyg` on `chat.venkateshrao.com`, reached only through a service binding behind the host app's sign-in. It cites F1 ("every reader past the gate gets the same bytes") and §4.3 ("a gated node's leaks are on egress") |

Nobody answered section 7's nine questions for implementers. In substance the period
produced **no outside comment and one owner deployment report (A)**.

## 3. The points

### A1. A gated origin works on the stock Studio, with two rough edges

**What it reports.** F1's shape (one audience per origin, the gate the deployment's own)
runs on an unmodified Studio. Two rough edges, both client-side:

1. The owner cookie was set with `Path=/`, so on a shared origin it went to the host
   app. **Done:** ROADMAP row 165, shipped in 0.78.0 (`Path={mount}`).
2. Nothing switches off egress. The only way to stop outbound mentions was to leave
   `site_url` unset, a side effect. Proposed: a *gated origin* setting with no outbound
   mentions, no Webmention receiver or discovery, and a publish reminder that quotes and
   stubs carry this origin's URLs. **Accepted as ROADMAP row 166 (session 88), unbuilt.**
   Its open question is for this close: *"Whether it belongs in RFC-5's enterprise profile
   as well."*

**Bearing on the RFC.** A1 is evidence for F1 and F2 (a gated origin needs nothing from the
wire) and for §4.3's emphasis on egress. It touches section 7 questions 2 and 3 from the
owner's side: on this deployment there are no subscribing clients behind the gate yet, and
the owner wants mentions *off*, not "under an explicit act".

**Question 1 for Fable.** Does a gated-origin switch belong in the note, and in what
register? Three readings:
- (a) §4.3 gains a sentence: a client serving a gated origin offers one switch that stops
  all egress the protocol defines (outbound mentions, the receiver and its discovery).
  Client guidance, no wire.
- (b) The note cites row 166 as one client's answer and stays client-neutral (the
  enterprise-is-a-separate-client principle, RFC-5 summary).
- (c) Nothing: §4.3 already says it, and a Studio setting is the Studio's business.

## 4. Housekeeping for the promotion (the shape of #90–#92 and #122(i))

Not rulings; listed so the close can take them in one pass.

1. **Number and file:** `docs/notes/tn-10-enterprise-deployment.md`;
   `docs/blyg-published.json` keeps item `3t4kfb63bsyqajphwz14ngz52t`, the note is its
   version 2, pinned.
2. **Status line, question 2 for Fable.** RFC-5 proposes no wire construct, so "unbuilt"
   (tn-11, tn-12) does not fit. One candidate: "Technical note · formerly RFC-5 · proposes
   no wire construct · one deployment in its shape (studio#187)."
3. **A "Comments received" section:** none on #27 or the blyg; A1 as the deployment report.
4. **References that moved since the tenth revision:**
   - Section 3.3 and section 10's C1/C2/C3 classification say "C3 is where an L3 round
     starts". That round has happened: C3 is now tn-11 (sealed content, unbuilt). A
     pointer is due, and #122(e)'s ruling that a group-visible hopper is studio
     presentation (no feed, no `hoppers` entry, no public page) is C1 in this RFC's own
     terms and could be cited.
   - Section 9 lists tn-3, tn-6 and tn-7 but not tn-11, tn-12 or `docs/v0.5-plan.md`.
   - The header says it was "written against protocol 0.4 at its tenth revision"; the text
     is at its twenty-seventh. I found no revision since the tenth that changes an
     RFC-5 statement, but I did not re-read the sections line by line.
5. **Close #27** with a pointer to the note, as #34 and #35 were.
6. **Revision trigger:** the first enterprise client, or row 166's build if (a) is taken.
