import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openCommand } from '../hooks/open'
import { FONT_SCRIPT, NERD_PROBE } from '../hooks/term'

const dir = mkdtempSync(join(tmpdir(), 'filetree-'))
try {
  if (process.platform === 'win32') {
    const file = join(dir, 'A & B %USERNAME%.txt')
    const { argv, init } = openCommand('win32', file)
    const open = () => spawnSync(argv[0], argv.slice(1), { env: { ...process.env, ...init.env }, timeout: init.timeoutMs, encoding: 'utf8' })
    const missing = open()
    assert.ok(missing.status && missing.status > 0, 'a missing file must report failure')
    writeFileSync(file, 'test')
    const result = open()
    assert.equal(result.status, 0, result.stderr)
  } else {
    const font = execFileSync('sh', ['-c', FONT_SCRIPT, 'sh', NERD_PROBE], { encoding: 'utf8', timeout: 5000 })
    assert.match(font.trim(), /^(ok|stale|missing)$/)
    const mark = join(dir, 'start')
    const fresh = join(dir, 'new file')
    const since = Math.floor(Date.now() / 1000) - 60
    writeFileSync(mark, '')
    utimesSync(mark, since, since)
    writeFileSync(fresh, '')
    const newer = process.platform === 'darwin' ? ['-newer', mark] : ['-newermt', `@${since}.000`]
    const hits = execFileSync('find', ['-H', dir, '-xdev', '-type', 'f', ...newer, '-print0'], { encoding: 'utf8' })
    assert.equal(hits, `${fresh}\0`)
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
