export type FileNode = {
  id: string
  parent: string
  name: string
  kind: 'dir' | 'file' | 'link'
  hidden: boolean
  mtime: number
  size: number
  loaded: boolean
}

export type Branch = {
  head: string
  upstream: string
  ahead: number
  behind: number
}

export type Activity = {
  id: number
  kind: string
  label: string
  state: 'running' | 'done' | 'failed'
  detail: string
  at: number
  tone: string
  nerd: string
  plain: string
}

export type FileTree = {
  root: string
  nodes: FileNode[]
  expanded: string[]
  cursor: string
  selected: string
  query: string
  searchCase: boolean
  searchRegex: boolean
  searchContent: boolean
  searchScope: string
  sortCol: '' | 'name' | 'git' | 'metric'
  sortDir: 'desc' | 'asc'
  showHidden: boolean
  column: 'date' | 'size' | 'loc' | 'files'
  dirSizes: Record<string, number>
  git: Record<string, string>
  diff: Record<string, [number, number]>
  ignored: string[]
  untrackedDirs: string[]
  top: string
  prefix: string
  branch: Branch | null
  counts: Record<string, [number, number, number]>
  flash: string[]
  flashDim: string[]
  flashOn: boolean
  flashTones: Record<string, string>
  touched: string[]
  touchedOnly: boolean
  scroll: number | null
  preview: string
  previewTop: number
  split: boolean
}

export type Theme = {
  fg: string
  accent: string
  muted: string
  urgent: string
  selection: string
  bg: string
}

export type RootMode = 'cwd' | 'pinned' | 'hand'

export type RootState = {
  root: string
  mode: RootMode
  pin: string
  warned: string
}

declare module 'claude-code' {
  interface PluginState {
    filetree: {
      tree: FileTree
      root: RootState
      theme: Theme
      activity: Activity[]
      visits: Record<string, { n: number; at: number }>
    }
  }
}
