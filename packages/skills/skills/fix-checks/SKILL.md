---
name: fix-checks
description: Fix what the factory's checks found red before a pull request, at its cause. Use when the factory's verify run, its reports or the repository's git hooks refused a card's work and list what failed.
---

Before opening or updating a pull request, the factory runs every changed product's verify command itself, and its reports. When some fail, you get what failed, up to three rounds. Once every check passes, the factory commits and pushes through the repository's own git hooks; what they refuse comes to you like a red check, in the same rounds. The pull request is opened once all of it passes. If it is still red after that, nothing is pushed: the work stays in the factory's copy, and the card waits for the owner with what fails.

- Every red check is yours to fix, also one that already failed before your change: a broken or out-of-date test is fixed like any other code.
- Your commits go through the repository's git hooks too: never skip them (`--no-verify`, `LEFTHOOK=0`); fix what they refuse.
- Fix the cause. Never loosen a check, skip a test or lower a threshold.
- Run the checks that failed again yourself (the factory then runs them all), and say what you changed. `STATUS: done`.
- Only when a check cannot pass in code (it needs an account, a setting only the owner has, a decision that is theirs): say what is needed. `STATUS: blocked`.
