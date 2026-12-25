import { LIGHT_TONES, TONES } from '../hooks/git'
import { GIT_COLOR } from '../hooks/icons'
import { ADD_COLOR, CLAUDE_TEXT, DARK_GROUND_TEXT, DEL_COLOR, JUMP_COLOR, PALE_GROUND_TEXT } from '../hooks/palette'
import { DARK_TERMINAL_THEME, DEFAULT_THEME } from '../hooks/tree'
import { boxLook, ratio, rgbOf } from '../hooks/pixmap'
import { colorOf } from '../hooks/term'
import { DESK, DESK_GIT, DESK_GIT_TEXT, selectionOn } from '../hooks/svg'
import { MATERIAL_ICONS } from '../hooks/material'
import { DARK_BACKGROUNDS, ICON_MIN, LIGHT_BACKGROUNDS, contrast, deskBackgrounds, iconContrast, iconGrounds, over } from './grounds'

type Check = { name: string; color: string; min: number }

const TEXT = 3
const DIM = 2
const AAA = 7

const PALETTE = [
  ['accent', DEFAULT_THEME.accent],
  ['dark terminal accent', DARK_TERMINAL_THEME.accent],
  ['muted', DEFAULT_THEME.muted],
  ['urgent', DEFAULT_THEME.urgent],
  ['selection', DEFAULT_THEME.selection],
  ['add', ADD_COLOR],
  ['del', DEL_COLOR],
  ['jump', JUMP_COLOR],
  ...Object.entries(GIT_COLOR).map(([k, color]) => [`git ${k}`, color]),
]

function checks(tones: typeof TONES, text: number, dim: number): Check[] {
  const out: Check[] = []
  for (const [tone, t] of Object.entries(tones)) {
    out.push({ name: `${tone} solid`, color: t.solid, min: text })
    t.bright.forEach((color, i) => out.push({ name: `${tone} bright ${i}`, color, min: text }))
    t.dim.forEach((color, i) => out.push({ name: `${tone} dim ${i}`, color, min: dim }))
  }
  return out
}

const suites = [
  { name: 'dark', backgrounds: DARK_BACKGROUNDS, checks: checks(TONES, TEXT, DIM) },
  { name: 'light', backgrounds: LIGHT_BACKGROUNDS, checks: checks(LIGHT_TONES, AAA, AAA) },
  ...[['desktop dark', DARK_BACKGROUNDS], ['desktop light', LIGHT_BACKGROUNDS]].map(([name, bases]) => ({
    name: name as string,
    backgrounds: deskBackgrounds(bases as Record<string, string>),
    checks: [
      ...(['accent', 'jump', 'muted', 'urgent'] as const).map(k => ({ name: `desk icon ${k}`, color: DESK[k], min: TEXT, skip: 'selection' })),
      ...Object.entries(DESK_GIT).map(([k, color]) => ({ name: `desk git icon ${k}`, color, min: TEXT, skip: 'selection' })),
      ...Object.entries(DESK_GIT_TEXT).filter(([, color]) => color.startsWith('#')).map(([k, color]) => ({ name: `desk git text ${k}`, color, min: TEXT, skip: 'selection' })),
    ],
  })),
]

