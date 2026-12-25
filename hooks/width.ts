const WIDE = /[\u1100-\u115F\u2E80-\u303E\u3041-\uA4CF\uA960-\uA97F\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE6F\uFF01-\uFF60\uFFE0-\uFFE6\u{16FE0}-\u{18DFF}\u{1AFF0}-\u{1B2FF}\u{20000}-\u{3FFFD}]/u
const ZERO = /[\p{Mn}\p{Me}\p{Cf}\u1160-\u11FF\uD7B0-\uD7FF]/u
const EMOJI = /^(?:\p{Emoji_Presentation}|[\p{Extended_Pictographic}0-9#*]\uFE0F)/u
const ASCII = /^[\x20-\x7E]*$/

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

function widthOf(grapheme: string): number {
  if (EMOJI.test(grapheme)) return 2
  let cells = 0
  for (const ch of grapheme) cells += ZERO.test(ch) ? 0 : WIDE.test(ch) ? 2 : 1
  return cells
}

export function cellWidth(text: string): number {
  if (ASCII.test(text)) return text.length
  let cells = 0
  for (const { segment } of graphemes.segment(text)) cells += widthOf(segment)
  return cells
}

export function cutCells(text: string, cols: number): string {
  if (cellWidth(text) <= cols) return text
  let out = ''
  let cells = 0
  for (const { segment } of graphemes.segment(text)) {
    cells += widthOf(segment)
    if (cells > cols - 1) break
    out += segment
  }
  return `${out}…`
}
