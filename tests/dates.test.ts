import { expect, test } from 'claude-code/testing'
import { stamp, ageWords } from '../hooks/tree'

const afternoon = new Date(2026, 10, 4, 15, 40).getTime()
const morning = new Date(2026, 10, 4, 0, 5).getTime()

test('the date column follows the format and clock settings: year-month-day on a 24h clock by default, day-month and month-day leave out the year, 12h writes AM and PM padded so the column lines up', () => {
  expect(stamp(afternoon)).toBe('2026-11-04 15:40')
  expect(stamp(0)).toBe('')
  expect(stamp(afternoon, 'day-month')).toBe('04-11 15:40')
  expect(stamp(afternoon, 'month-day')).toBe('11-04 15:40')
  expect(stamp(afternoon, 'day-month', '12h')).toBe('04-11  3:40 PM')
  expect(stamp(morning, 'year-month-day', '12h')).toBe('2026-11-04 12:05 AM')
})

const at = new Date(2026, 10, 30, 14, 0, 0).getTime()
const ago = (ms: number) => ageWords(at - ms, at)
const MIN = 60_000
const HOUR = 3_600_000
const DAY = 86_400_000

test('ageWords reads in words: just now, seconds, minutes and hours, with singular units', () => {
  expect(ago(0)).toBe('just now')
  expect(ago(4_000)).toBe('just now')
  expect(ago(5_000)).toBe('5 seconds ago')
  expect(ago(59_000)).toBe('59 seconds ago')
  expect(ago(MIN)).toBe('1 minute ago')
  expect(ago(12 * MIN)).toBe('12 minutes ago')
  expect(ago(59 * MIN)).toBe('59 minutes ago')
  expect(ago(HOUR)).toBe('1 hour ago')
  expect(ago(3 * HOUR)).toBe('3 hours ago')
  expect(ago(13 * HOUR + 30 * MIN)).toBe('13 hours ago')
})

test('ageWords says yesterday for the calendar day before today, not for 24 hours ago, and keeps hours for a recent file from just before midnight', () => {
  const justAfterMidnight = new Date(2026, 10, 30, 0, 30).getTime()
  expect(ageWords(new Date(2026, 10, 29, 23, 50).getTime(), justAfterMidnight)).toBe('40 minutes ago')
  expect(ageWords(new Date(2026, 10, 29, 22, 0).getTime(), justAfterMidnight)).toBe('2 hours ago')
  expect(ageWords(new Date(2026, 10, 29, 9, 0).getTime(), at)).toBe('yesterday')
  expect(ageWords(new Date(2026, 10, 29, 23, 59).getTime(), at)).toBe('yesterday')
  expect(ageWords(new Date(2026, 10, 28, 23, 59).getTime(), at)).toBe('2 days ago')
})

test('ageWords counts days, weeks and months, and writes the exact date and time from 90 days on', () => {
  expect(ago(2 * DAY + HOUR)).toBe('2 days ago')
  expect(ago(6 * DAY)).toBe('6 days ago')
  expect(ago(7 * DAY)).toBe('1 week ago')
  expect(ago(15 * DAY)).toBe('2 weeks ago')
  expect(ago(29 * DAY)).toBe('4 weeks ago')
  expect(ago(30 * DAY)).toBe('1 month ago')
  expect(ago(59 * DAY)).toBe('1 month ago')
  expect(ago(60 * DAY)).toBe('2 months ago')
  expect(ago(89 * DAY)).toBe('2 months ago')
  expect(ago(100 * DAY)).toBe(stamp(at - 100 * DAY))
  expect(ageWords(at - 200 * DAY, at, 'EXACT')).toBe('EXACT')
})

test('ageWords leaves the exact time for a time in the future past a minute of clock skew, and writes nothing for no time', () => {
  expect(ageWords(at + 30_000, at)).toBe('just now')
  expect(ageWords(at + 5 * MIN, at, 'EXACT')).toBe('EXACT')
  expect(ageWords(0, at)).toBe('')
})
