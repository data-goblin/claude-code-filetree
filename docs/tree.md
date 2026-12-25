# File tree

```mermaid
flowchart TB
  A[Tree root: cwd or pinned folder] --> B[Folders and files]
  B --> C[Name column]
  B --> D[Git columns]
  B --> E[Right column: date, size, lines or files]
```

- File tree of the cwd, a folder set in the Pinned root setting, or one picked with `/filetree <path>`, with search across unopened folders, case-sensitive or by regular expression, scoped to one folder, with the matched characters highlighted in each result, and sortable Name, Git and value column headers
- Right column cycles date, age, size, lines of code and number of files from the header button, which saves the one it stops on, with git counts in their own columns beside it; a folder's date is its newest file, written year-month-day, day-month or month-day on a 24h or 12h clock by the Date format and Clock settings
- The Age style setting writes the age column as short (12m, 3h, 5d) or words (12 minutes ago, yesterday, 2 weeks ago, then the exact date and time from 90 days on); `e` flips the right column between the age and the exact date and time
- Folder values are worked out in the background, two folders at a time; a Bash command that writes refreshes them, but a scan already running carries on, and a folder whose scan ran out of time (15 seconds, three tries) stays blank until a file under it changes or you press refresh
- The eye button hides or shows dotfiles and dot-folders in the tree, its search and its shimmer; it writes the Hidden files setting, as the right column button writes Right column (the age column included), so a new session starts the way you left it; when /config refuses the write, the button keeps its old state and a toast says why
- The funnel button shows only the files Claude has read, written or committed this session, with the folders above them, and writes the Touched only setting the same way; see [Claude activity](activity.md)
- The collapse button closes every folder; when every folder is closed it becomes expand all, which opens up to three levels and at most 150 folders, skipping `.git`
- Symlinks show an arrow after the name: muted when the target is in the tree, yellow when it is outside, red when it is missing or the link is circular; the footer names the target and which of these it is for the selected row
- `AGENTS.md`, `CLAUDE.md`, their `.local.md` variants and Markdown files under any `.claude/rules/` folder draw a brain instead of the Markdown icon (`§` in plain glyphs)
- In the terminal, a name too long for the pane is cut with `…` by the cells it takes: Japanese, Chinese and Korean characters and emoji count two cells, so the row keeps its indent and icon
- Draws in the terminal's own palette, with Nerd Font, plain or text glyphs; in the Desktop app, vector icons for files, folders and the toolbar
- In the Desktop app, files draw the [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) icon for their type, picked the theme's way: the file name first (`package.json`, `Dockerfile`), then the longest matching suffix (`spec.ts` before `ts`); a file the theme does not know keeps the plain file icon. The theme's light icons replace the dark ones in light mode, and a color too faint for the app's background (yellow on white, dark blue on black) is darkened or lightened until the icon reaches 3:1. Dotfiles and git-ignored files draw their icon faded. The terminal pane keeps its Nerd Font and plain glyphs
- In the terminal, names, the branch and other plain text use the Claude theme's text color, because Claude Code paints the pane in that theme; rendered Markdown in a preview draws muted for the same reason. A dark theme in a light terminal stays readable, and so does the reverse. A `bg=#hex` in the Palette setting gets light or dark text to match it, `fg=#hex` overrides that, and with Transparent on the text keeps the terminal's own color
- In the terminal, folders, the root, the cursor, search matches and the treemap's top-level boxes draw in the accent: the terminal's bright blue with a dark Claude theme, because many dark schemes (Windows Terminal's Campbell among them) have a blue too dark to read, and its blue with a light one; `accent=#hex` in the Palette setting picks another color. With the auto theme or a theme from another plugin, the selected row, the search field and the activity colors come from the Claude theme itself, so they follow it between light and dark
- Changes made outside Claude show at once on Linux through `inotifywait`

<img src="media/live-updates.gif" alt="A file created and removed in a shell shows in the tree and the treemap" width="800">

<img src="media/text-glyphs.gif" alt="Glyphs set to text spells the header buttons out as words" width="800">