let failed = 0
const owned = PALETTE.filter(([, color]) => !/^ansi256\(\d+\)$/.test(color ?? '') && color !== '')
for (const [name] of owned) console.log(`FAIL ${name} is a fixed color; defaults must be terminal palette indices or empty for dimColor`)
failed += owned.length
console.log(`palette indices: ${PALETTE.map(([n, c]) => `${n}=${c || 'dimColor'}`).join(', ')} (the terminal theme owns these)`)
if (String(CLAUDE_TEXT) !== 'text') {
  failed++
  console.log(`FAIL plain text is ${CLAUDE_TEXT}; it must be the Claude theme key text, which follows the theme that paints the pane`)
}
console.log('\nplain text on a background filetree paints itself (a palette bg, or a light custom theme it cannot read)')
for (const [text, grounds] of [[DARK_GROUND_TEXT, DARK_BACKGROUNDS], [PALE_GROUND_TEXT, { ...LIGHT_BACKGROUNDS, 'ansi256(255)': '#eeeeee' }]] as const) {
  const color = `#${colorOf(text, { palette: {} }, false).map(v => v.toString(16).padStart(2, '0')).join('')}`
  for (const [name, bg] of Object.entries(grounds)) {
    const seen = contrast(color, bg)
    const ok = seen >= AAA
    if (!ok) failed++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(16)} ${text} ${seen.toFixed(2)}:1 (needs ${AAA}:1)`)
  }
}
for (const suite of suites) {
  console.log(`\n${suite.name} palette`)
  for (const c of suite.checks) {
    const skip = 'skip' in c ? c.skip : undefined
    const ratios = Object.entries(suite.backgrounds).filter(([bg]) => !skip || !bg.startsWith(`${skip} on `)).map(([bg, hex]) => [bg, contrast(c.color, hex)] as const)
    const worst = ratios.reduce((a, b) => (b[1] < a[1] ? b : a))
    const ok = worst[1] >= c.min
    if (!ok) failed++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${c.name.padEnd(16)} ${c.color}  worst ${worst[1].toFixed(2)}:1 on ${worst[0]} (needs ${c.min}:1)`)
  }
}
const THEMES: Record<string, string[]> = {
  xterm: ['#000000', '#e5e5e5', '#0000ee', '#7f7f7f', '#ffffff', '#cd0000', '#00cd00', '#cdcd00', '#5c5cff'],
  'tokyo-night': ['#1a1b26', '#a9b1d6', '#7aa2f7', '#414868', '#c0caf5', '#f7768e', '#9ece6a', '#e0af68', '#7da6ff'],
  catppuccin: ['#1e1e2e', '#cdd6f4', '#89b4fa', '#585b70', '#cdd6f4', '#f38ba8', '#a6e3a1', '#f9e2af', '#89b4fa'],
  gruvbox: ['#282828', '#d4be98', '#7daea3', '#665c54', '#d4be98', '#ea6962', '#a9b665', '#d8a657', '#7daea3'],
  nord: ['#2e3440', '#d8dee9', '#81a1c1', '#4c566a', '#d8dee9', '#bf616a', '#a3be8c', '#ebcb8b', '#81a1c1'],
  everforest: ['#2d353b', '#d3c6aa', '#7fbbb3', '#475258', '#d3c6aa', '#e67e80', '#a7c080', '#dbbc7f', '#7fbbb3'],
  'catppuccin-latte': ['#eff1f5', '#4c4f69', '#1e66f5', '#acb0be', '#4c4f69', '#d20f39', '#40a02b', '#df8e1d', '#1e66f5'],
  'rose-pine': ['#faf4ed', '#575279', '#56949f', '#cecacd', '#575279', '#b4637a', '#286983', '#ea9d34', '#56949f'],
  'flexoki-light': ['#fffcf0', '#100f0f', '#205ea6', '#b7b5ac', '#100f0f', '#d14d41', '#879a39', '#d0a215', '#4385be'],
}
console.log('\ntheme-owned colors, reported not gated (dim is the Claude theme inactive grey that dimColor draws, #999999 dark and #666666 light)')
const lightTheme = (bg: string) => contrast(bg, '#000000') > contrast(bg, '#ffffff')
console.log(`${'theme'.padEnd(17)}${['fg', 'red 1', 'green 2', 'yellow 3', 'blue 4', 'bright blue 12', 'bright black 8', 'dim'].map(h => h.padStart(15)).join('')}`)
for (const [name, [bg = '', fg = '', blue = '', black = '', , red = '', green = '', yellow = '', brightBlue = '']] of Object.entries(THEMES)) {
  const dim = lightTheme(bg) ? '#666666' : '#999999'
  console.log(`${name.padEnd(17)}${[fg, red, green, yellow, blue, brightBlue, black, dim].map(c => `${contrast(c, bg).toFixed(2)}:1`.padStart(15)).join('')}`)
}
const LABEL = 4.5
const EDGE = 1.4
console.log('\ntreemap boxes (background, foreground, the accent: bright blue on a dark theme and blue on a light one, bright white)')
for (const [name, hexes] of Object.entries(THEMES)) {
  const [paper, fg, blue, , white, , , , brightBlue] = hexes.map(rgbOf)
  const accent = lightTheme(hexes[0] ?? '') ? blue : brightBlue
  if (!paper || !fg || !accent || !white) throw new Error(`${name}: unreadable palette`)
  const inks = [fg, paper, white, paper]
  const looks = [0, 0.05, 0.3, 1].map(share => boxLook(paper, accent, inks, 0, share))
  const nested = boxLook(paper, accent, inks, 1, 0.1)
  const label = Math.min(...[...looks, nested].map(l => ratio(l.ink, l.fill)))
  const edge = Math.min(...looks.map(l => ratio(l.fill, paper)))
  const nest = Math.min(...looks.map(l => ratio(l.fill, nested.fill)))
  const ok = label >= LABEL && edge >= EDGE && nest >= EDGE
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(16)} label ${label.toFixed(2)}:1 (needs ${LABEL}), box on background ${edge.toFixed(2)}:1, nested box ${nest.toFixed(2)}:1 (need ${EDGE})`)
}
console.log('\ncursor row backgrounds (desktop needs 1.2 on light app backgrounds and 1.5 on black and vscode dark, terminal fallback 1.3 everywhere)')
for (const [name, bg] of Object.entries(LIGHT_BACKGROUNDS)) {
  const desk = contrast(over(DESK.selection, bg), bg)
  const ok = desk >= 1.2
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(16)} desktop ${DESK.selection} ${desk.toFixed(2)}:1`)
}
for (const [name, bg] of Object.entries(DARK_BACKGROUNDS)) {
  const desk = contrast(over(DESK.selection, bg), bg)
  const tui = selectionOn('ansi256(0)', bg, 'dark')
  const term = contrast(tui, bg)
  const ok = (name === 'one dark' || desk >= 1.5) && term >= 1.3
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(16)} desktop ${DESK.selection} ${desk.toFixed(2)}:1, terminal ${tui} ${term.toFixed(2)}:1`)
}
for (const [name, bg] of Object.entries(LIGHT_BACKGROUNDS)) {
  const tui = selectionOn('ansi256(0)', bg, 'light')
  const term = contrast(tui, bg)
  const ok = term >= 1.3
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(16)} terminal ${tui} ${term.toFixed(2)}:1`)
}
for (const [base, bg] of [['light', '#f5f5f5'], ['light-daltonized', '#ebebeb'], ['light-ansi', '#c5c8c6'], ['dark', '#262626']] as const) {
  const selected = selectionOn('ansi256(0)', '', base)
  const index = Number(/^ansi256\((\d+)\)$/.exec(selected)?.[1])
  if (!(index >= 232 && index <= 255)) throw new Error(`${base}: expected a terminal grey, got ${selected}`)
  const grey = 8 + (index - 232) * 10
  const term = contrast(`#${grey.toString(16).padStart(2, '0').repeat(3)}`, bg)
  const ok = term >= 1.3
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${base} terminal ${selected} on ${bg} ${term.toFixed(2)}:1`)
}
console.log('\njump chip text on its tint inside the search field')
for (const [name, base] of Object.entries({ ...DARK_BACKGROUNDS, ...LIGHT_BACKGROUNDS })) {
  const ratio = contrast(DESK.jump, over(DESK.jumpOn, over(DESK.field, base)))
  const ok = ratio >= TEXT
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(16)} ${DESK.jump} ${ratio.toFixed(2)}:1 (needs ${TEXT}:1)`)
}
console.log('\njump folder icon on the selected jump row')
for (const [name, base] of Object.entries({ ...DARK_BACKGROUNDS, ...LIGHT_BACKGROUNDS })) {
  const ratio = contrast(DESK.jump, over(DESK.jumpSel, base))
  const ok = ratio >= TEXT
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(16)} ${DESK.jump} ${ratio.toFixed(2)}:1 (needs ${TEXT}:1)`)
}
console.log(`\nmaterial file icons, Desktop only: every color of each icon on every app background but the selected row (needs ${ICON_MIN}:1)`)
for (const [mode, grounds, at] of [['dark', iconGrounds(DARK_BACKGROUNDS), 1], ['light', iconGrounds(LIGHT_BACKGROUNDS), 2]] as const) {
  const icons = Object.entries(MATERIAL_ICONS).filter(([, entry]) => entry[at])
  let worst = { id: '', ratio: Infinity, ground: '' }
  for (const [id, entry] of icons) {
    const w = iconContrast(entry[at].split(' '), grounds)
    if (w.ratio < ICON_MIN) {
      failed++
      console.log(`FAIL ${id} on ${mode} ${entry[at]}  ${w.ratio.toFixed(2)}:1 on ${w.ground}`)
    }
    if (w.ratio < worst.ratio) worst = { id, ...w }
  }
  console.log(`${worst.ratio >= ICON_MIN ? 'ok  ' : 'FAIL'} ${mode.padEnd(16)} ${icons.length} icons, worst ${worst.id} ${worst.ratio.toFixed(2)}:1 on ${worst.ground}`)
}
console.log(failed ? `\n${failed} color${failed === 1 ? '' : 's'} below the contrast gate` : '\nevery color passes')
process.exit(failed ? 1 : 0)
