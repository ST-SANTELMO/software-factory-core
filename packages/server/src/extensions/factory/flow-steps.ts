// Factory's build line: what the builder does to a card from To do to
// Review, step by step (core flow-step.ts). The runner takes the card and
// syncs it with main; the agent implements it and refactors it; the runner
// runs the checks; the agent demos it and records what it learned; the
// runner opens the pull request. A conflict and red checks each have a
// fixer beside the line. Other extensions add their steps around these
// (Testing's persona test takes the place of the demo).

import type { FlowStepFile } from "@software-factory/core";

export const FACTORY_FLOW: FlowStepFile[] = [
  {
    id: "take",
    name: "Take the card",
    about:
      "Takes a card from To do when the builder has a free place: moves it to In progress, says it started, and prepares the card's own copy and branch. A card someone works on by hand is left to them.",
    phase: "prepare",
    who: "runner",
    icon: "inbox",
    does: [
      "Leaves a card whose branch is checked out somewhere else",
      "Moves the card to In progress and says it started",
      "Prepares the card's copy on branch factory/issue-N",
    ],
  },
  {
    id: "sync",
    name: "Sync with main",
    about:
      "Merges the newest main into the card's branch before any work, so the agent builds on the latest version.",
    phase: "prepare",
    who: "runner",
    icon: "merge",
    does: ["git fetch, git merge origin/main"],
  },
  {
    id: "resolve-conflicts",
    name: "Resolve conflicts",
    about:
      "Only when main conflicts with the card's branch: resolves the conflicting files keeping what both sides meant, and runs the tests.",
    phase: "prepare",
    who: "agent",
    icon: "conflict",
    skill: "resolve-conflicts",
    limit: "1 session",
    fixes: { step: "sync", when: "conflict" },
    fail: { when: "can't resolve", ask: true },
  },
  {
    id: "implement",
    name: "Implement",
    about:
      "Builds the card test-first from its plan and run file, starting from the agreed prototype's code when the card names one. A long card carries on in the next session.",
    phase: "build",
    who: "agent",
    icon: "code",
    skill: "implement",
    limit: "Up to 3 sessions",
    fail: { when: "blocked", ask: true },
  },
  {
    id: "refactor",
    name: "Refactor",
    about:
      "Reviews what was built against its purpose and callers and makes the small changes that make the next one easier. No new behaviour.",
    phase: "build",
    who: "agent",
    icon: "sparkles",
    skill: "refactor",
    limit: "1 session",
  },
  {
    id: "checks",
    name: "Run the checks",
    about:
      "Merges main again if it moved, runs each product's verify and the reports, and pushes through the git hooks. A refused push counts as red.",
    phase: "verify",
    who: "runner",
    icon: "checks",
    does: [
      "git merge origin/main, if main moved",
      "npm run verify, for each product",
      "The reports: library, extensions, knowledge, records",
      "git push, through the hooks",
    ],
  },
  {
    id: "fix-checks",
    name: "Fix the checks",
    about:
      "Only when the checks are red: reads what failed and fixes its cause, then the runner runs the checks again.",
    phase: "verify",
    who: "agent",
    icon: "wrench",
    skill: "fix-checks",
    limit: "1 session a round",
    fixes: { step: "checks", when: "red", rounds: 3 },
    fail: { when: "still red", ask: true },
  },
  {
    id: "demo",
    name: "Demo",
    about:
      "Starts the product, tries what the card asked for, and leaves screenshots and how to try it for the pull request. What doesn't work goes back to implementing.",
    phase: "test",
    who: "agent",
    icon: "eye",
    skill: "demo",
    limit: "1 session",
    fail: { when: "doesn't work", back: "implement", rounds: 1 },
  },
  {
    id: "record-learnings",
    name: "Record learnings",
    about:
      "Writes down what the run taught (what exists, how to run it, traps) so the next card starts from it.",
    phase: "hand-over",
    who: "agent",
    icon: "book",
    skill: "record-learnings",
    limit: "1 session",
  },
  {
    id: "pull-request",
    name: "Open the pull request",
    about:
      "Opens or updates the pull request with the description and screenshots, says it's ready, and moves the card to Review.",
    phase: "hand-over",
    who: "runner",
    icon: "pull-request",
    does: [
      "Opens or updates the pull request",
      "Says on the card it's ready for review",
      "Moves the card to Review",
    ],
  },
];
