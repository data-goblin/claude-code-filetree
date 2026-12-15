import { readFileSync, writeFileSync } from 'node:fs'

const source = (name: string) => readFileSync(`.claude-plugin/types/${name}/index.d.ts`, 'utf8').replaceAll('\r\n', '\n')
const engine = source('claude-code')
const tools = source('claude-code-tools')
const split = engine.indexOf("declare module 'claude-code/testing'")
if (split < 1) throw new Error('Missing testing declarations')

writeFileSync('types/engine/claude-code/index.d.ts', engine.slice(0, split).trimEnd() + '\n')
writeFileSync('types/engine/claude-code/modules.d.ts', engine.slice(split).trimEnd() + '\n')
writeFileSync('types/engine/claude-code-tools/index.d.ts', tools)
