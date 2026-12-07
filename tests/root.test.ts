import { expect, test } from 'claude-code/testing'
import { pinnedRoot } from '../hooks/root'
import { settings } from '../hooks/state'

test('pinned root: empty means no pin, ~ expands to home, an absolute path stands with its trailing slash dropped, and a relative path is refused', () => {
  settings.pinnedRoot = ''
  expect(pinnedRoot('/Users/me')).toBe('')
  settings.pinnedRoot = '~/projects'
  expect(pinnedRoot('/Users/me')).toBe('/Users/me/projects')
  settings.pinnedRoot = '~'
  expect(pinnedRoot('/Users/me')).toBe('/Users/me')
  settings.pinnedRoot = '/srv/code/'
  expect(pinnedRoot('/Users/me')).toBe('/srv/code')
  settings.pinnedRoot = '..'
  expect(pinnedRoot('/Users/me')).toBe('')
  settings.pinnedRoot = 'projects/app'
  expect(pinnedRoot('/Users/me')).toBe('')
  settings.pinnedRoot = ''
})
