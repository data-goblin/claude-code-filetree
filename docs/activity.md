# Claude activity

```mermaid
flowchart TB
  A[Claude reads or writes a file] --> S{Activity shimmer on}
  S -->|yes| B[The file shimmers]
  S -->|no| P[The file draws as a plain row]
  B --> C[Collapsed folders open to show it]
  P --> C
  C -->|auto-collapse on| D[Folders close 10 seconds after the last touch]
  C -->|touched only on| T[Every other file stays hidden]
  E[File reference in a reply] --> F[Link that opens the preview]
```

- Claude's reads (purple), writes (orange) and commits (green) shimmer in the tree; collapsed folders open to show the file
- The Activity shimmer setting (`/config`, under filetree) turns the shimmer off. The Clawd button in the Desktop app header flips the same setting: blue while the shimmer is on, grey while it is off. The terminal has no button and follows the setting, so a choice made in the Desktop app holds in the terminal. With the shimmer off, the files Claude touches draw as plain rows, no rows are pinned above the view and treemap boxes keep their color, but folders still open to show them and Follow Claude still scrolls to them
- A file reference with a line in Claude's reply (`path:12`, `path:12-20` or `path#L12-L20`, relative to the cwd or absolute) to a file under the tree root gets a link under the reply; clicking it reveals the file and opens the preview at that line
- Auto-collapse (`a`, the toolbar button or the setting; the button and the key save the setting) closes folders opened for Claude 10 seconds after its last touch; turning it on also closes the ones it opened while off
- Touched only (the funnel button or the setting; the button saves the setting) hides every file Claude has not read, written or committed this session and keeps the folders above the touched ones, so the tree shows just the files in play. Which activity counts follows the Claude activity setting: set to writes, only written and committed files show. The list is kept for the whole session, outlasts the shimmer, survives a change of root and empties on `/clear`; while it is empty the tree says `no files Claude touched yet`. The hidden files setting and a search still filter within it: Enter on a search only lands on a touched file, and a content search only lists hits in touched files. When you turn Touched only on or off with a search open, the tree runs that search again
- A tracked file that Claude deletes through Bash counts as touched, so its deleted row stays visible. Activity that is still running when you `/clear` does not add files to the new session's list

Follow work moves the session to where the work is. When Claude writes in another git repo for a few minutes (two or more writes there by Claude itself, and clearly more than anywhere else; reads alone never move it, and writes by subagents or Workflow agents weigh toward which repo leads but never move it on their own), filetree runs `/cd` to that repo at the end of the turn, or right away while Claude is idle, and the tree follows. It moves at most once every two minutes, stays put while several repos are equally busy, and skips temp folders, `~/.claude`, `~/.config`, `~/Library` and the agents vault. A linked worktree of the current repo (`git worktree add ../app-feature`) counts as the same repo, so work there never moves the session out of its checkout. A `z` jump or a typed path counts as a move, so it is not undone straight away. Where the app has no `/cd` (the Desktop app) or Jump moves Claude is set to tree, only the tree moves: it stays on the repo it shows while the work stays there, and moves back when the work goes back to the first repo. When Pinned root is active, `/cd` still moves the session while the tree stays on the pin, and with Jump moves Claude set to tree neither moves.
