import type { EngineInterface } from 'claude-code'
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

let lastRoot = ''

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
  lastRoot = root
  ui.hintRoot = ''
  marking.marks = []
  marking.markAnchor = ''
  marking.markBase = []
  linking.linkStates.clear()
  tree.searchIndex = null
  grepClear()
  metrics.sizeEpoch += 1
  metrics.sizeQueue = []
  await put($, () => ({ ...emptyTree(root), showHidden: prev.root ? prev.showHidden : settings.showHiddenDefault, column: prev.root ? prev.column : settings.columnDefault, split: prev.split, searchCase: Boolean(prev.searchCase), searchRegex: Boolean(prev.searchRegex), searchContent: Boolean(prev.searchContent) }))
  const listed = loadDirs($, [root])
  const repo = detectRepo($)
  await ready
  if (focus || !settings.noDock) await openPane($, root, focus)
  await listed
  await repo
  await refreshGit($)
}

export async function followCwd($: EngineInterface): Promise<boolean> {
  if (!tree.follow) return false
  const cwd = await cwdOf($)
  const t = await get($)
  if (t.root === cwd) return false
  await reset($, cwd)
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

let pinWarned = ''

export function pinnedRoot(home: string): string {
  const raw = settings.pinnedRoot
  if (!raw) return ''
  return raw === '~' || raw.startsWith('~/') || isAbsolute(posix(raw)) ? resolve('', raw, home) : ''
}

export async function startRoot($: EngineInterface): Promise<string> {
  const cwd = await cwdOf($)
  const raw = settings.pinnedRoot
  const pin = pinnedRoot(machine.home)
  const dir = pin !== '' && (await $.fs.stat(pin).catch(() => undefined))?.kind === 'dir'
  if (raw && !dir && pinWarned !== raw) {
    pinWarned = raw
    void $.ui.toast(pin ? `filetree: Pinned root ${shortPath(pin)} is not a folder; showing the working directory` : `filetree: Pinned root ${raw} is not an absolute path (start it with / or ~); showing the working directory`)
  }
  tree.follow = !dir
  tree.pinned = dir
  if (dir) lastRoot = pin
  return dir ? pin : cwd
}

export async function reroot($: EngineInterface, root: string, follow = false): Promise<void> {
  tree.follow = follow
  tree.pinned = false
  await reset($, root)
}

export function homeRoot($: EngineInterface): Promise<string> {
  return tree.follow || !lastRoot ? startRoot($) : Promise.resolve(lastRoot)
}

export async function settleRoot($: EngineInterface): Promise<void> {
  const root = await homeRoot($)
  const t = await get($)
  if (t.root !== root || t.nodes.length === 0) await reset($, root)
}
