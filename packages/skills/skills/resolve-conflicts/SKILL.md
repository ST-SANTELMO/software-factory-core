---
name: resolve-conflicts
description: Settle a merge of main into a card's branch that clashes, keeping what both sides meant. Use when the factory merges the newest main into a branch and names files that conflict, or when the person asks to settle a merge.
---

The factory merges the newest main into a card's branch before work starts, and again right before the checks, since main moves while a card is built. When that clashes, your prompt names the files: settle them before anything else.

- Keep both sides' intent: main's change and the card's change both stay.
- Numbered things (decisions, migrations) that both sides added keep main's number; the card's side moves to the next free number, and every link to it is updated. Runs are named after their card and are never renumbered.
- Lists both sides added to (a change log, an index) keep every row.
- Run the tests near the files you settled.
- Then `git commit` to finish the merge, and carry on with the task.
- When the two sides cannot both stay, say how they clash and ask. `STATUS: blocked`.
