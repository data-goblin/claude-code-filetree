import { type Engine, mock } from 'claude-code/testing'
import type { On, RenderPropsOf, ToolCallInput, ToolCallResult } from 'claude-code'
import type { RowSpec, RowsProps, Seg } from '../hooks/rows'

export type World = {
  os: 'darwin' | 'linux' | 'win32' | 'wsl'
  remoteWorkspace?: boolean
  env: Record<string, string>
  cwd: string
  top: string
  dirs: Record<string, [string, 'file' | 'dir' | 'other'][]>
  status: string
  numstat: string
  exits?: Record<string, [number, string]>
  stdout?: Record<string, string>
  delays?: Record<string, number[]>
  denied?: string[]
  heads?: string[]
  tool?: (e: ToolCallInput) => ToolCallResult | undefined
  find?: string
  du?: Record<string, string>
  loc?: Record<string, string>
  duDelays?: number[]
  abortDu?: string[]
  watch?: { after: number; change: () => string }
  links?: string[]
  renameError?: string
  files?: Record<string, string>
  mtimes?: Record<string, number>
  patch?: string
  quotedPatch?: string
  untracked?: string[]
  untrackedPatch?: string
  unborn?: boolean
  diffTree?: string[]
  poster?: (argv: string[]) => string
  font?: string
  newest?: (dir: string) => string
  findDelayMs?: number
  newestDelay?: number
  newestAbortOnce?: string[]
  locAbortOnce?: string[]
  listFails?: Record<string, number>
  tops?: Record<string, string>
  commons?: Record<string, string>
  copies?: Record<string, string | null>
  oldGit?: boolean
  commonLines?: Record<string, string>
  real?: Record<string, string>
  grep?: string
  bytes?: Record<string, string>
  fullName?: boolean
  linkTo?: Record<string, string>
  loops?: string[]
  noCd?: boolean
}
export type Ran = string[][]
export const opens: unknown[] = []
export const registered: unknown[] = []
export const envs: Record<string, string>[] = []
export const spawns: { argv: string[]; env: Record<string, string> }[] = []

