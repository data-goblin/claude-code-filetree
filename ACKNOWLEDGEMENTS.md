# Acknowledgements

filetree is shaped by the people who send code, ideas and bug reports. Each
entry names what they gave and where; a feature built from someone's idea or
pull request credits them even when the code that shipped was rewritten.

## Code

- Pane background from the Omarchy theme, following theme switches: [@marvreichmann](https://github.com/marvreichmann) ([#1](https://github.com/data-goblin/claude-code-filetree/pull/1))
- File and folder sizes in the tree: [@rntjr](https://github.com/rntjr) ([#2](https://github.com/data-goblin/claude-code-filetree/pull/2))
- `/filetree` opens the pane in the Desktop app: [@VanishJr](https://github.com/VanishJr) ([#3](https://github.com/data-goblin/claude-code-filetree/pull/3))
- Open with setting for double-click and Enter, and the Open at start setting: [@hex0cter](https://github.com/hex0cter) ([#4](https://github.com/data-goblin/claude-code-filetree/pull/4), [#14](https://github.com/data-goblin/claude-code-filetree/pull/14))
- Desktop mouse wheel scrolls a long tree to its last row: [@janzd](https://github.com/janzd) ([#6](https://github.com/data-goblin/claude-code-filetree/pull/6))
- Tmux editor, keyboard navigation, Nerd Font hotkey glyphs, preview `e`, Edit with, preview paging and `f`/`b` scrolling the split preview from the tree: [@mangow314](https://github.com/mangow314) ([#7](https://github.com/data-goblin/claude-code-filetree/pull/7), [#20](https://github.com/data-goblin/claude-code-filetree/pull/20), [#22](https://github.com/data-goblin/claude-code-filetree/pull/22), [#23](https://github.com/data-goblin/claude-code-filetree/pull/23), [#24](https://github.com/data-goblin/claude-code-filetree/pull/24), [#38](https://github.com/data-goblin/claude-code-filetree/pull/38))
- Header buttons that say what they do on hover, and the AAA-contrast light palette: [@pablodiazjorge](https://github.com/pablodiazjorge) ([#9](https://github.com/data-goblin/claude-code-filetree/pull/9), [#10](https://github.com/data-goblin/claude-code-filetree/pull/10))
- PowerShell tool calls and Grep/Glob results show as activity: [@thegr8dooma](https://github.com/thegr8dooma) ([#12](https://github.com/data-goblin/claude-code-filetree/pull/12))
- Space opens macOS Quick Look: [@ohlava](https://github.com/ohlava) ([#16](https://github.com/data-goblin/claude-code-filetree/pull/16))
- Age column format and the Hints setting: [@stefmf](https://github.com/stefmf) ([#17](https://github.com/data-goblin/claude-code-filetree/pull/17))
- Open with editor in a herdr pane: [@sxhmilyoyo](https://github.com/sxhmilyoyo) ([#26](https://github.com/data-goblin/claude-code-filetree/pull/26))
- Ignore setting: names left out of the tree, its search and its shimmer at any depth: [@sousair](https://github.com/sousair) ([#31](https://github.com/data-goblin/claude-code-filetree/pull/31))
- `/filetree` shows or hides the tree, and `/filetree open` opens it without hiding it: [@Br4inergy](https://github.com/Br4inergy) ([#11](https://github.com/data-goblin/claude-code-filetree/pull/11))
- Binary files setting: images, media and documents to the default app while Open with keeps the code: [@bradtraversy](https://github.com/bradtraversy) ([#32](https://github.com/data-goblin/claude-code-filetree/pull/32))
- Desktop Open with preview draws the file body: [@joshrubio](https://github.com/joshrubio) ([#34](https://github.com/data-goblin/claude-code-filetree/pull/34))
- Focus on open setting, so a key bound to `/filetree` hides the tree again: [@agustin130a](https://github.com/agustin130a) ([#39](https://github.com/data-goblin/claude-code-filetree/issues/39), [#40](https://github.com/data-goblin/claude-code-filetree/pull/40))
- `/filetree` runs at once while Claude is working: [@bernard-kong](https://github.com/bernard-kong) ([#43](https://github.com/data-goblin/claude-code-filetree/pull/43))
- Image previews draw in iTerm2, from PNG bytes: [@tjwelde](https://github.com/tjwelde) ([#45](https://github.com/data-goblin/claude-code-filetree/pull/45))
- The pane stays open when a fullscreen terminal narrows for a moment: [@omocaig90](https://github.com/omocaig90) ([#50](https://github.com/data-goblin/claude-code-filetree/pull/50))
- Desktop rows send one message per key press, not one per row: [@BlackBuddle](https://github.com/BlackBuddle) ([#47](https://github.com/data-goblin/claude-code-filetree/issues/47))
- Date format and Clock settings for the date column: [@steve-piece](https://github.com/steve-piece) ([#60](https://github.com/data-goblin/claude-code-filetree/pull/60))
- Desktop draws lit names as static text past four lit rows, so their shimmer clocks cannot flood the page: [@steve-piece](https://github.com/steve-piece) ([#63](https://github.com/data-goblin/claude-code-filetree/issues/63))
- Right-click copies setting, so a right-click can copy the absolute path, and the bright blue accent on a dark terminal, so folders read in Windows Terminal: [@Boring206](https://github.com/Boring206) ([#76](https://github.com/data-goblin/claude-code-filetree/pull/76), [#78](https://github.com/data-goblin/claude-code-filetree/pull/78))
- Transparent background setting, so the pane follows the terminal's own background: [@young1ll](https://github.com/young1ll) ([#80](https://github.com/data-goblin/claude-code-filetree/pull/80))
- Header buttons save their settings, so hidden files stay hidden in the next session: [@ddarbyson](https://github.com/ddarbyson) ([#83](https://github.com/data-goblin/claude-code-filetree/issues/83))
- Pinned root setting, so the tree opens on one folder at every session start and after `/clear`: [@TechnoPhilli](https://github.com/TechnoPhilli) ([#95](https://github.com/data-goblin/claude-code-filetree/pull/95))
- Age style setting that writes the age column in words, and the `e` key that flips age and exact time: [@MiguelDiLalla](https://github.com/MiguelDiLalla) ([#89](https://github.com/data-goblin/claude-code-filetree/pull/89))
- A linked worktree of the current repo no longer moves Claude under Follow work: [@nycom](https://github.com/nycom) ([#96](https://github.com/data-goblin/claude-code-filetree/pull/96))
- Writes by subagents and Workflow agents never move Claude on their own under Follow work: [@nycom](https://github.com/nycom) ([#97](https://github.com/data-goblin/claude-code-filetree/pull/97))
- Touched only setting and button, a view of just the files Claude has touched this session: [@nickawilliams](https://github.com/nickawilliams) ([#128](https://github.com/data-goblin/claude-code-filetree/pull/128))
- Long names with wide characters (Japanese, Chinese, Korean, emoji) cut to the cells they take, so the row keeps its indent and icon: [@yantene](https://github.com/yantene) ([#133](https://github.com/data-goblin/claude-code-filetree/pull/133))
- Shell commands that only read another repo never move Claude under Follow work: [@mzyazuan12](https://github.com/mzyazuan12) ([#136](https://github.com/data-goblin/claude-code-filetree/pull/136))
- Changed files with non-ASCII names show in the diff under their real name: [@mzyazuan12](https://github.com/mzyazuan12) ([#137](https://github.com/data-goblin/claude-code-filetree/pull/137))
- The reply's file-reference row lines up with the reply text in the terminal, with a blank row above it: [@mangxy](https://github.com/mangxy) ([#139](https://github.com/data-goblin/claude-code-filetree/pull/139))

## Ideas

- A diff view for changed files, which became `d` and the Diff with setting: [@tabgab](https://github.com/tabgab) ([#8](https://github.com/data-goblin/claude-code-filetree/pull/8))
- A Gruvbox Dark Hard palette, which became the Palette setting and its README example: [@Mourey](https://github.com/Mourey) ([#13](https://github.com/data-goblin/claude-code-filetree/pull/13))
- A preview key that opens the file in an editor at the line being read: [@mangow314](https://github.com/mangow314) ([#21](https://github.com/data-goblin/claude-code-filetree/issues/21))

- Dropping the classic and prompt.attachment hooks that Team and Enterprise sessions skip: [@Liquidmasl](https://github.com/Liquidmasl) ([#27](https://github.com/data-goblin/claude-code-filetree/issues/27))
- The report that the Desktop pane drew nothing, which led to the 0.6.0 Desktop redesign: [@vitalized](https://github.com/vitalized) ([#41](https://github.com/data-goblin/claude-code-filetree/issues/41))
- File type icons from Material Icon Theme in the Desktop pane, picked by file name and then the longest suffix: [@MiguelDiLalla](https://github.com/MiguelDiLalla) ([#90](https://github.com/data-goblin/claude-code-filetree/issues/90))

## Bug reports

- Desktop wheel and scrollbar could not reach the bottom of a long tree: [@janzd](https://github.com/janzd) ([#5](https://github.com/data-goblin/claude-code-filetree/issues/5))
- Desktop tree failed on large repos past the 100,000-character limit: [@kartabase](https://github.com/kartabase) ([#15](https://github.com/data-goblin/claude-code-filetree/issues/15))
- Install error on an older Claude Code: [@Sako404](https://github.com/Sako404) ([#18](https://github.com/data-goblin/claude-code-filetree/issues/18))
- Glyphs auto picked Nerd icons on macOS without a Nerd Font: [@pridapablo](https://github.com/pridapablo) ([#19](https://github.com/data-goblin/claude-code-filetree/issues/19))
- Classic hooks skipped on Team and Enterprise accounts: [@QuentinSuckling](https://github.com/QuentinSuckling) ([#27](https://github.com/data-goblin/claude-code-filetree/issues/27))
- Plain refresh glyph drew as a box in macOS Terminal: [@hamin-apple](https://github.com/hamin-apple) ([#37](https://github.com/data-goblin/claude-code-filetree/issues/37))
- Desktop tree rows flooded the page with messages: [@DavidHo7](https://github.com/DavidHo7) ([#47](https://github.com/data-goblin/claude-code-filetree/issues/47))
- Desktop pane mixed light and dark rows in light mode: [@InTheory7](https://github.com/InTheory7) ([#53](https://github.com/data-goblin/claude-code-filetree/issues/53))
- Desktop lit-row shimmer flooded the page with messages: [@steve-piece](https://github.com/steve-piece) ([#63](https://github.com/data-goblin/claude-code-filetree/issues/63))
- Stray letters left in the terminal transcript beside the sidebar in WezTerm and Alacritty on WSL2: [@Vimerum](https://github.com/Vimerum) ([#67](https://github.com/data-goblin/claude-code-filetree/issues/67))
- The pane reopened on /clear with Open at start off once /filetree had opened it, with the cause and fix: [@g-avalos](https://github.com/g-avalos) ([#73](https://github.com/data-goblin/claude-code-filetree/issues/73))
- Follow work moved the session after reads alone in another repo, with the count of moves and how it broke resume: [@tburny](https://github.com/tburny) ([#86](https://github.com/data-goblin/claude-code-filetree/issues/86))
- Background date and file-count scans of home folders started over after every Bash write and kept two cores busy, with the cause and fixes: [@toverux](https://github.com/toverux) ([#91](https://github.com/data-goblin/claude-code-filetree/issues/91))
- Desktop rows flooded the page again with the shimmer on, with the shimmer-off check that pointed at the cause: [@useynov](https://github.com/useynov) ([#94](https://github.com/data-goblin/claude-code-filetree/issues/94))
- Follow work moved the session into a sibling git worktree when subagents or Workflow agents wrote there, with the transcript trail and fixes: [@nycom](https://github.com/nycom) ([nycom/claude-kit#44](https://github.com/nycom/claude-kit/issues/44))
- Unreadable selection and search rows on light custom themes, with the cause and reproduction steps: [@cannobbio](https://github.com/cannobbio) ([#110](https://github.com/data-goblin/claude-code-filetree/issues/110))
