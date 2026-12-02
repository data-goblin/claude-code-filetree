import { DESK_TINTS } from '../hooks/tints'

export const DARK_BACKGROUNDS = { black: '#000000', 'vscode dark': '#1e1e1e', 'one dark': '#282c34' }
export const LIGHT_BACKGROUNDS = { white: '#ffffff', 'near white': '#fafafa' }

function luminance(hex: string): number {
  const v = parseInt(hex.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16)
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const [r, g, b] = [16, 8, 0].map(s => lin(((v >> s) & 255) / 255))
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0)
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05)
}

export function over(top: string, base: string): string {
  if (!/^#[0-9a-f]{8}$/i.test(top)) return top
  const a = parseInt(top.slice(7, 9), 16) / 255
  const ch = (i: number) => Math.round(parseInt(top.slice(i, i + 2), 16) * a + parseInt(base.slice(i, i + 2), 16) * (1 - a))
  return `#${[1, 3, 5].map(i => ch(i).toString(16).padStart(2, '0')).join('')}`
}

export const deskBackgrounds = (bases: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(bases).flatMap(([n, base]) => [[n, base], ...Object.entries(DESK_TINTS).map(([t, tint]) => [`${t} on ${n}`, over(tint, base)])]))

export const ICON_MIN = 3

export const iconGrounds = (bases: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(deskBackgrounds(bases)).filter(([name]) => !name.startsWith('selection on ')))

export function iconContrast(colors: readonly string[], grounds: Record<string, string>): { ratio: number; ground: string } {
  let worst = { ratio: Infinity, ground: '' }
  for (const [ground, hex] of Object.entries(grounds)) {
    const best = Math.max(0, ...colors.map(c => contrast(c, hex)))
    if (best < worst.ratio) worst = { ratio: best, ground }
  }
  return worst
}