export function world(on: On, w: World, ran: Ran) {
  mock.env(on, w.env)
  const clock = mock.clock(on, { now: 1_800_000_000_000 })
  mock.store(on)
  on('session.start', (_$, e) => ({ cwd: e.cwd }))
  on('session.info', () => ({ value: {
    transcriptPath: '',
    platform: w.remoteWorkspace ? 'windows' : w.os === 'darwin' ? 'macos' : w.os === 'win32' ? 'windows' : w.os,
    isWorkspaceRemote: w.remoteWorkspace,
  } }))
  on('session.cwd', () => ({ value: w.cwd }))
  on('session.id', () => ({ value: 'test-session' }))
  on('command.list', () => ({ value: w.noCd ? [] : [{ name: 'cd', description: 'cd', source: 'builtin' as const }] }))
  on('command.register', (_$, e) => {
    registered.push(e)
    return { value: { command: e.name } }
  })
  on('ui.open', (_$, e) => {
    opens.push(e)
    return { value: { isPlaced: true } }
  })
  on('ui.toast', (_$, e) => {
    ran.push(['toast', e.text])
    return { value: undefined }
  })
  const norm = (p: string) => p.replace(/\\/g, '/').replace(/^.*?(?=[A-Za-z]:\/)/, '')
  on('fs.read', (_$, e) => {
    const file = norm(e.path).replace(/^[A-Za-z]:/, '')
    if (e.as === 'bytes') return { value: { base64: btoa(PNG_1PX + (w.bytes?.[file] ?? file)) } }
    const text = w.files?.[file]
    if (text !== undefined) return { value: text }
    throw new Error(`ENOENT ${e.path}`)
  })
  const dirOf = (p: string) => w.dirs[p] ?? w.dirs[p.replace(/^[A-Za-z]:/, '')]
  on('fs.exists', (_$, e) => {
    const file = norm(e.path).replace(/^[A-Za-z]:/, '')
    return { value: w.files?.[file] !== undefined || dirOf(file) !== undefined || dirOf(norm(e.path)) !== undefined }
  })
  const local = (path: string) => norm(path).replace(/^[A-Za-z]:/, '')
  on('fs.write', (_$, e) => {
    const path = local(e.path)
    if (e.ifVersion === 0 && w.files?.[path] !== undefined) return { value: { isSet: false, version: 1 } }
    ran.push(['write', e.path])
    w.files = { ...w.files, [path]: e.text }
    return { value: e.ifVersion === undefined ? undefined : { isSet: true, version: 1 } }
  })
  on('fs.rename', (_$, e) => {
    const from = local(e.from), to = local(e.to)
    ran.push(['rename', from, to])
    if (w.renameError) return { deny: w.renameError }
    if (!w.files || w.files[from] === undefined) throw new Error('missing temporary file')
    w.files[to] = w.files[from]
    delete w.files[from]
    return { value: undefined }
  })
  on('fs.remove', (_$, e) => {
    const path = local(e.path)
    ran.push(['remove', path])
    if (w.files) delete w.files[path]
    return { value: undefined }
  })
  on('fs.list', async (_$, e) => {
    const path = norm(e.path)
    const bare = path.replace(/^[A-Za-z]:/, '')
    if (w.denied?.includes(bare)) return { deny: `EACCES: permission denied, scandir '${path}'` }
    if (w.listFails?.[bare]) {
      w.listFails[bare] -= 1
      throw new Error(`EIO ${e.path}`)
    }
    const kids = dirOf(path)
    if (!kids) throw new Error(`ENOENT ${e.path}`)
    const value = kids.map(([name, kind]) => ({ name, kind, size: 1, mtimeMs: w.mtimes?.[`${bare}/${name}`] ?? 1_700_000_000_000, isLink: w.links?.includes(`${bare}/${name}`) ?? false }))
    const delay = w.delays?.[bare]?.shift()
    if (delay) await clock.sleep(delay)
    return { value }
  })
  on('fs.stat', (_$, e) => {
    const said = norm(e.path)
    const drive = /^[A-Za-z]:/.exec(said)?.[0] ?? ''
    const bare = said.slice(drive.length)
    const alias = Object.keys(w.real ?? {}).find(k => bare === k || bare.startsWith(`${k}/`))
    const p = alias ? `${drive}${w.real?.[alias]}${bare.slice(alias.length)}` : said
    const key = p.replace(/^[A-Za-z]:/, '')
    if (w.loops?.includes(key)) return { value: { kind: 'file', size: 1, mtimeMs: 1_700_000_000_000, isLink: true } }
    const to = w.linkTo?.[key]
    if (to !== undefined) {
      if (!to) throw new Error(`ENOENT ${e.path}`)
      return { value: { kind: 'file', size: 1, mtimeMs: 1_700_000_000_000, isLink: false, ...(e.resolve ? { realPath: to } : {}) } }
    }
    const parent = p.slice(0, p.lastIndexOf('/')) || '/'
    const name = p.slice(p.lastIndexOf('/') + 1)
    const hit = dirOf(p) ? 'dir' : dirOf(parent)?.find(([n]) => n === name)?.[1]
    if (!hit) throw new Error(`ENOENT ${e.path}`)
    return { value: { kind: hit, size: 1, mtimeMs: w.mtimes?.[p.replace(/^[A-Za-z]:/, '')] ?? (name === 'a.ts' ? 1_800_000_000_500 : 1_700_000_000_000), isLink: false, ...(e.resolve && w.real ? { realPath: w.os === 'win32' ? p : key } : {}) } }
  })
  on('vcs.detect', (_$, e) => {
    const path = norm(e.path).replace(/^[A-Za-z]:/, '')
    const root = Object.keys(w.copies ?? {}).find(dir => path === dir || path.startsWith(`${dir}/`))
    return root ? { vcs: 'git', root, mainRoot: w.copies?.[root] ?? null, branch: null, revision: null, defaultBranch: null, remote: null } : null
  })
  on('vcs.list', (_$, e) => {
    ran.push(['list-worktrees', norm(e.path).replace(/^[A-Za-z]:/, '')])
    return Object.entries(w.copies ?? {}).filter(([, main]) => main).map(([path]) => ({ path, vcs: 'git' }))
  })
  on('process.run', async (_$, e) => {
    const argv: string[] = [...e.argv]
    ran.push(argv)
    if (e.init?.env) envs.push(e.init.env)
    const ok = (stdout: string) => ({ value: { exitCode: 0, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } })
    const exit = w.exits?.[argv[0] ?? '']
    if (exit) return { value: { exitCode: exit[0], stdout: '', stderr: exit[1], isStdoutTruncated: false, isStderrTruncated: false } }
    const out = w.stdout?.[argv.slice(0, 3).join(' ')]
    if (out !== undefined) return ok(out)
    if (w.newest && argv[0] === 'sh' && (argv[2] ?? '').includes('awk -v d=')) {
      const at = w.newestAbortOnce?.indexOf(argv[4] ?? '') ?? -1
      if (at >= 0) {
        w.newestAbortOnce?.splice(at, 1)
        throw new Error('$.process.run(sh) aborted')
      }
      if (w.newestDelay) await clock.sleep(w.newestDelay)
      return ok(w.newest(argv[4] ?? ''))
    }
    if (w.font !== undefined && argv[0] === 'sh' && (argv[2] ?? '').includes('fc-list')) return ok(w.font)
    if (argv[0] === 'find' && argv.includes('grep')) {
      const at = w.locAbortOnce?.indexOf((argv[1] ?? '').replace(/\/\.$/, '')) ?? -1
      if (at >= 0) {
        w.locAbortOnce?.splice(at, 1)
        throw new Error('$.process.run(find) aborted')
      }
    }
    if (argv[0] === 'find' && argv.includes('grep')) return ok(w.loc?.[`${(argv[1] ?? '').replace(/\/\.$/, '')}${argv[2] === '-maxdepth' ? ' 1' : ''}`] ?? '')
    if (argv[0] === 'find' && w.find !== undefined) {
      if (w.findDelayMs) await new Promise(r => setTimeout(r, w.findDelayMs))
      return ok(w.find)
    }
    if (argv[0] === 'du') {
      const delay = w.duDelays?.shift()
      if (delay) await clock.sleep(delay)
      return ok(w.du?.[argv.at(-1) ?? ''] ?? '')
    }
    if (argv[0] === 'uname') return ok(w.os === 'darwin' ? 'Darwin\n' : 'Linux\n')
    if (argv[0] === 'sh') return ok('missing\n')
    if (argv[0] === 'git') {
      const verb = argv.slice(4).find((a, i, rest) => !a.startsWith('-') && rest[i - 1] !== '-c')
      if (verb === 'diff-tree') return ok((w.diffTree ?? []).join('\0'))
      if (verb === 'hash-object') return ok('4b825dc642cb6eb9a060e54bf8d69288fbee4904\n')
      if (verb === 'rev-parse' && argv.includes('--verify') && w.unborn) return { value: { exitCode: 1, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
      if (verb === 'rev-parse' && argv.at(-1) === 'HEAD') return ok(`${(w.heads && w.heads.length > 1 ? w.heads.shift() : w.heads?.[0]) ?? ''}\n`)
      if (verb === 'rev-parse' && w.tops) {
        const dir = norm(argv[3] ?? '')
        const top = Object.keys(w.tops).filter(k => dir === k || dir.startsWith(`${k}/`)).sort((x, y) => y.length - x.length)[0]
        if (dirOf(dir.slice(0, dir.lastIndexOf('/')))?.some(([n, kind]) => n === dir.slice(dir.lastIndexOf('/') + 1) && kind === 'file')) return { value: { exitCode: 128, stdout: '', stderr: `cannot change to '${dir}': Not a directory`, isStdoutTruncated: false, isStderrTruncated: false } }
        const absolute = argv.includes('--path-format=absolute') && !w.oldGit
        const shared = w.commons?.[top ?? ''] ?? `${top}/.git`
        const own = w.real?.[`${top}/.git`] ?? `${top}/.git`
        const common = w.commons && argv.includes('--git-common-dir') ? `${w.oldGit ? (w.commonLines?.[top ?? ''] ?? (shared !== own ? shared : '.git')) : absolute ? shared : '.git'}\n` : ''
        const echoed = w.oldGit && argv.includes('--path-format=absolute') ? '--path-format=absolute' : ''
        return top ? ok(`${echoed}\n${w.tops[top]}\n${common}`) : { value: { exitCode: 128, stdout: '', stderr: 'not a git repository', isStdoutTruncated: false, isStderrTruncated: false } }
      }
      if (verb === 'rev-parse') return w.top ? ok(`\n${w.top}\n`) : { value: { exitCode: 128, stdout: '', stderr: 'not a git repository', isStdoutTruncated: false, isStderrTruncated: false } }
      if (verb === 'status') return ok(w.status)
      if (verb === 'diff' && argv.includes('--no-index')) return ok(w.untrackedPatch ?? '')
      if (verb === 'diff' && argv.includes('--no-ext-diff')) return ok((argv.includes('core.quotePath=false') ? w.patch : (w.quotedPatch ?? w.patch)) ?? '')
      if (verb === 'ls-files' && argv.includes('--others')) return ok((w.untracked ?? []).join('\0'))
      if (verb === 'diff') return ok(w.numstat)
      if (verb === 'ls-files') {
        const files: string[] = []
        for (const [dir, kids] of Object.entries(w.dirs)) for (const [name, kind] of kids) if (kind === 'file' && dir.startsWith(w.top)) files.push(`${dir}/${name}`.slice(w.top.length + 1))
        return ok(files.join('\0'))
      }
      return ok('')
    }
    return ok('')
  })
  on('process.spawn', async function* (_$, e) {
    const argv: string[] = [...e.argv]
    ran.push(argv)
    spawns.push({ argv, env: { ...e.env } })
    if (argv[0] === 'du' && w.abortDu?.includes(argv.at(-1) ?? '')) {
      w.abortDu = w.abortDu.filter(d => d !== argv.at(-1))
      return { deny: 'aborted' }
    }
    const out = argv[0] === 'du' ? (w.du?.[argv.at(-1) ?? ''] ?? '') : argv[0] === 'find' && argv.includes('grep') ? (w.loc?.[(argv[1] ?? '').replace(/\/\.$/, '')] ?? '') : ''
    if (out) yield { stream: 'stdout', text: out }
    if (w.grep && (argv[0] === 'grep' || (argv[0] === 'git' && argv.includes('grep')))) {
      const under = argv[0] === 'git' ? (argv[argv.indexOf('-C') + 1] ?? '').slice(w.top.length + 1) : ''
      const full = w.fullName && under && !argv.includes('--no-full-name')
      yield { stream: 'stdout', text: full ? w.grep.replace(/^(?=.)/gm, `${under}/`) : w.grep }
    }
    if (argv[0] === 'sh' && w.poster) yield { stream: 'stdout', text: w.poster(argv) }
    if (argv[0] === 'inotifywait' && w.watch) {
      await clock.sleep(w.watch.after)
      yield { stream: 'stdout', text: w.watch.change() }
    }
    return { value: { code: 0, signal: null } }
  })
  on('tool.call', (_$, e) => w.tool?.(e) ?? { result: { stdout: '', stderr: '' } })
  on('prompt.submit', (_$, e) => ({ text: e.text, context: e.context }))
  return clock
}

export const paneProps = (bodyColumns: number) => ({ title: 'Files', isFocused: false, bodyColumns, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} }) satisfies RenderPropsOf['Pane']

export async function mountPane($: Engine, clock: ReturnType<typeof world>, cwd: string, surface: 'terminal' | 'desktop', width = 60) {
  await $.session.start({ cwd, surface, isInteractive: true })
  await clock.settle()
  const ui = await $.ui.mount({ plugin: 'filetree', surface, component: 'Pane', requestId: 'filetree', props: paneProps(width) })
  await clock.settle()
  return ui
}

export async function texts(ui: { drawn: (scope?: { in?: string }) => Promise<unknown> }): Promise<string> {
  const rows = await ui.drawn({ in: 'rows' }).then(r => JSON.stringify(r), () => '')
  return JSON.stringify(await ui.drawn()) + rows
}

export const has = <K extends string>(v: unknown, key: K): v is Record<K, unknown> => typeof v === 'object' && v !== null && key in v
export const kids = (node: unknown): unknown[] => (has(node, 'children') ? [node.children ?? []].flat() : [])
export const propsOf = (node: unknown): unknown => (has(node, 'props') ? node.props : undefined)
const optional = (v: unknown, type: 'string' | 'boolean' | 'number') => v === undefined || typeof v === type
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string')

function isSeg(v: unknown): v is Seg {
  return has(v, 't') && typeof v.t === 'string' && (['c', 'sh', 'bg', 'tab'] as const).every(k => optional(has(v, k) ? v[k] : undefined, 'string')) && (['b', 's', 'i', 'dim', 'one', 'spin'] as const).every(k => optional(has(v, k) ? v[k] : undefined, 'boolean'))
}

function isRowSpec(v: unknown): v is RowSpec {
  return has(v, 'id') && typeof v.id === 'string' && has(v, 'left') && Array.isArray(v.left) && v.left.every(isSeg) && has(v, 'right') && Array.isArray(v.right) && v.right.every(isSeg)
}

function isBar(v: unknown): v is NonNullable<RowsProps['bar']> {
  return has(v, 'pos') && typeof v.pos === 'number' && has(v, 'size') && typeof v.size === 'number' && has(v, 'thumb') && typeof v.thumb === 'string' && has(v, 'track') && typeof v.track === 'string'
}

function isPreview(v: unknown): v is NonNullable<RowsProps['preview']> {
  const segments = has(v, 'segments') ? v.segments : undefined
  return (
    has(v, 'text') && typeof v.text === 'string' && has(v, 'path') && typeof v.path === 'string' && has(v, 'startLine') && typeof v.startLine === 'number' && has(v, 'markdown') && typeof v.markdown === 'boolean' &&
    (segments === undefined || (Array.isArray(segments) && segments.every(g => has(g, 'title') && typeof g.title === 'string' && has(g, 'source') && typeof g.source === 'string'))) &&
    optional(has(v, 'titleColor') ? v.titleColor : undefined, 'string') && optional(has(v, 'rows') ? v.rows : undefined, 'number')
  )
}

export function isRowsProps(v: unknown): v is RowsProps {
  if (!has(v, 'rows') || !Array.isArray(v.rows) || !v.rows.every(isRowSpec)) return false
  if (!has(v, 'active') || typeof v.active !== 'string' || !has(v, 'activeBg') || typeof v.activeBg !== 'string' || !has(v, 'hoverBg') || typeof v.hoverBg !== 'string') return false
  if (!has(v, 'tones') || typeof v.tones !== 'object' || v.tones === null || !Object.values(v.tones).every(t => has(t, 'bright') && isStrings(t.bright) && has(t, 'dim') && isStrings(t.dim))) return false
  const spinner = has(v, 'spinner') ? v.spinner : undefined
  const bar = has(v, 'bar') ? v.bar : undefined
  const preview = has(v, 'preview') ? v.preview : undefined
  return (spinner === undefined || isStrings(spinner)) && optional(has(v, 'pointer') ? v.pointer : undefined, 'boolean') && (bar === undefined || isBar(bar)) && (preview === undefined || isPreview(preview))
}

export function rowsProps(props: unknown): RowsProps {
  if (!isRowsProps(props)) throw new Error(`not rows props: ${JSON.stringify(props)?.slice(0, 300)}`)
  return props
}

const firstClient = (tree: unknown): unknown => propsOf(propsOf(kids(tree).find(c => has(c, 'type') && c.type === 'Client')))
export const treeRows = (tree: unknown): RowsProps => rowsProps(firstClient(tree))

export const PNG_1PX = atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')

export const GUARD_WORLD = (root: string): World => ({
  os: 'linux', env: { HOME: '/home/k' }, cwd: root, top: root,
  dirs: { [root]: [['secret', 'dir'], ['src', 'dir'], ['notes.md', 'file']], [`${root}/secret`]: [['key.ts', 'file']], [`${root}/src`]: [['a.ts', 'file']], '/home/k/other': [['out.md', 'file']] },
  status: '## main\0', numstat: '',
})

export const WORK_WORLD = (a: string, b: string, os: World['os'] = 'linux'): World => ({
  os, env: os === 'win32' ? { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\k' } : { HOME: '/home/k' }, cwd: a, top: a,
  dirs: { [a]: [['src', 'dir'], ['a.ts', 'file']], [`${a}/src`]: [['x.ts', 'file']], [b]: [['b.ts', 'file'], ['c.ts', 'file'], ['d.ts', 'file'], ['e.ts', 'file']] },
  status: '## main\0', numstat: '', tops: { [a]: a, [b]: b },
})

export const hostTool = (input: { tool: string; [field: string]: unknown }) => input as unknown as Parameters<Engine['tool']['call']>[0]

export async function workSession($: Engine, on: On, w: World, ran: Ran) {
  const clock = world(on, w, ran)
  on('command.run', async (_$, e, next) => {
    if (e.command !== 'cd') return next(e)
    ran.push(['cd', e.args])
    w.cwd = e.args
    return {}
  })
  const ui = await mountPane($, clock, w.cwd, 'terminal')
  const root = async () => treeRows(await ui.drawn()).rows[0]?.id ?? ''
  const reads = async (dir: string) => {
    for (const f of ['b.ts', 'c.ts', 'd.ts', 'e.ts']) await $.tool.call({ tool: 'Read', file_path: `${dir}/${f}` })
    await clock.advance(1000)
    await clock.settle()
  }
  const edits = async (dir: string) => {
    for (const f of ['b.ts', 'c.ts']) await $.tool.call({ tool: 'Edit', file_path: `${dir}/${f}`, old_string: 'a', new_string: 'b' })
    await clock.advance(1000)
    await clock.settle()
  }
  return { clock, ui, root, reads, edits }
}
