---
status: accepted
date: 2026-11-30
decision-makers: the maintainer
---

# The plan card is written while the team talks

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The hand-off card is the plan ([decision 0004](0004-hand-off-card-is-the-plan.md)),
in four parts: product, UI/UX, tech (architecture and design) and testing.
It was written once, at the end, by a spec writer reading the
conversation. The board showed nothing of these parts, so the team could
not see that tech, say, had never been talked about: they found out when
the card came with a whole section marked _Proposed_, after the
exploration was closed. How do the team and the kobold plan every part of
a change, and leave with a shared understanding?

## Considered Options

- Keep the spec writer at the end, and tag each board thing with its part.
- A second kobold drafts the card in the background after each turn.
- The explorer writes the card itself, while it talks.

## Decision Outcome

Chosen: the explorer writes the plan card while it talks (`write_card`),
in the four parts. Each line is agreed, with where the team decided it (a
board thing or the conversation), or proposed, with why. What is still
open is its agenda: it reads the card each turn, and its one question goes
to the biggest gap once the topic at hand is settled. Each open decision
is set up as a choice: what the product has first, then what the web says
(it may search and read pages, with general words only), the trade-offs,
the sources and its recommendation. Choices can be answered in more ways
than one option: several, scope (now, later, not), order, amount. The
team sees the card beside the board, agrees to proposed lines and
questions any line. The estimate (and the parts, over the team's limit)
are on the card too, so a card too big for one go shows while it can
still be made smaller. At hand-off the card is the spec; an agreed line
whose decision is no longer on the board is handed off as proposed.

### Consequences

- Good, because the gaps show while the team can still decide them, and
  the hand-off needs no second model run.
- Good, because tech and UI/UX choices are made with real facts and their
  sources, not filled in by the builder.
- Bad, because the explorer grades its own card; the source rule (an agreed
  line names where it was decided, checked at hand-off) keeps it honest.
- Bad, because searching the web makes some turns slower.

### Update, 2026-12-01: no source rule

An agreed line no longer names where it was decided, and the board's
Sketch and Agreed badges are gone: what is decided is said in the plan
and by the option picked ([decision 0018](0018-board-by-topic-only-the-prototype-agreed.md)).
Hand-off needs Product, UI/UX and Tech each with something on the card,
and no questioned line.

### Update, 2026-12-01: a spec with pictures

The card opens as a spec over the whole page. Each part can carry up to
three Mermaid pictures the explorer draws (`picture_card`), and the
decided choices go with it, with their trade-offs and sources. The issue
the builder gets is the same Markdown: GitHub draws the Mermaid pictures,
so the team and the builder read the same spec.

## More Information

An exploration without a card (from before) is still written by the spec
writer at hand-off (`packages/skills/guides/handoff-spec.md`). Testing is
written by the explorer alone; the team is never asked about it. Who
agreed each line is not kept: Kobble does not know which person is at the
page.
