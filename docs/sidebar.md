# Sidebar

```mermaid
flowchart TB
  A["/filetree"] --> B{Pane shown?}
  B -->|no| C[Show the tree]
  B -->|yes| D[Hide the tree]
  E["/filetree open"] --> F[Show it, or bring it to the front]
```

filetree is a Claude Code **mod** and needs **Claude Code 2.1.306+**.

- It shows in the right sidebar. In the terminal it needs the fullscreen layout (`/tui fullscreen`) and a terminal at least 110 columns wide; the Desktop app docks it on its own
- With the sidebar open the transcript no longer spans the terminal, so Claude Code redraws it cell by cell as it scrolls. A text-style emoji followed by the VS16 selector (`➡️`, `⚠️`, `✔️`) is two cells to Claude Code but one cell to terminals that ignore the selector, such as WezTerm and Alacritty by default, and that mismatch left stray letters in the transcript. In the terminal filetree drops the selector from Claude's replies, so these draw one cell wide in their text style; color emoji such as `❓` and `⭐` are unchanged
- `/filetree` shows or hides it, also while Claude is working
- `/filetree open` opens it, or brings it forward from behind another tab, without hiding it
- `/filetree keys` binds alt+l and alt+h to move the keyboard to and from the tree, in the terminal only; see [Keys](keys.md)
- `/filetree <path>` pins the tree to a folder for the session
- The Pinned root setting (`/config`, under filetree), an absolute path or one starting with `~`, pins it for every session: the tree opens there at session start and after `/clear` and stays there when the session moves with `/cd` or Follow work; `/filetree` alone shows or hides it without moving it; `/filetree <path>`, a `z` jump, Up, the cwd button or a double-clicked folder re-root it by hand (a session root, which Follow work may move like any other); a change to the setting applies at once, as every setting does by reloading the plugin; a relative path, or a path that is not a folder, is reported once and the working directory shows instead
- Tested on Linux, macOS and Windows; mods don't load in WSL sessions of the Desktop app
