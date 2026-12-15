# Reviewing filetree changes

## Every review

Follow one changed action from its trigger to the visible result and any effect outside the pane. Repeat it with the relevant feature disabled or the operation refused. A resolved command may have failed, and a refused configuration write must leave the previous choice intact (#16, #68).

Run `claude plugin test .` and check that a regression test reaches the changed branch through the surface users exercise. For a fix, run the same case on the base. Say which checks you could not run. A test that checks only that a command did not run can pass when the action does nothing (#16, #32, #74).

## Follow the changed path

- **Rendering and input** — Count work across the whole page on mount and while holding a key with four active rows. Include actual icon payloads and the longest preview. Check that one key reaches one owner after filtering to zero rows, replacing the list or hovering during a click (#15, #47, #63, #66, #94, #103).
- **Visual continuity** — Watch the transition as well as the final frame. Move the selection while a search or refresh finishes, then blur and refocus during a shimmer. Look for a flash of the wrong background, lost focus, text that briefly vanishes or rows jumping under the pointer. Describe the sequence and what became hard to read or use (#53, #63, #67, #94, #109, #110).
- **Lifecycle** — Replay the events the host actually sends. Try clear without another start, a live option change, then blur, refocus and blur again. Advance past the first deadline and check that only the current field or session can act (#73, #84, #95, #109).
- **Paths and work** — Check the target of the action as well as the label. Compare a drive root, an alias, a linked worktree and a different repository. Reads alone must leave the session in place. Check pinned and manual roots separately (#44, #86, #95, #96, #98).
- **Scans and search** — Start a scan, change a deep file, then finish the old scan last. Check that the affected folder retries, untouched folders stay cached and ignored hits do not consume the limit. Include matching and highlighting in the work budget (#31, #42, #49, #91, #92, #93).
- **Appearance and compatibility** — Trace the host value through to the rendered row. Compare both surfaces with a light and dark base, selection and hover. Include a custom theme and a missing glyph. Exercise unavailable capabilities at the minimum supported version and on a restricted account when relevant (#19, #27, #41, #53, #67, #80, #110).

## Reporting

- **P1** — A supported workflow becomes unusable, or the change can move work or apply an action to the wrong target. Give the shortest reproduction and the affected surface (#15, #86, #94).
- **P2** — A reachable regression has a narrower impact, such as a stale count, unreadable highlight or premature dismissal. Name the trigger, observed result and expected result (#91, #109, #110).

Point to the changed line responsible. Group repeated symptoms under one cause. Leave out unrelated defects, preferences, unsupported versions and requests to document internal fixes in the README. Report a stale screenshot only when you can name the file and visible discrepancy (#41, #68, #78, #98).
