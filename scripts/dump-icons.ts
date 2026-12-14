import { iconRegistry } from '../src/components/common/icon-registry'
import { writeFileSync } from 'node:fs'
const out: Record<string, unknown> = {}
for (const [k, v] of Object.entries(iconRegistry)) out[k] = v
writeFileSync('scripts/icons.json', JSON.stringify(out))
console.log('wrote', Object.keys(out).length, 'icons')
