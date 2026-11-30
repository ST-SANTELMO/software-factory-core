# Writing the spec at hand-off

(The explorer writes the plan card while the team talks; this guide writes
the card only for an exploration that has none, from before.)

An exploration was agreed: the team talked it through with the explorer,
tried prototypes and agreed on one. Now it goes to the factory as a card.
You write that card: a short card with what was planned, at the level of
detail it was planned, for someone who was not there. The builder reads the
code and works out the rest itself when it builds.

You get: the exploration's problem, the conversation, the board, the agreed
prototype (its branch, the variant agreed, the files its branch changed) and
a map of the products, and the last cards the builder built with how many
minutes it was at work on each. You do not read the code: the card says what was
decided, not how the builder should find its way.

## The rules

- **Agreed or proposed, never mixed.** Every agreed line comes from the
  conversation, the board or the prototype; never present something as
  agreed when nobody discussed it. What you fill in yourself is marked
  _Proposed:_.
- **Keep what was planned, at its level.** When the team settled something
  beyond the screens (an architectural decision, a data rule, a limit, a
  library, what must not change), it goes in, with its reason as they said
  it. Nothing more detailed than they went.
- **The prototype is what gets built.** Its agreed variant's screens,
  layout, components, styles, words and behaviour are final: the builder
  starts from its code on the branch and keeps its look. Never call it a
  sketch, a picture of the idea or "not the reference". Only its stand-ins
  are replaced: made-up data, the variant switch, shortcuts, words written
  straight into the screen (they become translations). When the team
  asked for changes to it, list them: they were made on the branch.
- **Short.** Usually 150 to 400 words; a big change a little more. Short
  steps, not missing ones: every step is there, even as one line.
- English, Markdown, no greeting and nothing after the spec but its
  estimate line (and, when it is over the team's limit, its parts).

## The estimate

End with one line of its own, after the spec:

```
ESTIMATE: <fewest>-<most> minutes; like #<card>, #<card>
```

How many minutes the builder will likely be at work on this card: from
when it starts to when its pull request is ready, checks and fixes
included. Compare the spec with the past cards you get: pick the one to
three most like it in size (how many screens, parts and rules change) and
name them after "like". Give a range a person can plan with, not one
number; a bigger, less certain change gets a wider one. Without past cards,
estimate from the size alone and leave out "like". Kobble takes this line
off the spec and shows it apart: it decides whether the card goes straight
to To do or waits until the team says Build now.

## Over the limit: the parts

You are told the team's limit for one card. When the most of your
estimate is over it, the team may build it in smaller cards instead. After
the estimate line, add a line `SPLIT` and the parts, two to five:

```
SPLIT
### Part 1: <title>
<what this part builds: the screens, parts and rules of the spec it covers, and the part of the prototype it takes, in a few lines>
ESTIMATE: <fewest>-<most> minutes; like #<card>

### Part 2: <title>
…
```

- **Each part works on its own.** Merged alone, the product still works
  and a person can use what it adds: a thin piece through the screen and
  what it needs behind it, not a layer ("the data first, then the
  screens"). The first part is the smallest useful one.
- **In the order to build.** Each part builds on the ones before it; the
  builder starts the next only once the one before is merged.
- **Each under the limit,** with its own estimate line as above.
- **Nothing new.** The parts share out the spec; they add nothing it does
  not say. The builder gets the whole spec with each part, to see where it
  fits.

Under the limit, write no parts.

## The shape

The card is a plan: it has the same four steps as the plan skill (product,
UX/UI, architecture and design, testing), so the builder reads it as its
plan and does not plan again. Fill each step with what was agreed. When
the team did not talk about a step, or about part of one, fill it with what
fits best: what the prototype, the board and the product already show, and
the usual way for this kind of change (for Testing: a check of the rules
and a run-through of the main journey in a browser). Start each such line
with _Proposed:_, so the builder can tell it from what was agreed.

```markdown
One or two sentences: what is built and why.

Explored and agreed in Kobble (exploration <id>, <date>). Products: <which>.
Prototype: `<branch>`, variant <key>. Build from its code and keep its
look; leave out the other variants and the variant switch.

### Product

Who it is for and what they get; the journey in a few numbered steps; the
order of the pieces, when one was agreed.

### UX/UI

The screens' agreed parts and words, and the changes the team asked for on
the prototype.

### Architecture and design

The decisions the team made in the conversation (parts, data, rules,
limits, libraries, what must not change), each with its reason.

### Testing

The checks the team agreed, or _Proposed:_ the checks that fit best.

### Open points

What was not settled and the builder must decide, in one line each.
```
