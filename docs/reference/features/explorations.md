# Explorations

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does the team think an idea through with Doodle on a whiteboard, and how is the agreed version handed off as a card?

## What it does

Explorations (`#explore`) are where the team works out what to build for a
problem, with **Doodle**, the explorer. An exploration starts from a signal
(Explore), from a sentence, from Sprocket, from the starting points setup
found, or from an open card in the board's Backlog, which waits in
Explorations until someone explores it.

## The whiteboard

Each exploration has one board, a **whiteboard** to think on (React Flow, pan
and zoom). On it: the problem, what was heard, choices with options A, B,
C and Doodle's recommendation (with their trade-offs, the options side by
side in a table: a row per point, such as cost or work, a cell per option), one living diagram (Mermaid), small
**sticky notes** (Doodle's yellow, a few words each), the prototype, and
what the team adds themselves (pictures, files, links, notes, sketch cards
and pen marks, below). Doodle sorts the board into **groups** by topic, a
few words it chooses ("Sending the reminder"): each group is a named,
lightly tinted frame with its things packed together (ELK rectangle
packing). The groups and the loose things are laid out left to right along
their arrows (ELK, layered), which are rare, carry short labels and meet
each thing on the side facing the other (`floating-edge.ts`)
(`packages/dashboard/src/lib/group-layout.ts`,
[decision 0018](../../decisions/0018-board-by-topic-only-the-prototype-agreed.md)).
A thing a person moved stays where they put it, outside its group's frame;
the others move down where a moved thing is, so none ends up under it
(`packages/dashboard/src/lib/around-placed.ts`). The
Explorations overview shows each board in small, laid out the same way.

Doodle thinks before it answers, then keeps **one living picture** changed in
place, with decisions folded into it, open points marked "?", and few notes
([decision 0005](../../decisions/0005-whiteboard-not-pipeline.md)). It uses
the board's tools: look at the board, add notes, diagrams and choices,
change and remove things, link them, group them under a topic, point at
one, mark the prototype to build (with the variant it names, or else the
one shown), choose an option, and park another idea as an exploration of
its own.

People move things, press **Build this** on a prototype, choose an option, add pictures
and click things to attach them to what they type next; Doodle hears what
they did with their next words. Words sent while it answers join that
answer, and **Stop** ends it.

### The team's own things

A toolbar floats at the foot of the board: **pen · note · file · link**.
What the team adds is blue and carries a "Yours" tag, so it reads apart from
Doodle's things. It is kept with the board (`board.json`, written by the
person, `by: "person"`), so it survives a reload and Doodle reads it:

- **Pen.** A stroke on empty space opens a **sketch card** around it (plain
  white, it grows with its strokes); a stroke that starts inside it joins it,
  one that starts outside opens another. A stroke on any other card stays
  inside that card and moves with it. The pen draws only inside one card:
  Doodle is given a picture of the card with the strokes on it (a stroke on
  its own is only a trail of dots). A mark on another card is told as its
  strokes alone, at the card's size and place. Esc leaves the pen; the X or
  Delete takes a card or a mark off.
- **Note.** A double-click on empty space (or the note tool) opens a one-line
  box; the note is a blue sticky note. Doodle hears a note at once, as the person's own words.
