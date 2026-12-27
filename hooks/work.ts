import type { EngineInterface } from 'claude-code'
import { dirname, join, posix, isAbsolute, inside } from './tree'
import { git, gitCopy } from './gitstate'
import { settings, machine, working, tree } from './state'
import { canCd } from './jump'
import { cwdOf, shortPath } from './util'
import { get } from './store'
import { reroot, followCwd } from './root'
import { sedInPlace } from './git'

export type Touch = { repo: string; write: boolean; at: number; common?: string; agent?: boolean }
type Repo = { top: string; common: string }

export const WORK_WINDOW_MS = 180_000
export const WORK_COOLDOWN_MS = 120_000
const LEAD = 1.5
const REPO_TTL_MS = 60_000

const WRITES = /(^|[;&|(\s])(sed\s+-i|tee|mv|cp|rm|mkdir|touch|truncate|install|patch|apply_patch)(\s|$)|[^&<>0-9]>{1,2}\s*[^&\s]|\bgit\s+(-C\s+\S+\s+)?(commit|add|apply|am|checkout|switch|restore|mv|rm|reset|merge|rebase|cherry-pick|stash|pull)\b|\.write(_text|_bytes)?\(|writeFile/

let workDeciding = false
const workRepos = new Map<string, { at: number; found: Promise<Repo | null> }>()

export function shellWrites(command: string): boolean {
  return WRITES.test(command) || sedInPlace(command)
}

export function workIgnored(path: string, home: string, extra: string[] = []): boolean {
  const roots = ['/tmp', '/private/tmp', '/var/folders', '/private/var', '/dev', '/proc', ...extra]
  if (home) roots.push(`${home}/.claude`, `${home}/.config`, `${home}/Library`, `${home}/.cache`, `${home}/.local`, `${home}/AppData/Local/Temp`)
  return /^[A-Za-z]:\/Windows\/Temp(\/|$)/i.test(path) || roots.some(r => path === r || path.startsWith(`${r}/`))
}

export function shellPaths(command: string, cwd: string, home: string): string[] {
  const out: string[] = []
  const lead = /^\s*cd\s+("[^"]+"|'[^']+'|\S+)/.exec(command)
  for (const raw of [lead?.[1], ...command.split(/[\s;&|()<>=]+/)]) {
    if (!raw) continue
    const token = raw.replace(/^["']|["']$/g, '').replace(/[,:]+$/, '').replace(/\\/g, '/')
    const base = cwd.replace(/\/+$/, '')
    if (token.startsWith('~/') && home) out.push(`${home}${token.slice(1)}`)
    else if (/^(\/[^/]|[A-Za-z]:\/)/.test(token)) out.push(token)
    else if (raw === lead?.[1] && cwd) out.push(`${base}/${token}`)
    else if (cwd && token.includes('/') && /^[\w.@][\w./@-]*$/.test(token)) out.push(`${base}/${token}`)
  }
  return [...new Set(out.map(p => p.replace(/\/+$/, '') || '/'))]
}

export function scores(touches: Touch[], now: number): Map<string, { score: number; reads: number; writes: number; own: number }> {
  const out = new Map<string, { score: number; reads: number; writes: number; own: number }>()
  for (const t of touches) {
    if (now - t.at > WORK_WINDOW_MS) continue
    const s = out.get(t.repo) ?? { score: 0, reads: 0, writes: 0, own: 0 }
    if (t.write) s.writes += 1
    else s.reads += 1
    if (t.write && !t.agent) s.own += 1
    s.score = s.writes * 3 + s.reads
    out.set(t.repo, s)
  }
  return out
}

function pickRepo(touches: Touch[], current: string, now: number, lastSwitch: number): string | null {
  if (now - lastSwitch < WORK_COOLDOWN_MS) return null
  const all = [...scores(touches, now)].sort((a, b) => b[1].score - a[1].score)
  const top = all[0]
  if (!top || top[0] === current) return null
  const [repo, s] = top
  if (s.own < 2) return null
  const rival = Math.max(0, ...all.slice(1).map(([, r]) => r.score))
  return s.score > rival * LEAD ? repo : null
}

async function commonOf($: EngineInterface, dir: string, line: string): Promise<string> {
  const path = isAbsolute(line) ? line : join(dir, line)
  return posix((await $.fs.stat(path, { resolve: true }).catch(() => undefined))?.realPath ?? path)
}

async function nativeRepo($: EngineInterface, path: string): Promise<Repo | null> {
  const copy = await gitCopy($, path)
  if (!copy) return null
  let main = copy.main
  if (!main) {
    const copies = await $.vcs.list({ path: copy.top })
    const roots = copies.filter(c => c.vcs === 'git').map(c => posix(c.path))
    if (!roots.includes(copy.top)) return null
    main = roots[0] ?? null
  }
  if (!main || !isAbsolute(main)) return null
  const dot = await $.fs.stat(join(main, '.git'), { resolve: true })
  return dot.kind === 'dir' && dot.realPath ? { top: copy.top, common: posix(dot.realPath) } : null
}

export async function repoOf($: EngineInterface, path: string): Promise<Repo | null> {
  const now = await $.clock.now()
  const known = workRepos.get(path)
  if (known && now - known.at < REPO_TTL_MS) return known.found
  const found = (async () => {
    const native = await nativeRepo($, path).catch(() => null)
    if (native) return native
    for (const dir of [path, dirname(path)]) {
      try {
        const run = await git($, dir, ['rev-parse', '--path-format=absolute', '--show-toplevel', '--git-common-dir'], 3_000)
        const [top, common] = run.exitCode === 0 ? run.stdout.split('\n').map(l => posix(l.trim())).filter(l => l && !l.startsWith('--')) : []
        if (top && isAbsolute(top)) return { top, common: common ? await commonOf($, dir, common) : `${top}/.git` }
      } catch {}
    }
    return null
  })()
  workRepos.delete(path)
  workRepos.set(path, { at: now, found })
  if (workRepos.size > 2_000) workRepos.delete(workRepos.keys().next().value ?? path)
  return found
}

export async function noteWork($: EngineInterface, paths: string[], write: boolean, agent = false): Promise<void> {
  if (!settings.followWork || paths.length === 0) return
  const vault = machine.home ? [`${machine.home}/Git/agents`, `${machine.home}/Desktop/Git/agents`, `${machine.home}/git/agents`, `${machine.home}/vault`] : []
  const kept = [...new Set(paths.map(posix))].filter(p => isAbsolute(p) && !workIgnored(p, machine.home, vault)).slice(0, 40)
  const repos = new Map((await Promise.all(kept.map(p => repoOf($, p)))).filter((r): r is Repo => r !== null && !workIgnored(r.top, machine.home, vault)).map(r => [r.top, r.common]))
  if (repos.size === 0) return
  const now = await $.clock.now()
  working.workTouches = [...working.workTouches.filter(t => now - t.at < 180_000), ...[...repos].map(([repo, common]) => ({ repo, common, write, agent, at: now }))].slice(-400)
  if (!working.mainBusy) void considerWork($)
}

export async function considerWork($: EngineInterface): Promise<void> {
  if (!settings.followWork || workDeciding) return
  workDeciding = true
  try {
    if (tree.mode === 'pinned') await followCwd($)
    const moves = settings.jumpMovesClaude && (await canCd($))
    const base = moves ? await cwdOf($) : (await get($)).root
    const here = await repoOf($, base)
    const current = here?.top ?? base
    const now = await $.clock.now()
    const touches = here ? working.workTouches.map(t => (t.common === here.common ? { ...t, repo: current } : t)) : working.workTouches
    const repo = pickRepo(touches, current, now, working.workLast)
    if (!repo || inside(repo, base)) return
    if (!moves) {
      if (tree.mode === 'pinned') return
      working.workLast = now
      await reroot($, repo)
      return
    }
    working.workLast = now
    $.clock.after(0, async () => {
      try {
        await $.command.run({ command: 'cd', args: repo })
        if (!inside(repo, await cwdOf($))) return
        const t = await get($)
        if (tree.mode === 'pinned') {
          void $.ui.toast(inside(t.root, repo) ? `Claude moved to ${shortPath(repo)}` : `Claude moved to ${shortPath(repo)}; the tree stays on its Pinned root`)
          return
        }
        void $.ui.toast(`filetree moved to the cwd`)
        $.clock.after(400, () => void (tree.mode === 'cwd' ? followCwd($) : reroot($, repo, 'cwd')))
      } catch (error) {
        void $.ui.toast(`could not move Claude to ${shortPath(repo)}: ${error instanceof Error ? error.message : String(error)}`)
      }
    })
  } finally {
    workDeciding = false
  }
}
