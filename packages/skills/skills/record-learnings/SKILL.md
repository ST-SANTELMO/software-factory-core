---
name: record-learnings
description: Write what a run taught into the knowledge base, so the next card starts from it. Use whenever you learn something worth keeping (a trap, a convention, a decision, how something is run, a rule for how the product looks), when the person says to remember something, and at the end of a factory run. It never opens a run, and only adds to the run of the card being worked on.
---

This skill guides the agent's record keeping. Keep durable facts and decisions accurate without making the person manage the files. Report meaningful updates briefly as part of the result; routine maintenance does not need another conversation or approval step.

Follow the knowledge base's page on maintaining it (docs/how-to/maintain-the-knowledge-base.md): it says where each fact goes and how a page is written. In short:

1. **Design guide (how the product looks and talks):** when the run added or changed something people see that others will repeat (a kind of button, a colour for a state, how a piece looks when it fails, how a message is worded), write the rule in the product's design guide (the knowledge base's design page; in the core, docs/reference/design-system.md).
2. **Conventions and lessons (docs/reference/conventions/, docs/reference/lessons/):** when the run set a better pattern for a kind of product, update its conventions page and its "example to copy"; add a trap you hit to the lessons for that kind, linking its run (`runs/issue-<card number>-…`).
3. **Decisions, how-to, intent:** a newly accepted choice gets a numbered MADR record in docs/decisions/, as the page on recording a decision says; changes to the products or the factory go to docs/reference/, how to run them to the how-to pages; approved product intent to docs/explanation/. Never edit docs/sources/: add a newly dated source instead.
4. **One fact, one place, present tense.** Replace older text instead of adding to it; link the run instead of telling its story. Add a new page to its section's `index.md`.
5. Run the knowledge base's checks (`npx software-factory check-docs`), then tell the person what changed in the knowledge base in one or two lines. Besides links and page rules it checks that every file or folder path written in backticks still exists: when the build moved or deleted a file, fix the pages that name it.

**The factory checks it.** Before a card's pull request, a branch that changes code but none of the knowledge files (docs/, a context/ folder, a BLUEPRINT.md, AGENTS.md) gets one more round of this skill. When truly nothing needs to change, write one line in the run file instead: `Knowledge base: nothing to change, because …` with the reason.

**A lesson for every company.** When something you learnt would hold for any company using the same kind of product or the same tool (not only this company's products), write it in this company's lessons as usual, and also mark it in the run's Later section as a suggestion for the factory core, written without this company's names, data or wording. The core's maintainer decides whether it becomes a kit or core rule.

Write only what you saw in this run. Mark anything uncertain as uncertain.
