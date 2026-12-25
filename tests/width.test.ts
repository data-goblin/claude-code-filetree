import { expect, test } from 'claude-code/testing'
import { cellWidth, cutCells } from '../hooks/width'

test('cellWidth counts terminal cells: wide characters take two, combining marks none', () => {
  expect(cellWidth('README.md')).toBe(9)
  expect(cellWidth('日本語 と ASCII.md')).toBe(18)
  expect(cellWidth('한국어.md')).toBe(9)
  expect(cellWidth('한국어'.normalize('NFD'))).toBe(6)
  expect(cellWidth('ＡＢＣ')).toBe(6)
  expect(cellWidth('ﾊﾝｶｸ')).toBe(4)
  expect(cellWidth('ﾃﾞｰﾀ')).toBe(4)
  expect(cellWidth('が'.normalize('NFD'))).toBe(2)
  expect(cellWidth('é'.normalize('NFD'))).toBe(1)
  expect(cellWidth('हिन्दी')).toBe(5)
  expect(cellWidth('䷀')).toBe(2)
  expect(cellWidth('🚀.md')).toBe(5)
  expect(cellWidth('👩‍💻')).toBe(2)
  expect(cellWidth('🇯🇵')).toBe(2)
  expect(cellWidth('⚠️')).toBe(2)
  expect(cellWidth('1️⃣')).toBe(2)
})

test('cutCells keeps a name that fits and cuts a longer one to the cells given, never inside a character', () => {
  expect(cutCells('README.md', 9)).toBe('README.md')
  expect(cutCells('README.md', 8)).toBe('README.…')
  expect(cutCells('日本語', 6)).toBe('日本語')
  expect(cutCells('日本語', 5)).toBe('日本…')
  expect(cutCells('日本語', 4)).toBe('日…')
  expect(cutCells('🚀🚀🚀', 4)).toBe('🚀…')
  expect(cutCells('がが'.normalize('NFD'), 3)).toBe('が'.normalize('NFD') + '…')
  expect(cutCells('ﾃﾞｰﾀ', 3)).toBe('ﾃﾞ…')
})
