---
description: Token-efficiency guidelines for Chronicles of Malta development
---

# Token & Context Efficiency Rules

1. **Batch Edits Before Verification:**
   - Complete all related edits across scenes (`BattleScene.ts`, `HudScene.ts`, `ModalOverlay.ts`, etc.) before running `npx tsc --noEmit`.
   - During iteration, run only the relevant Playwright spec (`npx playwright test tests/<spec>.spec.ts --reporter=dot`). Reserve the full `npx playwright test` suite for final milestone verification.
2. **Offload Long Loops to Subagents:**
   - If debugging or feature work requires >3 edit-build-test cycles, or broad exploration across multiple files, delegate to `invoke_subagent` (or `cavecrew-builder` / `cavecrew-investigator`) so intermediate reads and test logs stay out of the main context.
3. **Avoid Redundant `read_file` Calls:**
   - Do not re-read the same file or line range unless it has been edited since your last read. Use `rg -n` for targeted symbol lookups.
4. **Session Hygiene:**
   - Keep sessions scoped to one feature or bug fix. When context approaches ~150k tokens or 150 steps, recommend `/compact` or a fresh session before pausing.
