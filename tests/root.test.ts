import { expect, test } from 'claude-code/testing'
import { pinnedRoot } from '../hooks/root'
import { settings } from '../hooks/state'

test('pinned root: empty means no pin, ~ expands to home, a relative path resolves from the cwd, and an absolute one stands with its trailing slash dropped', () => {
  settings.pinnedRoot = ''
  expect(pinnedRoot('/work/app', '/Users/me')).toBe('')
  settings.pinnedRoot = '~/projects'
  expect(pinnedRoot('/work/app', '/Users/me')).toBe('/Users/me/projects')
  settings.pinnedRoot = '..'
  expect(pinnedRoot('/work/app', '/Users/me')).toBe('/work')
  settings.pinnedRoot = '/srv/code/'
  expect(pinnedRoot('/work/app', '/Users/me')).toBe('/srv/code')
  settings.pinnedRoot = ''
})
