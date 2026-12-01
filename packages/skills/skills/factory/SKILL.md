---
name: factory
description: Set the scene and route software requests through planning, building, reviewing, showing and remembering. Use when the person invokes $factory or asks to build or change something here.
---

Factory sets the scene and routes the next move through the skills. It is the entry point for a request, and it coordinates the work of the other skills. It reads the request, the relevant context and the state of the products, and opens a conversation with the person to clarify the goal, scope and next move.

## Approach

Read the company's instructions (`AGENTS.md`), the relevant knowledge (start at `docs/index.md`) and the current state of the products involved. Each product describes itself in its own folder (`factory/factory.json` lists them): its `product.json` (name, kind, who uses it, its commands) and its `BLUEPRINT.md` (kind, structure, promises, checks). If the request could change more than one product, ask which one before planning.

Every run belongs to a card, and only the factory writes runs. Open the run as `runs/issue-<card number>-short-name.md`, named after its card (card 12: `issue-12-list`), so two cards built at the same time never share a name. When the card already has a run, continue in it instead of opening a new one. Older runs numbered `001-…` stay as they are. No card, no run: a request without a card becomes a card first (`npx software-factory card new …`, see "Work from the board"), or it is not done in the factory. Without a board, ask for one to be connected before opening a run. The run has the following sections:

- **Request**: the request and any relevant context, including the current state of the products.
- **Plan and checks**: the agreed scope, the plan to implement it, and the checks to verify it, as they stand now: short enough to read in one go. Include the relevant trade-offs and decisions. What was tried and dropped on the way goes under a heading **Tried** at the end of this section, each with why, so the agreed plan stays readable.
- **Status**: the current status of the run, including what has been done, what is in progress, and what remains to be done. Update this section as the run progresses. Use the following status values: `not started`, `in progress`, `done`, `blocked`, `stopped`.
- **Result**: the result of the run, including any relevant output, logs, or artifacts. Update this section as the run progresses.
- **Later**: any relevant notes, ideas, or follow-up work that may be useful in the future. Update this section as the run progresses.

Use the following skills to create the run and manage its progress:

- **Plan the run → [`plan`](../plan/SKILL.md).** It clarifies the request, scope, plan and checks with the person. It may return to the person for decisions or to clarify the request.
- **Implement → [`implement`](../implement/SKILL.md).** It implements the agreed scope test-first, checks correctness, and keeps the feature pages and the blueprint true to what it built.
- **Review completed code → [`refactor`](../refactor/SKILL.md).** After substantive implementation and its checks, reconsider the affected structure and useful official ecosystem skills. Skip documentation-only changes; optional recommendations do not hold up working scope.
- **Once it is ready → [`demo`](../demo/SKILL.md).** It runs the result, provides a useful way to try it and reports the limits of verification.
- **Keep what was learnt → [`record-learnings`](../record-learnings/SKILL.md).** It writes the run's learnings into the knowledge base: conventions, lessons, decisions and the design guide.
- **When main clashes → [`resolve-conflicts`](../resolve-conflicts/SKILL.md).** It settles a merge of main into the branch, keeping both sides.
- **When the checks are red → [`fix-checks`](../fix-checks/SKILL.md).** It fixes what the factory's checks or the git hooks refused, at its cause.

Read each skill when you need to use it. Each skill has its own instructions and approach.

**Ending a run.** When the agreed work is complete, set the run's status to `done`, only when its checks passed or the unverified ones and their reasons are written down; when it ends unfinished, `stopped` with the reason. Mid-run updates leave the status alone.

**Committing a run.** Commit the run file when its plan is agreed (with the card's agreement, when it has one) and again when the run ends (`done` or `stopped`), with only the run's own files. A run left uncommitted is history nobody else can read.

## What you notice along the way

When you notice something outside the current work (a bug, a missing check, a rough edge, an idea), don't fix it silently and don't let it go. Say it to the person in a line and propose a card. With their yes, look on the board for a card that already covers it (`npx software-factory card list`), then make one: `npx software-factory card new "<title>" --body-file <file> --found-while <number>` (the card you are working on, when there is one; it links both ways). Without a board, there is no run to put it in: tell the person and leave it there.

When the person asks to update the factory itself to a newer core, use [`upgrade-factory`](../upgrade-factory/SKILL.md) instead of a run.

## Work from the board

When the factory is connected to a board, work lives there: anyone adds cards to its backlog, and the factory's builder builds the cards that are ready, on the computer where the factory is open with its builder switched on (the Board tab). The coach can plan cards in their comments there too; how both work through the board is in [board.md](board.md). In the project, the `npx software-factory card` command reads and moves them (`npx software-factory card help` lists what it does).

- **Pick the work:** `npx software-factory card list` (or `list backlog`) shows the cards; `card show <number>` one card, with its comments. When the person brings a new request that belongs on the board, make it a card first: `card new "<title>" --body-file <file>`.
- **Plan it here:** move the card to planning (`card move <number> planning`), open the run for it (its Request links the card), and plan it with the person with [`plan`](../plan/SKILL.md), prototypes included ([`prototype`](../prototype/SKILL.md) says how to make and run one).
- **Relations between cards:** `card depends <number> --on <number>` when a card can only be built after another; `card replace <number> --by <number>` when another card does it now (it is closed with a note on both, so it stays findable; delete a card only when the person asks). `card show` lists a card's relations, `card list` marks the cards that wait, and the builder doesn't start a card before the cards it depends on are done.
- **Hand it on:** once the person agrees to the plan, `plan` writes it into the card and moves the card to ready. Then stop: the builder builds it, on the computer where the factory runs with its builder on. If the person wants it built here instead, say so, move the card to in progress and carry on with `implement`.

When an extension of the factory started you (its prompt says so), also follow the guide that extension names: it says how to answer there and what that setting changes. A card for an extension of the team's own is written as [extensions.md](extensions.md) says.

Changes to the factory itself in this company (its `AGENTS.md`, its skills or its folder structure) get a row in the company's CHANGES.md, with the reason, before you make them. The core's own files are not changed here: a change the core needs is suggested to its maintainer, written without company details.
