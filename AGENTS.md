# Agent rules for this repository

## Credit every contributor

- Every merged pull request, adopted idea and confirmed bug report gets a line in `ACKNOWLEDGEMENTS.md` under Code, Ideas or Bug reports, naming the GitHub handle, what they gave and the PR or issue number
- A feature rebuilt from someone's pull request or suggestion still credits them under Ideas, even when none of their code shipped
- Release notes credit the same people: each line that comes from a contributor ends with `(@handle, #n)`
- Add the attribution in the same change that lands the work; a release is not cut while `ACKNOWLEDGEMENTS.md` is missing someone in it
- The `credits` workflow fails a pull request whose author, commit authors or closed-issue reporters (other than the owner and bots) have no line there

## Colors

- Every color the plugin picks itself (a hex value: shimmer tones, treemap fills and labels) passes `bun scripts/contrast.ts`, and the `contrast` workflow runs it on any change under `hooks/`; fix the color, never lower the gate
- One owner-approved exception: the Desktop mustard for modified files (`DESK_GIT_TEXT` M and T) is checked on every background except the selected row, where no single mustard reaches 3:1 in both light and dark mode
- Accent, git and line-count colors are terminal palette indices and muted text is the engine's `dimColor`, so the user's terminal and Claude themes own them; the script asserts they stay that way and reports their contrast in the known themes without gating on it
- Plain text in the terminal is never left uncolored: Claude Code paints the pane in its own theme, and uncolored text draws in the terminal's foreground, which is unreadable when one is dark and the other light. Use `theme.fg` or `plainText` from `hooks/look.tsx`: the Claude theme key `text`, or a gated grey on a background filetree paints itself. `Markdown` takes no color, so it draws with `dimColor`. Only with Transparent on does plain text stay uncolored, because the terminal paints the background there

## Types and lint

- `tsconfig.json` checks `hooks`, `tests` and `types` against the engine types vendored in `types/engine/`; the `lint` workflow runs `tsc` and oxlint on every change
- When Claude Code updates, hot-reload the mod so the engine rewrites `.claude-plugin/types/`, run `bun scripts/engine.ts` to copy the engine and built-in tool declarations under `types/engine/` in files the plugin validator can read, and fix what `tsc -p tsconfig.json` reports. Never vendor `claude-code-mcp`: it lists the local session's MCP tools

## Merging

- Wait for the Codex review on a pull request to finish (its summary comment says completed for the head commit) and fix or answer every finding before merging; CI passing is not enough
- This holds for pull requests into any branch, not only main: findings left open on a side branch come back when it lands
- A Codex finding that names a class of bug (Windows paths, missing credit, untested logic) gets a CI check or a regression test in the fix, not only the one-line fix

## Review guidelines

- For code review, apply the checks and severities in [REVIEW.md](REVIEW.md)
- `README.md` is a short human description of the scope, the vision and the features. Bug fixes, edge cases and internal details never go in it; they belong in `docs/` and the release notes. Never ask for a README change for a fix
- Flag `README.md` only when a feature, key, setting or its default, the version badge or the install steps are out of date, or a screenshot or GIF shows old behaviour (name the file)

## Tests

- Run tests with `claude plugin test .`, never `bun test`: `claude-code/testing` only exists inside that harness, so bun fails to resolve it
- CI runs the full suite on Linux. macOS and Windows skip only `tests/surfaces.test.tsx`. Put host-sensitive tests in `tests/paths.test.ts` or another test file so all three runners exercise them (#44, #121)
- A PR keeps the version of the release branch it targets, set when that branch was cut, so one release never carries two bumps; `.githooks/pre-push` and the version-bump workflow refuse a branch that does not

## Branches

- Two release branches exist at all times, both cut from `main` after each release:
  - `release/<next patch>`, now `release/0.15.2`: fixes and small changes
  - `release/<next minor>.0`, now `release/0.16.0`: new features, new settings and behaviour changes
- A release branch is named after the version it carries; the version check refuses a `release/*` branch whose `.claude-plugin/plugin.json` says otherwise
- Target every PR at one of them, never at `main`: a fix or small change goes to the patch branch, anything else to the feature branch; when unsure, the feature branch
- Pick the target from what the PR changes for the user:
  - Patch branch: a bug fix, a crash, a wrong or unreadable color, a typo, a docs correction, a test, or a default that is broken for some users (for example an accent that cannot be read on a common terminal scheme)
  - Feature branch: a new setting, key, command, pane or surface, a change to how an existing feature behaves when it works as designed, a refactor or file split, or a new dependency
  - A fix that builds on code that only exists on the feature branch goes to the feature branch
- When a PR targets the wrong branch, the keeper says so on the PR; a maintainer rebases it onto the right branch and retargets it, keeping the author's commits and credit
- Update the branch names in the list above whenever a release cuts new branches, so contributors see where to send a PR
- The commit that cuts a release branch sets its version in `.claude-plugin/plugin.json` and the README badge (`Clean(release): open 0.7.1`); PRs keep the version of the branch they target, and the version-bump workflow and `.githooks/pre-push` refuse anything else
- After every merge into the patch branch, merge the patch branch into the feature branch with a merge commit, so fixes reach the next minor
- `main` only takes release merges and an emergency hotfix; a hotfix is merged into both release branches right after

## Releases

- Release at most once a day, right after the filetree repo keeper's morning run (06:33 Europe/Brussels); never release right after a merge
- Everything merged since the last release ships in the next morning release; once today's release is out, new merges wait for tomorrow's
- Only an emergency hotfix ships the same day: a security issue, a bug that breaks things badly, or a UI that is badly broken
- A release is a PR from a release branch into `main`, merged with a merge commit; sign a `v<version>` tag on that merge and publish the GitHub release from it. The keeper has no signing key, so it hands the release to an agent on a machine that has one
- After a patch release (v0.7.1): delete `release/0.7.1`, cut `release/0.7.2` from `main`, and merge `main` into `release/0.8.0`
- After a feature release (v0.8.0): delete both release branches, then cut `release/0.8.1` and `release/0.9.0` from `main`
- The release notes cover every PR merged since the last release, including versions that never got their own release
