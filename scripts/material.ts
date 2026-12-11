import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DARK_BACKGROUNDS, ICON_MIN, LIGHT_BACKGROUNDS, iconContrast, iconGrounds } from './grounds'

const VERSION = '5.40.0'
const TARBALL = `https://registry.npmjs.org/material-icon-theme/-/material-icon-theme-${VERSION}.tgz`
const INTEGRITY = 'sha512-IrvgusbwtqxhUtVgUy0nToJcfN7CYVRdbBxKMfbo0vab9flVBHA5INZ9UiE5SgRj+PM6opCl5nn5TZdpm2UaxA=='
const ROOT = join(import.meta.dir, '..')
const OUT = join(ROOT, 'hooks/material.ts')
const LICENSE = join(ROOT, 'third-party/material-icon-theme/LICENSE')

type Manifest = {
  iconDefinitions: Record<string, { iconPath: string }>
  fileNames: Record<string, string>
  fileExtensions: Record<string, string>
  light: { fileNames: Record<string, string>; fileExtensions: Record<string, string> }
}

async function unpack(): Promise<{ dir: string; done: () => void }> {
  const given = process.argv[2]
  if (given) return { dir: given, done: () => {} }
  const tmp = mkdtempSync(join(tmpdir(), 'material-'))
  const res = await fetch(TARBALL)
  if (!res.ok) throw new Error(`${TARBALL}: ${res.status}`)
  const bytes = Buffer.from(await res.arrayBuffer())
  const got = `sha512-${createHash('sha512').update(bytes).digest('base64')}`
  if (got !== INTEGRITY) throw new Error(`${TARBALL}: integrity ${got}, expected ${INTEGRITY}`)
  writeFileSync(join(tmp, 'theme.tgz'), bytes)
  const tar = Bun.spawnSync(['tar', '-xzf', join(tmp, 'theme.tgz'), '-C', tmp, 'package/LICENSE', 'package/dist/material-icons.json', 'package/icons'])
  if (tar.exitCode !== 0) throw new Error(`tar: ${tar.stderr.toString()}`)
  return { dir: join(tmp, 'package'), done: () => rmSync(tmp, { recursive: true, force: true }) }
}

const PAINT = new Set(['fill', 'stroke', 'stop-color'])
const SHAPES = new Set(['path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line', 'text', 'use'])
const HIDDEN = new Set(['clipPath', 'mask'])
const ROOT_DROP = new Set(['xmlns', 'xmlns:xlink', 'xml:space', 'data-name', 'class', 'style', 'width', 'height', 'version', 'id', 'x', 'y'])
const ROOT_DEFAULTS: [string, string][] = [['stroke-width', '1'], ['stroke-linecap', 'butt'], ['stroke-linejoin', 'miter']]
const TAG = /<(\/?)([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g
const ATTR = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g

const open = (attrs: [string, string][], styles: string[]) => `${attrs.map(([k, v]) => ` ${k}="${v}"`).join('')}${styles.length ? ` style="${styles.join(';')}"` : ''}`

const hex6 = (v: string): string | undefined => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim())
  if (!m?.[1]) return undefined
  const h = m[1].toLowerCase()
  return `#${h.length === 3 ? [...h].map(c => c + c).join('') : h}`
}

type Parsed = { svg: string; colors: string[] }

