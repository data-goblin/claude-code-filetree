import { expect, test } from 'claude-code/testing'
import { stamp } from '../hooks/tree'
import { type World, type Ran, envs, world, mountPane, paneProps, texts, has, propsOf, treeRows, GUARD_WORLD, WORK_WORLD, workSession } from './world'

test('a tree at a drive root keeps the first character of deleted files and untracked folders', { timeoutMs: 20_000 }, async ($, on) => {
  const root = 'C:/'
  const ran: Ran = []
  const clock = world(on, { os: 'win32', env: { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\me' }, cwd: root, top: root, status: '## main\0 D gone.ts\0?? new/\0', numstat: '', dirs: { [root]: [['new', 'dir']] } }, ran)
  const pane = await mountPane($, clock, root, 'terminal')
  expect(ran.find(a => a.includes('ls-files') && a.includes('-o'))?.at(-1)).toBe('new')
  expect(treeRows(await pane.drawn()).rows.find(r => r.id === 'C:/gone.ts')?.left.some(s => s.t === 'gone.ts')).toBe(true)
  await pane.unmount()
})

test('Windows: backslash paths shimmer, open hands the path to PowerShell as data, no find, sh or cmd', { timeoutMs: 20_000 }, async ($, on) => {
  const ran: Ran = []
  const root = 'C:/Users/k/proj'
  const clock = world(on, {
    os: 'win32', env: { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\k' }, cwd: 'C:\\Users\\k\\proj', top: root,
    dirs: { [root]: [['src', 'dir'], ['README.md', 'file'], ['a&calc&%USERNAME%.txt', 'file']], [`${root}/src`]: [['a.ts', 'file']] },
    status: '## main\0 M src/a.ts\0', numstat: '1\t0\tsrc/a.ts\0',
  }, ran)
  await $.session.start({ cwd: 'C:\\Users\\k\\proj', surface: 'terminal', isInteractive: true })
  await clock.settle()
  const ui = await $.ui.mount({ plugin: 'filetree', surface: 'terminal', component: 'Pane', requestId: 'filetree', props: paneProps(60) })
  await clock.settle()
  expect(await texts(ui)).toContain('README.md')
  await $.tool.call({ tool: 'Edit', file_path: 'C:\\Users\\k\\proj\\src\\a.ts', old_string: 'a', new_string: 'b' })
  await clock.settle()
  const shown = await texts(ui)
  expect(shown).toContain('a.ts')
  expect(shown).toContain('+1')
  await $.tool.call({ tool: 'Bash', command: 'echo x >> src/a.ts' })
  await clock.settle()
  await ui.post({ press: `${root}/a&calc&%USERNAME%.txt` }, { in: 'rows' })
  await ui.post({ press: `${root}/a&calc&%USERNAME%.txt` }, { in: 'rows' })
  await clock.settle()
  expect(ran.find(a => a[0] === 'powershell')?.at(-1)).toContain('UseShellExecute = $true')
  expect(envs.at(-1)).toEqual({ PANE_OPEN_TARGET: 'C:\\Users\\k\\proj\\a&calc&%USERNAME%.txt' })
  expect(ran.some(a => ['find', 'sh', 'uname', 'setsid', 'touch', 'cmd'].includes(a[0] ?? ''))).toBe(false)
  await ui.unmount()
})

test('WSL uses Linux scans and xdg-open even with a Windows OS variable', { timeoutMs: 20_000 }, async ($, on) => {
  const ran: Ran = []
  const root = '/home/k/scratch'
  const clock = world(on, { os: 'wsl', env: { OS: 'Windows_NT', HOME: '/home/k' }, cwd: root, top: '', dirs: { [root]: [['a\\b.txt', 'file'], ['c.txt', 'file']] }, status: '', numstat: '' }, ran)
  const ui = await mountPane($, clock, root, 'terminal')
  expect(await texts(ui)).toContain('a\\\\b.txt')
  await $.tool.call({ tool: 'Bash', command: 'echo hi > c.txt' })
  await clock.settle()
  const find = ran.find(a => a[0] === 'find')
  expect(find).toContain('-newermt')
  expect(ran.some(a => a[0] === 'touch')).toBe(false)
  await ui.post({ press: `${root}/c.txt` }, { in: 'rows' })
  await ui.post({ press: `${root}/c.txt` }, { in: 'rows' })
  await clock.settle()
  const opener = ran.find(a => a[0] === 'sh' && a[2]?.includes('setsid -f -w'))
  expect(opener?.[2]).toContain('</dev/null >/dev/null 2>&1')
  expect(opener?.at(-1)).toBe(`${root}/c.txt`)
  expect(ran.some(a => a[0] === 'uname')).toBe(false)
  await ui.unmount()
})

test('size column on Windows sums file sizes with fs.list instead of du', { timeoutMs: 20_000, options: { column: 'size' } }, async ($, on) => {
  const ran: Ran = []
  const root = 'C:/Users/k/proj'
  const clock = world(on, {
    os: 'win32', env: { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\k' }, cwd: root, top: '',
    dirs: { [root]: [['src', 'dir']], [`${root}/src`]: [['a.ts', 'file'], ['b.ts', 'file'], ['lib', 'dir']], [`${root}/src/lib`]: [['c.ts', 'file']] },
    status: '', numstat: '',
  }, ran)
  const ui = await mountPane($, clock, root, 'terminal')
  expect(await texts(ui)).toContain('3 B ')
  expect(ran.some(a => a[0] === 'du')).toBe(false)
  await ui.unmount()
})

test('on Windows a folder size does not walk into linked folders, like du', { timeoutMs: 20_000, options: { column: 'size' } }, async ($, on) => {
  const ran: Ran = []
  const root = 'C:/Users/k/proj'
  const clock = world(on, {
    os: 'win32', env: { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\k' }, cwd: root, top: '',
    dirs: { [root]: [['src', 'dir']], [`${root}/src`]: [['a.ts', 'file'], ['b.ts', 'file'], ['back', 'dir']], [`${root}/src/back`]: [['x', 'file'], ['y', 'file'], ['z', 'file'], ['w', 'file']] },
    links: ['/Users/k/proj/src/back'],
    status: '', numstat: '',
  }, ran)
  const ui = await mountPane($, clock, root, 'terminal')
  const shown = await texts(ui)
  expect(shown).toContain('2 B ')
  expect(shown).not.toContain('6 B ')
  await ui.unmount()
})

test('Windows z jump: zoxide backslash paths are normalised, a parent-only fragment does not match, and Enter re-roots inside the drive', { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
  const root = 'C:/Users/k/proj'
  const clock = world(on, {
    os: 'win32', env: { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\k' }, cwd: 'C:\\Users\\k\\proj', top: '',
    dirs: { [root]: [['README.md', 'file']], [`${root}/hooks`]: [['a.ts', 'file']] },
    status: '', numstat: '',
    stdout: { 'zoxide query --list': '  9.0 C:\\Users\\k\\proj\\hooks\n  3.0 C:\\Users\\k\\other\\\n' },
  }, [])
  await $.session.start({ cwd: 'C:\\Users\\k\\proj', surface: 'terminal', isInteractive: true })
  await clock.settle()
  const ui = await $.ui.mount({ plugin: 'filetree', surface: 'terminal', component: 'Pane', requestId: 'filetree', props: paneProps(60) })
  await clock.settle()
  const ids = async () => treeRows(await ui.drawn()).rows.map(r => r.id)
  await ui.post({ key: 'z' }, { in: 'rows' })
  for (const k of 'users') await ui.post({ key: k }, { in: 'rows' })
  await clock.settle()
  expect(await ids()).toEqual([''])
  for (let k = 0; k < 5; k++) await ui.post({ key: 'backspace' }, { in: 'rows' })
  for (const k of 'oth') await ui.post({ key: k }, { in: 'rows' })
  await clock.settle()
  expect(await ids()).toEqual(['C:/Users/k/other'])
  for (let k = 0; k < 3; k++) await ui.post({ key: 'backspace' }, { in: 'rows' })
  for (const k of 'hoo') await ui.post({ key: k }, { in: 'rows' })
  await clock.settle()
  expect(await ids()).toEqual([`${root}/hooks`])
  await ui.post({ key: 'return' }, { in: 'rows' })
  await clock.settle()
  expect(await ids()).toEqual([`${root}/hooks/a.ts`])
  await ui.unmount()
})

test('on Windows outside a repo a Bash write gives a folder whose date scan gave up fresh tries', { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
  const root = 'C:/Users/k/proj'
  const clock = world(on, {
    os: 'win32', env: { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\k' }, cwd: root, top: '', status: '', numstat: '',
    dirs: { [root]: [['src', 'dir']], [`${root}/src`]: [['a.ts', 'file']] },
    mtimes: { [`/Users/k/proj/src/a.ts`]: 1_700_000_600_000 },
    listFails: { '/Users/k/proj/src': 3 },
  }, [])
  const ui = await mountPane($, clock, root, 'terminal')
  await clock.advance(1_000)
  await clock.settle()
  const date = async () => treeRows(await ui.drawn()).rows.find(r => r.id === `${root}/src`)?.right.map(x => x.t).join('')
  expect(await date()).not.toContain(stamp(1_700_000_600_000))
  await $.tool.call({ tool: 'Bash', command: 'echo x > src/a.ts' })
  await clock.advance(1_000)
  await clock.settle()
  expect(await date()).toContain(stamp(1_700_000_600_000))
  await ui.unmount()
})

test('Pinned root: symlink resolves to realPath, deleted pin falls back to cwd with one toast, and edits in cwd repo skip the outside warning', { timeoutMs: 20_000, options: { glyphs: 'plain', root: '/home/k/link' } }, async ($, on) => {
  const a = '/home/k/a', b = '/home/k/b', link = '/home/k/link'
  const w = WORK_WORLD(b, a)
  w.dirs[a] = [['src', 'dir'], ['a.ts', 'file']]
  w.real = { [link]: a }
  const ran: Ran = []
  const clock = world(on, w, ran)
  on('session.end', (_$, e) => ({ sessionId: e.sessionId }))
  const ui = await mountPane($, clock, b, 'terminal')
  expect(treeRows(await ui.drawn()).rows[0]?.id.replace(/^[A-Za-z]:/, '')).toBe(`${a}/src`)
  await $.tool.call({ tool: 'Edit', file_path: `${b}/b.ts`, old_string: 'a', new_string: 'b' })
  await clock.settle()
  expect(ran.some(r => r[0] === 'toast' && (r[1] ?? '').includes('wrote outside'))).toBe(false)
  delete w.real[link]
  await $.session.end({ reason: 'clear', sessionId: 'test-session', resume: { id: 'test-session' } })
  await clock.advance(10)
  await clock.settle()
  expect(treeRows(await ui.drawn()).rows[0]?.id).toBe(`${b}/src`)
  expect(ran.filter(r => r[0] === 'toast' && (r[1] ?? '').includes('is not a folder'))).toHaveLength(1)
  await ui.unmount()
})

test('Follow work on Windows: edits under another drive-letter repo count as work and move Claude there', { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
  const a = 'C:/Users/k/a', b = 'C:/Users/k/b'
  const ran: Ran = []
  const { ui, edits } = await workSession($, on, WORK_WORLD(a, b, 'win32'), ran)
  await edits(b)
  expect(ran).toContainEqual(['cd', b])
  await ui.unmount()
})

const WORKTREE_WORLD = (a: string, wt: string, b: string): World => {
  const w = WORK_WORLD(a, b)
  w.dirs[wt] = [['b.ts', 'file'], ['c.ts', 'file']]
  w.tops = { [a]: a, [wt]: wt, [b]: b }
  w.commons = { [a]: `${a}/.git`, [wt]: `${a}/.git` }
  return w
}

test('a symlinked folder in a checkout uses its real prefix for Git status and line counts', { timeoutMs: 20_000 }, async ($, on) => {
  const a = '/filetree-checkouts/a'
  const w = WORK_WORLD(a, '/filetree-checkouts/b')
  w.cwd = `${a}/alias`
  w.real = { [w.cwd]: `${a}/src` }
  w.dirs[w.cwd] = [['x.ts', 'file']]
  w.copies = { [a]: a }
  w.status = '## main\0 M src/x.ts\0'
  w.numstat = '7\t2\tsrc/x.ts\0'
  const { ui } = await workSession($, on, w, [])
  expect(treeRows(await ui.drawn()).rows.find(row => row.id === `${w.cwd}/x.ts`)?.right.map(seg => seg.t).join('')).toContain('+7')
  await ui.unmount()
})

test('Follow work uses the main checkout for linked edits, preserves nested Git paths and falls back outside the session repo', { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
  const a = '/filetree-checkouts/a', wt = '/filetree-checkouts/a-feature', b = '/filetree-checkouts/b'
  const w = WORKTREE_WORLD(a, wt, b)
  w.cwd = `${a}/src`
  w.status = '## main\0 M src/x.ts\0'
  w.numstat = '7\t2\tsrc/x.ts\0'
  w.real = {}
  w.dirs[`${a}/.git`] = []
  w.copies = { [a]: a, [wt]: a, [b]: null }
  const ran: Ran = []
  const { ui, root, edits, clock } = await workSession($, on, w, ran)
  expect(treeRows(await ui.drawn()).rows.find(row => row.id === `${w.cwd}/x.ts`)?.right.map(seg => seg.t).join('')).toContain('+7')
  await edits(wt)
  expect(ran.filter(r => r.includes('--show-prefix') || r.includes('--git-common-dir'))).toEqual([])
  expect(ran.some(r => r[0] === 'cd')).toBe(false)
  expect(await root()).toBe(`${a}/src/x.ts`)
  await clock.advance(200_000)
  await edits(b)
  expect(ran).toContainEqual(['list-worktrees', b])
  expect(ran.some(r => r.includes('--git-common-dir') && r[3] === b)).toBe(true)
  expect(ran).toContainEqual(['cd', b])
  await ui.unmount()
})

test('Follow work: two edits in a linked worktree of the current repo never move Claude there', { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
  const a = '/home/k/a', wt = '/home/k/a-feature', b = '/home/k/b'
  const ran: Ran = []
  const { ui, root, edits } = await workSession($, on, WORKTREE_WORLD(a, wt, b), ran)
  await edits(wt)
  expect(ran.some(r => r[0] === 'cd')).toBe(false)
  expect(await root()).toBe(`${a}/src`)
  await ui.unmount()
})

test('Follow work on a git without --path-format: the echoed flag and a relative .git still tie a linked worktree to the current repo', { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
  const a = '/home/k/a', wt = '/home/k/a-feature', b = '/home/k/b'
  const w = WORKTREE_WORLD(a, wt, b)
  w.oldGit = true
  const ran: Ran = []
  const { ui, root, edits } = await workSession($, on, w, ran)
  await edits(wt)
  expect(ran.some(r => r[0] === 'cd')).toBe(false)
  expect(await root()).toBe(`${a}/src`)
  await ui.unmount()
})

test('Follow work on a git without --path-format: a main checkout whose .git is a symlink still ties its linked worktree to it', { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
  const a = '/home/k/a', wt = '/home/k/a-feature', b = '/home/k/b', store = '/home/k/store/a.git'
  const w = WORKTREE_WORLD(a, wt, b)
  w.oldGit = true
  w.real = { [`${a}/.git`]: store }
  w.dirs[store] = []
  w.commons = { [a]: store, [wt]: store }
  const ran: Ran = []
  const { ui, root, edits } = await workSession($, on, w, ran)
  await edits(wt)
  expect(ran.some(r => r[0] === 'cd')).toBe(false)
  expect(await root()).toBe(`${a}/src`)
  await ui.unmount()
})

test('Follow work on a git without --path-format: writes to ../notes.md from a worktree nested in its main checkout count for the current repo, so they never tip a move to a third repo', { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
  const m = '/home/k/m', wt = `${m}/.claude/worktrees/w`, b = '/home/k/b'
  const w = WORK_WORLD(wt, b)
  w.oldGit = true
  w.dirs[wt] = [['b.ts', 'file'], ['c.ts', 'file']]
  w.dirs[`${wt}/..`] = [['w', 'dir'], ['notes.md', 'file']]
  w.dirs[`${m}/.git`] = []
  w.tops = { [wt]: wt, [`${wt}/..`]: m, [b]: b }
  w.commons = { [wt]: `${m}/.git`, [`${wt}/..`]: `${m}/.git` }
  w.commonLines = { [`${wt}/..`]: '../../.git' }
  w.real = { [`${wt}/../../../.git`]: `${m}/.git` }
  const ran: Ran = []
  const { ui, edits } = await workSession($, on, w, ran)
  await edits(wt)
  for (let i = 0; i < 2; i++) await $.tool.call({ tool: 'Bash', command: 'touch ../notes.md' })
  await edits(b)
  await edits(b)
  expect(ran.some(r => r[0] === 'cd')).toBe(false)
  await ui.unmount()
})

test('Follow work: a worktree path reused for another repo is looked up again, so two edits there move Claude', { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
  const a = '/home/k/a', wt = '/home/k/a-feature', b = '/home/k/b'
  const w = WORKTREE_WORLD(a, wt, b)
  const ran: Ran = []
  const { ui, edits, clock } = await workSession($, on, w, ran)
  await edits(wt)
  expect(ran.some(r => r[0] === 'cd')).toBe(false)
  await clock.advance(200_000)
  w.commons = { ...w.commons, [wt]: `${b}/.git` }
  await edits(wt)
  expect(ran).toContainEqual(['cd', wt])
  await ui.unmount()
})

test('Follow work: writes in a linked worktree count for the current repo, so they never tip a move to a third repo', { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
  const a = '/home/k/a', wt = '/home/k/a-feature', b = '/home/k/b'
  const w = WORKTREE_WORLD(a, wt, b)
  w.dirs[a] = [['b.ts', 'file'], ['c.ts', 'file']]
  const ran: Ran = []
  const { ui, edits } = await workSession($, on, w, ran)
  await edits(a)
  await edits(wt)
  await edits(b)
  await edits(b)
  expect(ran.some(r => r[0] === 'cd')).toBe(false)
  await ui.unmount()
})

test('a guard holds through a symlink into a folder that does not exist yet, so Write cannot create files inside the guarded folder by an alias', { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
  const root = '/home/k/proj'
  const w = GUARD_WORLD(root)
  w.real = { '/home/k/alias': `${root}/secret` }
  const clock = world(on, w, [])
  on('tool.check', () => ({ decision: 'allow' }))
  const ui = await mountPane($, clock, root, 'terminal')
  await ui.post({ press: `${root}/secret` }, { in: 'rows' })
  await ui.post({ key: 'x' }, { in: 'rows' })
  await clock.settle()
  const write = (file_path: string) => $.tool.check({ tool: 'Write', input: { file_path, content: 'x' } })
  expect((await write('/home/k/alias/key.ts')).decision).toBe('deny')
  expect((await write('/home/k/alias/new/deeper/file.txt')).decision).toBe('deny')
  expect((await write('/home/k/other/new/file.txt')).decision).toBe('allow')
  await ui.unmount()
})

test('symlinks show an arrow, and the footer says where they lead: inside, outside the tree, broken or circular, on the terminal and the desktop', { timeoutMs: 20_000 }, async ($, on) => {
  const root = '/home/k/proj'
  const clock = world(on, {
    os: 'linux', env: { HOME: '/home/k' }, cwd: root, top: root, status: '## main\0', numstat: '',
    dirs: { [root]: [['gone.ts', 'file'], ['in.ts', 'file'], ['loop', 'file'], ['out.ts', 'file'], ['x.ts', 'file']] },
    links: [`${root}/in.ts`, `${root}/out.ts`, `${root}/gone.ts`, `${root}/loop`],
    linkTo: { [`${root}/in.ts`]: `${root}/x.ts`, [`${root}/out.ts`]: '/etc/hosts', [`${root}/gone.ts`]: '' },
    loops: [`${root}/loop`],
    stdout: { [`readlink -- ${root}/gone.ts`]: 'missing.ts\n', [`readlink -- ${root}/loop`]: 'loop\n' },
  }, [])
  const ui = await mountPane($, clock, root, 'terminal', 80)
  await ui.drawn()
  await clock.settle()
  const rows = treeRows(await ui.drawn()).rows
  const arrow = (name: string) => rows.find(r => r.id === `${root}/${name}`)?.left.find(s => s.t === ' →')
  expect(arrow('x.ts')).toBeUndefined()
  for (const name of ['in.ts', 'out.ts', 'gone.ts', 'loop']) expect(arrow(name)).toBeDefined()
  const footer = async (name: string) => {
    await ui.post({ press: `${root}/${name}` }, { in: 'rows' })
    await clock.advance(1000)
    await clock.settle()
    return JSON.stringify(await ui.drawn())
  }
  expect(await footer('in.ts')).toContain('in.ts → ~/proj/x.ts"')
  expect(await footer('out.ts')).toContain('out.ts → /etc/hosts (outside the tree)')
  expect(await footer('gone.ts')).toContain('gone.ts → missing.ts (broken: target missing)')
  expect(await footer('loop')).toContain('loop → loop (circular link)')
  const desktop = await $.ui.mount({ plugin: 'filetree', surface: 'desktop', component: 'Pane', requestId: 'filetree', props: paneProps(80) })
  await clock.settle()
  const drawn = JSON.stringify(await desktop.drawn())
  expect(drawn.match(/"children":\[" → "\]/g)?.length).toBe(4)
  expect(drawn).toContain('loop → loop (circular link)')
  await desktop.unmount()
  await ui.unmount()
})

for (const [how, os, command, moves] of [
  ['a relative path with a slash', 'linux', 'touch ../b/b.ts && rm ../b/c.ts', true],
  ['an absolute path', 'linux', 'cp a.ts /home/k/b/d.ts && mv /home/k/b/d.ts /home/k/b/e.ts', true],
  ['a home path', 'linux', 'tee ~/b/b.ts < a.ts; rm ~/b/c.ts', true],
  ['a drive-letter path with backslashes', 'win32', 'rm C:\\Users\\k\\b\\b.ts; rm C:\\Users\\k\\b\\c.ts', true],
  ['a drive-letter path with forward slashes', 'win32', 'rm C:/Users/k/b/b.ts; rm C:/Users/k/b/c.ts', true],
  ['flags, bare words and URLs only', 'linux', 'curl https://x.test/b/b.ts -o out && touch b c', false],
] as const) {
  test(`Follow work reads shell commands: two writes through ${how} ${moves ? 'move Claude to that repo' : 'leave Claude where it is'}`, { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
    const home = os === 'win32' ? 'C:/Users/k' : '/home/k'
    const a = `${home}/a`, b = `${home}/b`
    const ran: Ran = []
    const w = WORK_WORLD(a, b, os)
    w.tops = { ...w.tops, [`${a}/../b`]: b }
    const { ui, clock } = await workSession($, on, w, ran)
    for (let i = 0; i < 2; i++) await $.tool.call({ tool: 'Bash', command })
    await clock.advance(1000)
    await clock.settle()
    expect(ran.some(r => r[0] === 'cd' && r[1] === b)).toBe(moves)
    await ui.unmount()
  })
}

for (const [read, isReadOnly] of [
  ['grep -rn install ../b/b.ts', undefined],
  ['cat ../b/b.ts >/dev/null', undefined],
  ['git -C ../b stash list && cat ../b/b.ts', undefined],
  ["rg '=>' ../b/b.ts", true],
  ["sed -n '1,5p' ../b/b.ts >/dev/null", true],
  ['LC_ALL=C grep -rn install ../b/b.ts', undefined],
  ['git -C ../b config --get user.name >/dev/null', undefined],
  ["sed --sandbox -n '/run sed --in-place/p' ../b/b.ts", undefined],
] as const) {
  test(`Follow work never moves Claude on a shell command that only reads another repo, and still does on writes there: ${read}`, { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
    const a = '/home/k/a', b = '/home/k/b'
    const ran: Ran = []
    const w = WORK_WORLD(a, b)
    w.tops = { ...w.tops, [`${a}/../b`]: b }
    w.tool = e => ({ result: { stdout: '', stderr: '' }, ...(has(e, 'command') && e.command === read ? { isReadOnly } : {}) })
    const { ui, clock } = await workSession($, on, w, ran)
    const twice = async (command: string) => {
      for (let i = 0; i < 2; i++) await $.tool.call({ tool: 'Bash', command })
      await clock.advance(1000)
      await clock.settle()
      return ran.some(r => r[0] === 'cd' && r[1] === b)
    }
    expect(await twice(read)).toBe(false)
    expect(await twice('touch ../b/b.ts')).toBe(true)
    await ui.unmount()
  })
}

for (const write of [
  'echo "$(touch ../b/b.ts)"',
  'cat <(touch ../b/b.ts)',
  "sed --in-place 's|a|b|' ../b/b.ts >/dev/null",
  "sed -Ei 's|a|b|' ../b/b.ts",
  "sed -ni 's|a|b|' ../b/b.ts",
  "sed -n -i.bak 's|a|b|' ../b/b.ts",
  "sed 'w ../b/b.ts' ../b/c.ts >/dev/null",
  'awk \'BEGIN { system("touch ../b/b.ts") }\' ../b/c.ts >/dev/null',
  'rg --pre ../b/x.sh a ../b/b.ts >/dev/null',
  'fd -Hx touch . ../b',
  'tree -o ../b/b.ts ../b >/dev/null',
  '../b/cat ../b/b.ts >/dev/null',
  'LD_PRELOAD=../b/x.so cat ../b/b.ts >/dev/null',
  'git -C ../b config user.name x >/dev/null',
  'git -c core.fsmonitor=../b/x.sh -C ../b status >/dev/null',
  'git -C ../b diff --output=../b/b.ts >/dev/null',
  'git -C ../b diff --textconv -- b.ts >/dev/null',
  'git -C ../b branch --unset-upstream && cat ../b/b.ts >/dev/null',
]) {
  test(`Follow work still moves Claude on a write that looks like a read: ${write}`, { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
    const a = '/home/k/a', b = '/home/k/b'
    const ran: Ran = []
    const w = WORK_WORLD(a, b)
    w.tops = { ...w.tops, [`${a}/../b`]: b }
    const { ui, clock } = await workSession($, on, w, ran)
    for (let i = 0; i < 2; i++) await $.tool.call({ tool: 'Bash', command: write })
    await clock.advance(1000)
    await clock.settle()
    expect(ran.some(r => r[0] === 'cd' && r[1] === b)).toBe(true)
    await ui.unmount()
  })
}

for (const [os, a, tmp] of [['linux', '/home/k/a', '/tmp/x/repo'], ['darwin', '/Users/k/a', '/var/folders/ab/T/repo'], ['win32', 'C:/Users/k/a', 'C:/Users/k/AppData/Local/Temp/repo'], ['win32', 'C:/Users/k/a', 'C:/Windows/Temp/repo']] as const) {
  test(`Follow work skips the temp folder ${tmp} on ${os}: two edits there never move the session`, { timeoutMs: 20_000, options: { glyphs: 'plain' } }, async ($, on) => {
    const ran: Ran = []
    const w = WORK_WORLD(a, tmp, os)
    if (os === 'darwin') w.env = { HOME: '/Users/k' }
    const other = `${a}-other`
    w.dirs[other] = [['b.ts', 'file'], ['c.ts', 'file']]
    w.tops = { ...w.tops, [other]: other }
    const { ui, edits } = await workSession($, on, w, ran)
    await edits(tmp)
    expect(ran.some(r => r[0] === 'cd')).toBe(false)
    await edits(other)
    expect(ran).toContainEqual(['cd', other])
    await ui.unmount()
  })
}

test('terminal colors follow the custom theme base, including edits under the same name (#110)', { timeoutMs: 20_000 }, async ($, on) => {
  const root = 'C:/work'
  const dir = '/My Settings/themes'
  const file = `${dir}/sample.json`
  const files: Record<string, string> = {}
  const mtimes = { [file]: 1 }
  const clock = world(on, { os: 'win32', env: { OS: 'Windows_NT', USERPROFILE: 'C:\\Users\\me', CLAUDE_CONFIG_DIR: 'C:\\My Settings\\' }, cwd: root, top: '', status: '', numstat: '', dirs: { [root]: [['src', 'dir']], [dir]: [['sample.json', 'file']] }, files, mtimes }, [])
  on('config.list', () => ({ value: [{ key: 'theme', label: 'Theme', kind: 'choice', value: 'custom:sample', provider: { plugin: 'engine', tier: 'core' }, isLocked: false }] }))
  await $.session.start({ cwd: root, surface: 'terminal', isInteractive: true })
  await clock.settle()
  const pane = await $.ui.mount({ plugin: 'filetree', surface: 'terminal', component: 'Pane', requestId: 'filetree', props: paneProps(60) })
  for (const [content, selection, ground] of [
    [undefined, 238],
    ['{', 238],
    ['{"base":"light"}', 252],
    ['{"base":"dark"}', 238],
    ['{"base":"light-daltonized"}', 251],
    ['{"base":"dark-daltonized"}', 238],
    ['{"base":"light-ansi"}', 248],
    ['{', 248, 'ansi256(255)'],
    [undefined, 248, 'ansi256(255)'],
    ['{}', 238],
    ['{"base":"light"}', 252],
    ['{"base":null}', 238],
    ['{"base":"light"}', 252],
    ['{"base":"dark-ansi"}', 238],
    [undefined, 238],
  ] as const) {
    if (content === undefined) delete files[file]
    else files[file] = content
    mtimes[file] = (mtimes[file] ?? 0) + 1
    await pane.redraw(paneProps(60))
    await clock.settle()
    const drawn = await pane.drawn()
    const box = propsOf(drawn)
    expect(has(box, 'backgroundColor') ? box.backgroundColor : undefined).toBe(ground)
    expect(treeRows(drawn).activeBg).toBe(`ansi256(${selection})`)
    expect(JSON.stringify(drawn)).toContain(`"backgroundColor":"ansi256(${selection === 238 ? 236 : 254})"`)
  }
  await pane.unmount()
})
