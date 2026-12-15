import type { ClientModule, RenderElement } from 'claude-code'

export type Seg = { t: string; c?: string; b?: boolean; s?: boolean; i?: boolean; sh?: string; dim?: boolean; one?: boolean; spin?: boolean; bg?: string; tab?: string }
export type RowSpec = { id: string; left: Seg[]; right: Seg[]; on?: true }
export type RowsProps = {
  rows: RowSpec[]
  active: string
  activeBg: string
  hoverBg: string
  tones: Record<string, { bright: string[]; dim: string[] }>
  spinner?: string[]
  pointer?: boolean
  bar?: { pos: number; size: number; thumb: string; track: string }
  preview?: { text: string; path: string; startLine: number; markdown: boolean; segments?: { title: string; source: string }[]; titleColor?: string; rows?: number }
}
type Local = { hover: number; phase: number; drag: boolean }
type Ref = { stop?: () => void; unpoint?: () => void }

const IDLE: Local = { hover: -1, phase: 0, drag: false }
const refs = new WeakMap<object, Ref>()
const TICK_MS = 90
const TREE_BUDGET = 70_000
const MAX_ROWS = 1_500
const FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']

function shimmer(i: number, phase: number, len: number, palette: string[]): string {
  const band = ((phase * 1.6) % (len + 8)) - 4
  const d = Math.abs(i - band)
  return palette[d < 0.8 ? 3 : d < 1.8 ? 2 : d < 2.8 ? 1 : 0] ?? palette[0] ?? '#f97316'
}

