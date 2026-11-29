# Quieter factory messages (card #78)

## Request

[Card #78](https://github.com/danielplan/software-factory-core/issues/78),
agreed in exploration X-23 (prototype `proto/X-23-a`, variant B). Product:
Kobble's page. The Factory page talks less about the kobold at work: a card's
side panel in a few clear parts with one status line and a short timeline;
no live "what it does now" lines on the board or its header; the left menu's
kobolds as one calm row of faces.

## Plan and what was built

Built from the prototype's variant B code, with its look, leaving out
variants A and C, the variant switch, the made-up board, the demo work every
15 seconds, the panel opening by itself and the prototype's start-script fix.

- **Card's panel** (`extensions/factory/card-panel.tsx`, `card-history.tsx`,
  `card-view.ts`): head (number, type chip with its menu, title, one status
  line with an icon), **Needs you** (bell; only an open question), pull
  request, **What it asks for**, **History** (timeline by day, one line per
  builder note, a person's words as a bubble with only their name, "See what
  it's doing" opens the steps inside the panel). The Card / Steps tabs are gone.
- **One way to answer** (`waiting-card.tsx`): `AskForm` is the question, the
  answers (each with what it means, the suggested one with a quiet "Suggested"
  tag), the own answer, Send and Talk it through, used by the box above the
  columns and by the panel. Both post `/api/work/answer`; the panel then reads
  the card again.
- **Box above the columns**: head in one line (number, title, "Open card",
  which opens the panel), then "?" and the question.
- **Board**: a card at work shows only its Building mark and light
  (`board-card.tsx`); the header says "Building 1 card" / "Building n cards".
- **Left menu** (`meet/kobold-group.tsx`, `layout/factory-nav.tsx`): one row of
  faces pinned above "Open on your iPad", Tinker always there and smaller;
  tooltip and screen-reader label "Bolt · Building #9001"; "2 at work" /
  "All resting". The words come from `calmJobs` (`lib/meet-view.ts`): they name
  the job and only change when a job starts or stops. Breathing and fades use
  `motion-safe:`.
- Every new word is in English, Italian and German (`factory.json`,
  `meet.json`), tooltips and screen-reader labels too.

## Decisions the plan did not settle

- **One small server addition.** The plan says to leave the server unchanged.
  The status line and the one-line notes need to know what kind of note the
  factory wrote, and the card's read had only the note's text (its marker is
  stripped). Reading the kind from the English text would break in other
  languages and wording, so `GET /api/kobble/factory/card` now carries `note`
  on each message (`factory-card.ts`, the same as the prototype did). It is an
  addition; nothing a company has changes.
- **The card's place** comes from the board the page already reads (the column
  the card is in), and the **kobolds' jobs** from what the page already gets
  (`state.work.builder.working`); no other server change.
- **Hand icons:** the status line uses a hand for "waiting for you", the
  Needs you heading a bell (the card's open point).
- **Order of the status line:** Done first, then an unanswered question (even
  in a column that says Building), then Building, then the factory's last
  note, then the column.
- **"Checks passed"** is the line for the builder's "review-ready" note (its
  text says every check passes); the status line says "Ready for your review",
  so the two never repeat each other.
- **The agreed plan** (the prototype dropped it): kept, folded under "What it
  asks for", so nothing the panel showed before is lost.
- **Removed as unused:** Bolt's name tag on board cards (`builderTag`, its
  words and test), the "Card / Trace" tab words, `TypePicker` (the chip's menu
  replaces it), `shownInGroup` (Tinker is always shown).
- No migration and no extension point changes: a company has nothing to do.

## Checks

- Unit: `dashboard/test/card-view.test.ts` (status line for each place a
  card can be, note lines, the open question, all three languages) and
  `dashboard/test/meet-view.test.ts` (calm words, they change only on job
  start and stop, the face's words, "n at work" / "All resting", Tinker in
  the row).
- Browser (this copy's server and page; the board and the card's reads
  answered by made-up data in the browser, since there is no GitHub board
  here): the board in Italian and German; a card with an open question,
  answered from the panel (the answer shows as the person's bubble, the status
  becomes "Back in To do: the builder picks it up", the question is gone);
  the same answer from the box above the columns (same request); "Open card"
  from the box; the type menu; the face tooltip; the phone's side menu.

![The panel with a question](issue-78-quieter-factory-messages/panel-question-en.png)
![After answering](issue-78-quieter-factory-messages/panel-back-in-todo-en.png)
![Faces, pointing at Bolt](issue-78-quieter-factory-messages/faces-tooltip-en.png)
![Type menu](issue-78-quieter-factory-messages/panel-type-menu-en.png)
![Italian](issue-78-quieter-factory-messages/panel-it.png)
![German](issue-78-quieter-factory-messages/panel-de.png)
![The box, sent, in German](issue-78-quieter-factory-messages/box-sent-de.png)
![The phone's menu](issue-78-quieter-factory-messages/phone-menu-de.png)

## Not checked

- Side by side with the running prototype (`?variant=B`): its start script
  needs the prototype's own copy, which I did not start; I compared with its
  code and the card's description instead.
- Reduced motion was not tried in a browser (the breathing and fades are
  `motion-safe:` classes).
- A real GitHub board (cards moving between columns after an answer).
