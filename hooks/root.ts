import type { EngineInterface } from 'claude-code'
import type { FileTree, RootMode, RootState } from '../types'
import { get, put } from './store'
import { flashing, metrics, ui, marking, linking, tree, settings, zjump, machine } from './state'
import { clearAutoCollapse } from './activity'
import { emptyTree, isAbsolute, posix } from './tree'
import { loadDirs } from './listing'
import { detectRepo, refreshGit } from './gitstate'
import { PANE } from './consts'
import { cwdOf, openPane, shortPath } from './util'
import { grepClear } from './grep'
import { jumpClose, recordVisit } from './jump'
import { resolve } from './git'

const ROOT = { plugin: 'filetree', key: 'root' } as const

async function readRoot($: EngineInterface): Promise<RootState | undefined> {
  return (await $.state.get(ROOT)).value
}

async function writeRoot($: EngineInterface, next: RootState): Promise<void> {
  const changed = tree.mode !== next.mode
  tree.mode = next.mode
  await $.state.set(ROOT, next)
  if (changed) $.ui.invalidate('ui.render')
}

export async function reset($: EngineInterface, root: string, focus = false, ready?: Promise<void>): Promise<void> {
  const prev = await get($)
  flashing.generation += 1
  flashing.blink?.cancel()
  flashing.blink = null
  if (root) void recordVisit($, root)
  clearAutoCollapse()
  metrics.dirTimes.clear()
  metrics.timeFailed.clear()
  metrics.timeTries.clear()
  metrics.locTries.clear()
  metrics.fileCounts.clear()
  metrics.countTries.clear()
  metrics.countQueue = []
  metrics.timeQueue = []
  ui.hintRoot = ''
  marking.marks = []
  marking.markAnchor = ''
  marking.markBase = []
  linking.linkStates.clear()
  tree.searchIndex = null
  grepClear()
  metrics.sizeEpoch += 1
  metrics.sizeQueue = []
  await put($, () => ({ ...emptyTree(root), showHidden: prev.root ? prev.showHidden : settings.showHiddenDefault, touched: prev.touched, touchedOnly: prev.root ? prev.touchedOnly : settings.touchedOnlyDefault, column: prev.root ? prev.column : settings.columnDefault, split: prev.split, searchCase: Boolean(prev.searchCase), searchRegex: Boolean(prev.searchRegex), searchContent: Boolean(prev.searchContent) }))
  const listed = loadDirs($, [root])
  const repo = detectRepo($)
  await ready
  if (focus || !settings.noDock) await openPane($, root, focus)
  await listed
  await repo
  await refreshGit($)
}

export function pinnedRoot(home: string): string {
  const raw = settings.pinnedRoot
  if (!raw) return ''
  const out = resolve('.', raw, home)
  return isAbsolute(out) ? out : ''
}

async function checkPin($: EngineInterface, warned: string): Promise<{ dir: string; warned: string }> {
  const raw = settings.pinnedRoot
  if (!raw) return { dir: '', warned: '' }
  const pin = pinnedRoot(machine.home)
  const stat = pin ? await $.fs.stat(pin, { resolve: true }).catch(() => undefined) : undefined
  const dir = stat?.kind === 'dir' ? (stat.realPath ? posix(stat.realPath) : pin) : ''
  if (dir) return { dir, warned: '' }
  if (warned !== raw) void $.ui.toast(pin ? `filetree: Pinned root ${shortPath(pin)} is not a folder; showing the working directory` : `filetree: Pinned root ${raw} is not an absolute path (start it with / or ~); showing the working directory`)
  return { dir: '', warned: raw }
}

async function pinOrCwd($: EngineInterface, warned: string): Promise<RootState> {
  const checked = await checkPin($, warned)
  return { root: checked.dir || (await cwdOf($)), mode: checked.dir ? 'pinned' : 'cwd', pin: settings.pinnedRoot, warned: checked.warned }
}