- **Picture, file and link.** The file tool opens a picker (any file,
  several at once). Ctrl/Cmd+V anywhere on the board (not while typing in the
  chat or a note), or dropping files or a link dragged from a browser, places
  a card at the pointer, or in the middle of the view when the pointer is off
  the board; several files land side by side. A png, jpg, gif or webp up to
  3.7 MB (what Doodle can look at) becomes a **picture card**; any other file
  (a PDF, a text, a spreadsheet, a slide deck, a recording, up to 25 MB)
  becomes a **file card**: its kind's icon, its name, kind and size, Open,
  and a player for sound and film. It is kept in the exploration's `files/`
  folder; the browser shows it only when that is safe (PDF, plain text,
  sound, film), anything else is downloaded under its own name. Doodle is
  told the file's type, size and path, and reads it (a PDF or a text
  directly, other kinds with a tool). A link card shows the page's preview picture, its title in
  bold and the site's icon and name; a click opens it in a new tab. Kobble's
  own server reads the page (title, site, preview picture, icon; no key, and
  only pages on the open web, never an address on the computer or its local
  network). The simple card (the site's icon, the address and the title) is
  shown at once and when a page shares no preview, is slow or fails.
- **Taken in.** A thing fades to "Taken in" only once Doodle has answered
  with it in front of it, never by itself. Marks, pictures, files and links come with
  the person's next message; only the person removes a thing. Doodle may move
  and regroup what the team added, never change or remove it.
- **The view stays still.** Adding something does not re-fit or move the
  view; it still re-fits for what Doodle adds.

Not possible yet: arrows drawn between two cards, and words inside a sketch.

## The plan card

A small **Plan** button in the top bar (a dot per part for how far it is)
opens the plan card as a **spec** over the whole page: what the builder
will get at hand-off as its issue, written by Doodle while the team talks ([decision 0017](../../decisions/0017-plan-card-written-while-talking.md)).
It has four parts: **Product** (what it is for, for whom, what changes),
**UI/UX** (screens, flow, words, states), **Tech** (data, services, where
keys live, cost, limits) and **Testing** (how the builder checks it;
Doodle writes it alone and never asks). Each line is **agreed** (the team
decided it) or **proposed** by Doodle, with why. Each part shows how far it is: agreed, proposed so
far, or not talked about yet; the Explorations list shows the same three
marks on each exploration.

- Doodle writes it with `write_card` (a part at a time: lines added,
  changed by id, removed), reads `past_builds` and gives `estimate_card`
  (and, over the team's limit, two to five parts). Its instructions show
  the card every turn with what is still open: its one question goes to
  the biggest gap once the topic at hand is settled.
- Each part explains itself with up to three **pictures**, Mermaid
  diagrams Doodle draws with `picture_card`: the customer's journey
  (Product), how the screens connect (UI/UX), which parts talk to which,
  what happens in order and the data kept (Tech). Its instructions say
  which parts have a few lines and no picture yet.
- The spec view (`spec-view.tsx`) has the parts on the left to jump to,
  and the problem, the four parts with their lines and pictures, and the
  **decisions**: each choice the team answered, with the answer, its
  trade-offs (the chosen option tinted) and its sources. Its bar goes back
  to the board, shows the estimate, and has **Copy for GitHub** (the spec
  as Markdown) and **Looks right**. The issue the builder gets is the same
  text (`cardSpec`, `card-pictures.ts`): the pictures as Mermaid blocks,
  which GitHub draws, and the decisions as tables.
- In the spec a click on a line opens what can be done with it: **Fine**
  (a line Doodle proposed), **Change** (a few words, said to Doodle at
  once) and **Ask Doodle** (Doodle takes it up with the next words);
  **Looks right** accepts all of Doodle's ideas
  (`POST /api/kobble/explorations/card`). No checkboxes.

It is kept beside the board as `card.json` (`planCardSchema`, core
`kobble/plan.ts`), and shared through git like the board.

## Looking things up

Doodle reads the product, and also the web (`WebSearch`, `WebFetch`) when a
decision depends on facts the product cannot tell it: a service and its
price, a library, a rule, how known apps solve the same thing. It
searches with general words, never the product's name, a customer or the
product's data. Its steps show as "Searching online". What it found goes
on the choice as its **sources**, each with the day it was read.

## Ways to answer a choice

A choice keeps the part of the plan it decides (`area`, for Doodle; not
shown on the card) and how it is answered (`mode`): one option (as before), **several** (checkboxes),
**scope** (each option now, later or not), **order** (up and down) or
**amount** (a slider with its unit and what a few values mean). Each
answer is kept on the board as it is given (an `answer` act); **Tell
Doodle** says it in the conversation. Doodle records an answer given in
words with `answer_choice`. Changing how a choice is answered clears its
answers.

## What Doodle did, in the chat

Doodle's words keep the steps it took between them, where they happened:
each a small grey line in the language shown ("Asked Tinker to change the
prototype", "Looked at the board"), three or more in a row folded into one
line ("4 steps") that opens. They show while Doodle works and stay
afterwards. The server keeps them in its words as `<!-- step: name -->`
(`coach/kept-steps.ts`; Markdown shows nothing of them elsewhere, the voice
leaves them out); the page words each step by its name (`explore.steps`). A
turn Kobble starts itself opens with what started it, as its first step
("Tinker finished the prototype").

## While Doodle reads

On an empty board, while Doodle answers, the board shows a **reading card**
in the middle: three stages (reading your idea, learning how the product
works, drawing on the board), each ticked off when Doodle actually reports
it, and under the current stage the plain step it is on ("Getting to know the
product", "Looking at how the product looks", "Looking for where this
happens", "Drawing a choice"). The chat and the header say the same step in
the same words. Nothing is timed, and the card says nothing about how long it
takes. The card goes when the board has something on it, and shows only on an
empty board.

How the words get there: the **server sorts, the page words**. For each action
Claude Code reports, the server (`doingOf` in the core's `kobble/doing.ts`)
picks a kind from what the action touches (the product's settings, the design
guide, a search, a drawing tool, anything unknown) and sends only that kind
(`talk.doing`), never English. The page looks the kind up in its word list
(`explore.doing` in `i18n/locales/`, English, Italian and German), so a step
reads the same in every place. The stage moves by the kind too (`talk.step`,
from `coach/talk.ts`): the first read or search moves it to learning how the
product works, the first drawing action to drawing. Drawing actions reach the
page like the others, so "Drawing a choice" is a real step. An action that fits
no kind reads "Looking around the product". The words are a fixed list, not
Doodle's own: it costs nothing extra and needs no second model. Each step stays
on show a few seconds (`use-doing.ts`), so a fast run of reads can be followed.
The Factory's step list for developers keeps its full details; only what the
team sees while Doodle works is in everyday words, never "code", "files",
"page" or "description".

Tinker's line while it makes a prototype is sorted the same way: the run keeps
the kind of the maker's last action (`doing`, next to the raw `activity` the
kobold who talks with the team reads), and the board card words it.

When Doodle really stops (Claude Code failed or was cut off), the card puts
a red cross on the step it stopped at and says why in a red line, in plain
words and in the language shown (`stopWords` in `i18n/server-texts.ts`; the
chat says the same), with a small **Try again** link at its end. The link
(`POST /api/kobble/explorations/again`) takes the person's last words back
and says them again, so the steps start over and the chat has them once; with
no words yet it is Doodle's first look again.

## The prototype

When the idea changes a screen, Doodle asks **Tinker**, its helper, for a
prototype in the real app, with variants to switch between: see
[prototypes](prototypes.md).

## The hand-off

**Hand off** (on the team's yes) needs the prototype to build (**Build
this**), with its variant chosen, when there is one; Product, UI/UX and
Tech each with something on the plan card; and no line the team asked
about still waiting on Doodle. An exploration with no plan card at all
(from before) needs an option picked instead. The button stays off until
then, and says why in words beside it (a switched-off button shows no
tooltip): the prototype, its variant, the plan's missing parts or the
question Doodle still owes (`hand-off-needs.ts`, the same rules the server
refuses by). A prototype that was never made (its copy could not be made,
so its branch is nowhere) holds nothing to build from: the hand-off leaves
it out.

1. The plan card is the card: its four parts as Doodle wrote them, its
   proposed lines marked _Proposed_, a part nobody talked about said as
   _Proposed: the builder decides_
   ([decision 0004](../../decisions/0004-hand-off-card-is-the-plan.md),
   `card.ts`, `cardWriter` in `hand-off-now.ts`). An exploration without
   a card (from before) has a spec writer write it from the conversation,
   the board and the agreed prototype, without reading the code.
2. It reads the board again before the card is made, and refuses when the
   agreement changed.
3. **The estimate.** The card's estimate is Doodle's (the spec writer's,
   without a card): how long Bolt will likely be at work
   on the card, as a range ("ESTIMATE: 40-70 minutes; like #63, #66",
   `estimate.ts`). Doodle (or the spec writer) compares the idea with the last 30 cards
   Bolt built, which the Factory offers through its `work` plug
   (`past-builds.ts`): the time from each "started" note to the note that
   ended that stretch, added up until the card was first ready for review,
   without waiting for the owner or for Claude's usage limit. The line is
   taken off the spec and written on the card in words ("**Estimate:**
   about 40–70 minutes of building (like #63)"). When the longest it may
   take is over the team's limit (Settings › AI models, Builder, "Ask before long
   cards", 60 minutes; 0 never asks), no card is made: the exploration is
   **kept for later** (status `later`) with its spec, its estimate and what
   was agreed, and its prototypes stay. It shows under **Later** on the
   Explorations page and on its own page with **Build now** and **Keep
   exploring**. Build now hands it off again: the card is made from the
   kept spec, written again only when the board's agreement changed since.
   Keep exploring opens it again (to make it smaller), and drops the kept
   spec. Over the limit, Doodle (or the spec writer) also splits it into two to five
   **parts** after its estimate (a `SPLIT` line, guide `handoff-spec.md`):
   each a thin piece that works on its own, in the order to build, with its
   own estimate under the limit. Kept with the spec, they add **Split into
   N cards**: each part becomes a card ("<title> · 2: <part>") with the
   whole plan folded in below it, made in the backlog, made to wait for
   the one before (blocked by), then put in To do, so the builder builds
   them one after another, each its own pull request (`split.ts`,
   `parts.ts`). Doodle, handing off on the team's yes, says so and asks
   which (`hand_off` with `split`).
4. The card goes to **To do** on the team's board, through the `tasks` slot:
   the go-ahead to build. It ends with **How to reproduce** for each bug
   from a test the exploration heard (its copy keeps the reproduction:
   [testing](testing.md)). `handoff.md` keeps a copy. The issue is made and
   remembered on the exploration (its `issue`) at once, then added to the
   board. A board that adds new issues by itself answers that the content
   exists: that is accepted, and the card is looked for on the board, every
   2 seconds, for about 30. When it never shows, the hand-off says so and
   gives the issue's number. Handing off again carries on with the remembered
   issue, adding it to the board first if it is missing, so no second issue
   is made. The same step makes every card the factory creates, so all of
   them take in such a board.
5. The exploration keeps the card's number and closes. The prototype's copy
   is removed; its branch stays, and the builder starts from its code and
   look ([decision 0003](../../decisions/0003-build-from-the-agreed-prototype.md)).

The page shows each step of the hand-off while it runs.

## Rules that must hold

- Only Explorations reads and writes the `explorations` records; others use
  its `ideas` plug.
- A prototype nobody agreed on, or an agreed one with variants and none
  chosen, is never handed off. The way out of a prototype nobody wants
  (a broken first version, say) is to take it off the board, which Doodle
  does on the team's word; the refusal says so.

## Where it lives

| Part            | Where                                                                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The extension   | `packages/server/src/extensions/explorations/`: `board-tools.ts`, `talks.ts`, `card.ts`, `card-tools.ts`, `choice-modes.ts`, `spec-writer.ts`, `handing-off.ts`, `ideas.ts` (its plug) |
| The board shape | `packages/core/src/kobble/board-shape.ts`                                                                                                                                              |
| The page        | `packages/dashboard/src/extensions/explorations/` (the board in `board/`)                                                                                                              |
| The guides      | `packages/skills/guides/exploration-coach.md` (Doodle), `packages/skills/guides/handoff-spec.md` (the card)                                                                            |
| The files       | `factory/kobble/explorations/X-<n>/`: `exploration.json`, `board.json`, `card.json`, `conversation.md`, `pictures/`, `handoff.md`                                                      |

The routes are under `/api/kobble/explorations` and
`/api/kobble/exploration?id=…`; each change is told to the page as a
`kobble-changed` event.

## Checked and not checked

Checked by tests: explorations and their versions, the board's acts, the
hand-off and its refusals (`explorations-handoff.test.ts`), the estimate,
the past build times and keeping for later (`hand-off-estimate.test.ts`),
the plan card and the hand-off from it (`plan-card.test.ts`), the ways to
answer a choice (`choice-modes.test.ts`), the card step
against a board that adds issues by itself, late or never, and a hand-off
tried again (`card-create.test.ts`), the spec
writer, the ideas plug. Not checked by a test: what Doodle draws; that is
its guide's job.
