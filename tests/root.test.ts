import { expect, test } from 'claude-code/testing'
import { pinnedRoot } from '../hooks/root'
import { settings } from '../hooks/state'
import { useDrives } from '../hooks/tree'

test('pinned root: empty means no pin, ~ expands to home, an absolute path stands with its trailing slash dropped, and a relative path is refused', () => {
  settings.pinnedRoot = ''
  expect(pinnedRoot('/Users/me')).toBe('')
  settings.pinnedRoot = '~/projects'
  expect(pinnedRoot('/Users/me')).toBe('/Users/me/projects')
  expect(pinnedRoot('')).toBe('')
  settings.pinnedRoot = '~'
  expect(pinnedRoot('/Users/me')).toBe('/Users/me')
  expect(pinnedRoot('')).toBe('')
  settings.pinnedRoot = '~alice/dir'
  expect(pinnedRoot('/Users/me')).toBe('')
  settings.pinnedRoot = '/srv/code/'
  expect(pinnedRoot('/Users/me')).toBe('/srv/code')
  settings.pinnedRoot = '..'
  expect(pinnedRoot('/Users/me')).toBe('')
  settings.pinnedRoot = 'projects/app'
  expect(pinnedRoot('/Users/me')).toBe('')
  try {
    useDrives(true)
    settings.pinnedRoot = '~\\projects'
    expect(pinnedRoot('C:/Users/me')).toBe('C:/Users/me/projects')
    expect(pinnedRoot('')).toBe('')
    settings.pinnedRoot = 'c:\\srv\\code\\'
    expect(pinnedRoot('C:/Users/me')).toBe('C:/srv/code')
    settings.pinnedRoot = 'C:\\'
    expect(pinnedRoot('C:/Users/me')).toBe('C:/')
    settings.pinnedRoot = 'C:rel'
    expect(pinnedRoot('C:/Users/me')).toBe('')
  } finally {
    useDrives(false)
    settings.pinnedRoot = ''
  }
})
