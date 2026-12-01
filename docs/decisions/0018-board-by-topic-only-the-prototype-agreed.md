---
status: accepted
date: 2026-12-01
decision-makers: the maintainer
---

# The board is sorted by topic, and only the prototype is agreed

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

The exploration's board read like a flow chart, not a whiteboard: every
thing sat in left-to-right columns along its arrows, nearly every thing
hung off an arrow from the problem, and every card had the same frame
with a drag bar, a kind badge and a Sketch or Agreed badge. Two ways of
saying "agreed" lived side by side: the badges on board things, and the
agreed lines of the plan card ([decision 0017](0017-plan-card-written-while-talking.md)),
which also had to name where each line was decided. The team found this
machinery too much. How does the board read as a whiteboard, with
structure, and how is "decided" said once?

## Considered Options

- Free placement, with a Tidy up button that lays the board out on demand.
- Fixed zones for Product, UI/UX and Tech, matching the plan card.
- Groups by topic that the explorer chooses, laid out automatically.

## Decision Outcome

Chosen: groups by topic, chosen by the explorer. A thing carries a few
words of a topic (`group`), set when it is added or with `group_things`.
The board packs a group's things together in a named, lightly tinted
frame (ELK rectangle packing), and lays out the groups and loose things
along their arrows (ELK layered), so related things sit together and
arrows are rare (`packages/dashboard/src/lib/group-layout.ts`). Doodle's
notes are small yellow sticky notes of a few words (at most 140 letters),
the team's own blue ones; neither has a frame or badge.

"Decided" is said once, in the plan: an option picked on a choice, and
agreed lines on the plan card. The Sketch and Agreed badges are gone;
only a prototype is agreed, the one to build (Build this, on its bar). A
plan line no longer names where it was decided. Hand-off needs the
prototype to build with its variant, when there is one, Product, UI/UX
and Tech each with something on the card, and no line the team asked
about still waiting; an exploration with no card at all (from before)
needs an option picked.

### Consequences

- Good, because the board reads by topic at a glance, with less chrome.
- Good, because the team says what is decided in one place.
- Bad, because the layout is still automatic: a person can move a thing,
  but it then leaves its group's frame.
- Bad, because the explorer's own words grade its plan, with no source
  to check against; the team questions a line they doubt.

## More Information

The guide is `packages/skills/guides/exploration-coach.md`;
[Explorations](../reference/features/explorations.md). Fixed Product,
UI/UX and Tech zones were left out: they would make the board a form
again, and the plan card already shows the three parts.
