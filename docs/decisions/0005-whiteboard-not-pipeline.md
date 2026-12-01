---
status: accepted
date: 2026-11-22
decision-makers: the maintainer
---

# Doodle's board is a whiteboard, not a pipeline

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

An exploration's board laid its things out as a pipeline, one after another
in a set order, with many notes. It read like a form to fill in rather than
a picture of the idea, and Doodle often drew before it had thought the
question through. How should the team and Doodle think together on the
board, and who makes the prototype?

## Considered Options

- A pipeline: problem, then options, then a choice, then a prototype, each a
  new thing on the board.
- A whiteboard: one living picture, changed in place, with Doodle thinking
  first.

## Decision Outcome

Chosen: a whiteboard. Doodle thinks before it answers (what is asked, what
it checked, the ways, what is missing, where it goes), then keeps one living
picture changed in place, with decisions folded into it, open points marked
"?", and rare one-line notes: pictures over text. **Tinker** is the maker:
Doodle asks it for the prototype, and Tinker builds it from the product's
design system.

### Consequences

- Good, because the board shows the idea as it is now, at a glance.
- Good, because thinking and making are two jobs, each with its own kobold.
- Bad, because the history of the thinking is in the conversation, not on
  the board.

### Update, 2026-11-22: laid out left to right again

The board was first laid out as a whiteboard too, spread in every direction
(ELK stress) around what people placed. Its things join right side out,
left side in, so arrows bowed out and looped. The board is still a
whiteboard in what it holds (one living picture, pictures over text), but
it is laid out left to right again, in columns along its arrows (ELK
layered). A thing a person moved stays where they put it, but the others
are no longer laid out around it.

### Update, 2026-12-01: grouped by topic

The board is laid out by topic: the explorer puts things under a few
words of a topic, each group's things are packed together in a named
frame, and the groups and loose things are laid out left to right along
their arrows. Notes are small sticky notes
([decision 0018](0018-board-by-topic-only-the-prototype-agreed.md)).

## More Information

The guide is `packages/skills/guides/exploration-coach.md`;
[Explorations](../reference/features/explorations.md).