const Rows: ClientModule<RowsProps, Local> = (props, surface) => {
  const { Box, Text } = surface.elements
  const state = surface.state ?? IDLE
  const ref = refs.get(surface) ?? {}
  refs.set(surface, ref)
  let visible = props.rows.length
  const paused = ('isWindowFocused' in surface && surface.isWindowFocused === false) || ('isMotionReduced' in surface && surface.isMotionReduced === true)
  const lit = !paused && props.rows.some(r => r.left.some(s => s.sh || s.spin) || r.right.some(s => s.sh || s.spin))
  if (lit && !ref.stop) {
    ref.stop = surface.every(TICK_MS, () => {
      const cur = surface.state ?? IDLE
      surface.setState({ ...cur, phase: cur.phase + 1 })
    })
  } else if (!lit && ref.stop) {
    ref.stop()
    ref.stop = undefined
  }
  if (props.pointer === false) {
    ref.unpoint?.()
    ref.unpoint = undefined
  } else ref.unpoint = surface.onPointer(e => {
    const cur = surface.state ?? IDLE
    if (props.preview && (e.type === 'enter' || e.type === 'leave')) surface.post({ over: e.type === 'enter' })
    const span = Math.max(1, (props.preview?.rows ?? props.rows.length) - 1)
    const onBar = Boolean(props.bar) && e.x >= surface.columns - 1
    if (props.bar && (cur.drag || (onBar && e.type === 'down' && (e.button ?? 'left') === 'left'))) {
      if (e.type === 'up' || e.type === 'leave') {
        surface.setState({ ...cur, drag: false })
        return
      }
      if (e.type === 'down' || e.type === 'move') {
        if (!cur.drag) surface.setState({ ...cur, drag: true, hover: -1 })
        surface.post({ scrollTo: Math.max(0, Math.min(1, e.y / span)) })
        return
      }
    }
    if (e.type === 'leave' || e.y < 0 || e.y >= visible) {
      if (cur.hover !== -1) surface.setState({ ...cur, hover: -1 })
      return
    }
    if (e.type === 'move' && !e.button && cur.hover !== e.y) surface.setState({ ...cur, hover: e.y })
    const row = props.rows[e.y]
    if (e.type === 'down' && e.button === 'right' && row?.id) {
      surface.post({ copy: row.id, shift: Boolean(e.shift) })
      return
    }
    if (e.type !== 'down' || (e.button ?? 'left') !== 'left' || !row) return
    let x = 0
    for (const seg of row.left) {
      const w = [...seg.t].length
      if (seg.tab && e.x >= x && e.x < x + w) {
        surface.post({ tab: seg.tab })
        return
      }
      x += w
    }
    if (row.id) surface.post({ press: row.id, ctrl: Boolean(e.ctrl), alt: Boolean(e.alt), shift: Boolean(e.shift) })
  })
  surface.onKey(e => surface.post({ key: e.key, ctrl: Boolean(e.ctrl), shift: Boolean(e.shift) }))
  if (props.preview) {
    const { Markdown, Code, Box: Column, Text: Title } = surface.elements
    const p = props.preview
    if (p.segments) {
      return (
        <Column flexDirection="column">
          {p.segments.map((g, i) => (
            <Column key={`seg-${i}`} flexDirection="column">
              {g.title ? <Title bold color={p.titleColor || undefined}>{g.title}</Title> : null}
              {g.source ? <Code source={g.source} path={g.title || p.path} format="diff" wrap="truncate-end" /> : null}
            </Column>
          ))}
        </Column>
      )
    }
    const body = p.markdown ? <Markdown text={p.text} /> : <Code source={p.text} path={p.path} startLine={p.startLine} wrap="truncate-end" />
    if (!p.rows) return body
    const bar = props.bar
    return (
      <Column flexDirection="row" height={p.rows} overflow="hidden">
        <Column flexGrow={1} flexShrink={1} flexDirection="column" overflow="hidden">
          <Column flexShrink={0} flexDirection="column">
            {body}
          </Column>
        </Column>
        {bar ? (
          <Column flexDirection="column" flexShrink={0}>
            {Array.from({ length: p.rows }, (_, i) => {
              const on = i >= bar.pos && i < bar.pos + bar.size
              return <Title key={`bar-${i}`} color={(on ? bar.thumb : bar.track) || undefined} dimColor={!on && !bar.track}>{on ? '┃' : '│'}</Title>
            })}
          </Column>
        ) : null}
      </Column>
    )
  }
  const frames = props.spinner?.length ? props.spinner : FRAMES
  const draw = (s: Seg) => {
    if (s.spin) {
      return (
        <Text color={s.c} bold={s.b}>
          {s.t + (frames[state.phase % frames.length] ?? '')}
        </Text>
      )
    }
    const palette = s.sh ? (s.dim ? props.tones[s.sh]?.dim : props.tones[s.sh]?.bright) : undefined
    if (!palette) {
      return (
        <Text color={s.c || undefined} dimColor={s.c === ''} backgroundColor={s.bg} bold={s.b} strikethrough={s.s} italic={s.i}>
          {s.t}
        </Text>
      )
    }
    if (s.one) {
      return (
        <Text color={shimmer(-1, state.phase, s.t.length, palette)}>
          {s.t}
        </Text>
      )
    }
    const chars = [...s.t]
    return (
      <Text bold={s.b}>
        {chars.map((ch, i) => (
          <Text key={`ch-${i}`} color={shimmer(i, state.phase, chars.length, palette)}>{ch}</Text>
        ))}
      </Text>
    )
  }
  const rowEl = (r: RowSpec, i: number) => (
    <Box
      flexDirection="row"
      height={1}
      overflow="hidden"
      backgroundColor={r.id && (r.on || r.id === props.active) ? props.activeBg : r.id && i === state.hover ? props.hoverBg || undefined : undefined}
    >
      <Box flexShrink={1} overflow="hidden">
        {r.left.map(draw)}
      </Box>
      <Box flexGrow={1} />
      {r.right.map(draw)}
      {props.bar && (
        <Text color={(i >= props.bar.pos && i < props.bar.pos + props.bar.size ? props.bar.thumb : props.bar.track) || undefined} dimColor={!props.bar.track && !(i >= props.bar.pos && i < props.bar.pos + props.bar.size)}>
          {i >= props.bar.pos && i < props.bar.pos + props.bar.size ? '┃' : '│'}
        </Text>
      )}
    </Box>
  )
  const drawn: RenderElement[] = []
  let size = 0
  for (const [i, spec] of props.rows.entries()) {
    const el = rowEl(spec, i)
    let cost = 1_000
    try {
      cost = JSON.stringify(el).length
    } catch {}
    if (size + cost > TREE_BUDGET || drawn.length >= MAX_ROWS) {
      visible = i
      drawn.push(<Text dimColor>{`  … ${props.rows.length - i} more rows, collapse folders or use search`}</Text>)
      break
    }
    size += cost
    drawn.push(el)
  }
  return <Box flexDirection="column">{drawn}</Box>
}

export default Rows