function parse(id: string, source: string): Parsed {
  const text = source.replace(/<\?xml[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<!DOCTYPE[^>]*>/gi, '').replace(/<(metadata|title|desc)\b[\s\S]*?<\/\1>/g, '')
  const colors: string[] = []
  const slot = (c: string): string => {
    let i = colors.indexOf(c)
    if (i < 0) i = colors.push(c) - 1
    return `var(--c${i},${c})`
  }
  const stack: { fill: boolean; hidden: boolean }[] = []
  let root: { attrs: [string, string][]; styles: string[] } | undefined
  let blackUsed = false
  let body = ''
  let at = 0
  for (const m of text.matchAll(TAG)) {
    body += text.slice(at, m.index).replace(/\s+/g, ' ').trim()
    at = m.index + m[0].length
    const [, close, name = '', raw = '', self] = m
    if (close) {
      stack.pop()
      if (name !== 'svg' || stack.length) body += `</${name}>`
      continue
    }
    const parent = stack.at(-1) ?? { fill: false, hidden: false }
    const hidden = parent.hidden || HIDDEN.has(name)
    const attrs: [string, string][] = []
    const styles: string[] = []
    let ownFill = false
    for (const a of raw.matchAll(ATTR)) {
      const key = a[1] ?? ''
      let value = a[2] ?? a[3] ?? ''
      if (key === 'fill') ownFill = true
      if (name === 'svg' && !stack.length && ROOT_DROP.has(key)) continue
      if (key === 'opacity' || key.endsWith('-opacity')) continue
      if (key === 'style' || key.startsWith('xmlns') || key === 'xml:space' || key === 'data-name' || (key.includes(':') && key !== 'xlink:href')) continue
      value = value.replace(/url\(#([^)]+)\)/g, `url(#${id}-$1)`)
      if (key === 'id') value = `${id}-${value}`
      if ((key === 'href' || key === 'xlink:href') && value.startsWith('#')) value = `#${id}-${value.slice(1)}`
      const color = PAINT.has(key) ? hex6(value) : undefined
      if (color && !hidden) styles.push(`${key}:${slot(color)}`)
      else attrs.push([key === 'xlink:href' ? 'href' : key, value])
    }
    if (name === 'svg' && !stack.length) {
      for (const [k, v] of ROOT_DEFAULTS) if (!attrs.some(([a]) => a === k)) attrs.push([k, v])
      stack.push({ fill: ownFill, hidden: false })
      root = { attrs, styles }
      continue
    }
    if (SHAPES.has(name) && !hidden && !ownFill && !parent.fill) blackUsed = true
    if (!self) stack.push({ fill: parent.fill || ownFill, hidden })
    body += `<${name}${open(attrs, styles)}${self ? '/' : ''}>`
  }
  if (!root) throw new Error(`${id}: no <svg> root`)
  if (blackUsed) root.styles.push(`fill:${slot('#000000')}`)
  return { svg: `<svg${open(root.attrs, root.styles)}>${body}</svg>`, colors }
}

const toHex = (rgb: number[]) => `#${rgb.map(c => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, '0')).join('')}`
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))

function fit(colors: string[], grounds: Record<string, string>, toward: 0 | 255): string[] {
  const move = (t: number) => (c: string) => toHex(rgb(c).map(v => v + (toward - v) * t))
  if (!colors.length || iconContrast(colors, grounds).ratio >= ICON_MIN) return colors
  let lo = 0
  let hi = 1
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2
    if (iconContrast(colors.map(move(mid)), grounds).ratio >= ICON_MIN) hi = mid
    else lo = mid
  }
  for (let t = hi; t <= 1; t += 0.002) if (iconContrast(colors.map(move(t)), grounds).ratio >= ICON_MIN) return colors.map(move(t))
  throw new Error(`no ${toward ? 'lighter' : 'darker'} palette reaches ${ICON_MIN}:1`)
}

const { dir, done } = await unpack()
try {
  const manifest = JSON.parse(readFileSync(join(dir, 'dist/material-icons.json'), 'utf8')) as Manifest
  const lower = (m: Record<string, string>): Record<string, string> => Object.fromEntries(Object.entries(m).map(([k, v]) => [k.toLowerCase(), v]).sort(([a], [b]) => (a ?? '').localeCompare(b ?? '')))
  const maps = { names: lower(manifest.fileNames), exts: lower(manifest.fileExtensions), lightNames: lower(manifest.light.fileNames), lightExts: lower(manifest.light.fileExtensions) }
  const used = [...new Set(Object.values(maps).flatMap(m => Object.values(m)))].sort((a, b) => a.localeCompare(b))
  const dark = iconGrounds(DARK_BACKGROUNDS)
  const light = iconGrounds(LIGHT_BACKGROUNDS)
  const icons: Record<string, [string, string, string]> = {}
  const shifted = { dark: 0, light: 0 }
  for (const id of used) {
    const def = manifest.iconDefinitions[id]
    if (!def) throw new Error(`${id}: no icon definition`)
    const p = parse(id, readFileSync(join(dir, 'dist', def.iconPath), 'utf8'))
    const d = fit(p.colors, dark, 255)
    const l = fit(p.colors, light, 0)
    if (d.some((c, i) => c !== p.colors[i])) shifted.dark++
    if (l.some((c, i) => c !== p.colors[i])) shifted.light++
    icons[id] = [p.svg.replace(/var\(--c(\d+),#[0-9a-f]{6}\)/g, (_, i: string) => `var(--c${i},${d[Number(i)]})`), d.join(' '), l.join(' ')]
  }
  const json = (v: unknown) => JSON.stringify(v)
  writeFileSync(OUT, [
    `export const MATERIAL_VERSION = '${VERSION}'`,
    `export const MATERIAL_NAMES: Record<string, string> = ${json(maps.names)}`,
    `export const MATERIAL_EXTS: Record<string, string> = ${json(maps.exts)}`,
    `export const MATERIAL_LIGHT_NAMES: Record<string, string> = ${json(maps.lightNames)}`,
    `export const MATERIAL_LIGHT_EXTS: Record<string, string> = ${json(maps.lightExts)}`,
    `export const MATERIAL_ICONS: Record<string, readonly [svg: string, dark: string, light: string]> = ${json(icons)}`,
    '',
  ].join('\n'))
  mkdirSync(join(LICENSE, '..'), { recursive: true })
  writeFileSync(LICENSE, readFileSync(join(dir, 'LICENSE'), 'utf8'))
  console.log(`material-icon-theme ${VERSION}: ${used.length} icons, ${Object.keys(maps.names).length} names, ${Object.keys(maps.exts).length} suffixes; ${shifted.dark} lightened for dark backgrounds, ${shifted.light} darkened for light ones`)
} finally {
  done()
}
