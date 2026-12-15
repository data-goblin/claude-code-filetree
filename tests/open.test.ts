import { expect, test } from 'claude-code/testing'
import { herdrError, herdrOpenCommand, herdrPane, openCommand, openWithCommand, tmuxOpenCommand } from '../hooks/open'

test('empty editor commands are refused before opening a pane', () => {
  for (const empty of ['   ', '""']) {
    expect(() => tmuxOpenCommand(empty, '/a.ts')).toThrow()
    expect(() => herdrOpenCommand('herdr', empty, '/a.ts')).toThrow()
  }
})

test('the Windows opener preserves slashes and escapes in a URL', () => {
  const url = 'https://example.test/path?q=a%20b&next=%NAME%'
  expect(openCommand('win32', url).init.env?.PANE_OPEN_TARGET).toBe(url)
})

test('open with: words keep quotes whole, placeholders fill in, and the path goes last without {path}', () => {
  expect(openWithCommand('', '/a/b.md', '/a')).toBe(null)
  expect(openWithCommand('   ', '/a/b.md', '/a')).toBe(null)
  expect(openWithCommand('zed', '/w/A & B/b.md', '/w/A & B')).toEqual(['zed', '/w/A & B/b.md'])
  expect(openWithCommand('code -g {path}:1', '/a/b.md', '/a')).toEqual(['code', '-g', '/a/b.md:1'])
  expect(openWithCommand('code -g {path}:{line}', '/a/b.md', '/a', 7)).toEqual(['code', '-g', '/a/b.md:7'])
  expect(openWithCommand(`herdr plugin pane open --cwd {dir} --env "VIEW={path}" ''`, '/a/{dir}.md', '/a')).toEqual(['herdr', 'plugin', 'pane', 'open', '--cwd', '/a', '--env', 'VIEW=/a/{dir}.md', ''])
  expect(openWithCommand('open -a "Sublime Text" --cwd {dir}', '/a/b.md', '/a')).toEqual(['open', '-a', 'Sublime Text', '--cwd', '/a', '/a/b.md'])
})

test('malformed herdr replies fail and preserve the error message', () => {
  expect(() => herdrPane('{"id":"cli:pane:split","result":{"type":"ok"}}')).toThrow('herdr returned no pane id')
  expect(() => herdrPane('')).toThrow()
  expect(herdrError('{"error":{"code":"pane_not_found","message":"pane w1:p35 not found"},"id":"cli:pane:split"}\n')).toBe('pane w1:p35 not found')
  expect(herdrError('error: unexpected argument\nUsage: herdr pane split')).toBe('error: unexpected argument')
  expect(herdrError('')).toBe('')
})