async function keepSaved($: EngineInterface, saved: RootState): Promise<RootState> {
  if (saved.mode === 'hand' && saved.root) return { ...saved, pin: settings.pinnedRoot }
  if (saved.mode === 'pinned') return pinOrCwd($, saved.warned)
  return { root: await cwdOf($), mode: 'cwd', pin: settings.pinnedRoot, warned: saved.warned }
}

export async function bootRoot($: EngineInterface, t: FileTree, ready: Promise<void>): Promise<void> {
  const saved = await readRoot($)
  const next = saved && saved.pin === settings.pinnedRoot ? await keepSaved($, saved) : await pinOrCwd($, saved?.warned ?? '')
  await writeRoot($, next)
  if (!t.root || t.nodes.length === 0 || t.root !== next.root) await reset($, next.root, false, ready)
  else {
    await ready
    if (!settings.noDock) await openPane($, t.root)
  }
}

export async function reroot($: EngineInterface, root: string, mode: 'hand' | 'cwd' = 'hand', focus = false): Promise<void> {
  const prev = await readRoot($)
  await writeRoot($, { root, mode, pin: settings.pinnedRoot, warned: prev?.warned ?? '' })
  const t = await get($)
  if (t.root !== root || t.nodes.length === 0) await reset($, root, focus)
  else if (focus) await openPane($, root, focus)
}

export async function openTree($: EngineInterface, arg: string, focus: boolean): Promise<string> {
  if (arg) {
    const root = resolve(await cwdOf($), arg, machine.home)
    await reroot($, root, 'hand', focus)
    return root
  }
  const saved = await readRoot($)
  const next: RootState = !settings.pinnedRoot
    ? { root: await cwdOf($), mode: 'cwd', pin: '', warned: '' }
    : saved
      ? await keepSaved($, saved)
      : await pinOrCwd($, '')
  await writeRoot($, next)
  const t = await get($)
  if (t.root !== next.root || t.nodes.length === 0) await reset($, next.root, focus)
  else await openPane($, next.root, focus)
  return next.root
}

export async function followCwd($: EngineInterface): Promise<boolean> {
  if (tree.mode === 'pinned') {
    const saved = await readRoot($)
    const checked = await checkPin($, saved?.warned ?? '')
    if (checked.dir) {
      if (saved?.warned) await writeRoot($, { root: checked.dir, mode: 'pinned', pin: settings.pinnedRoot, warned: '' })
      return false
    }
    const cwd = await cwdOf($)
    await writeRoot($, { root: cwd, mode: 'cwd', pin: settings.pinnedRoot, warned: checked.warned })
    if ((await get($)).root !== cwd) await reset($, cwd)
    return true
  }
  if (tree.mode !== 'cwd') return false
  const cwd = await cwdOf($)
  const t = await get($)
  if (t.root === cwd) return false
  await reroot($, cwd, 'cwd')
  return true
}

export async function applyStart($: EngineInterface): Promise<void> {
  const shown = (await $.ui.panes().catch(() => [])).find(p => p.id === PANE)?.isShown ?? false
  if (settings.noDock && shown) {
    if (zjump.on) jumpClose($)
    await $.ui.close({ id: PANE }).catch(() => undefined)
    return
  }
  if (settings.noDock || shown) return
  const t = await get($)
  if (t.root) await openPane($, t.root)
}

export async function settleRoot($: EngineInterface): Promise<void> {
  const saved = await readRoot($)
  const checked = await checkPin($, saved?.warned ?? '')
  let root: string
  let mode: RootMode
  if (checked.dir) {
    root = checked.dir
    mode = 'pinned'
  } else if (saved?.mode === 'hand' && saved.root) {
    root = saved.root
    mode = 'hand'
  } else {
    root = await cwdOf($)
    mode = 'cwd'
  }
  await writeRoot($, { root, mode, pin: settings.pinnedRoot, warned: checked.warned })
  const t = await get($)
  if (t.root !== root || t.nodes.length === 0) await reset($, root)
}
