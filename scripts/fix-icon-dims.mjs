import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const DIR = 'src/assets/icons'
const files = readdirSync(DIR).filter((f) => f.endsWith('.ts'))
let fixedBoth = 0
let fixedPartial = 0
let skipped = 0

for (const f of files) {
  const p = join(DIR, f)
  const src = readFileSync(p, 'utf8')
  const m = src.match(/const icon: IconifyIcon = (\{[\s\S]*?\})\s*\nexport default/)
  if (!m) {
    console.log('SKIP (no match)', f)
    skipped++
    continue
  }
  // Object literal is plain JSON-ish data — eval is safe for these generated files.
  // eslint-disable-next-line no-eval
  const icon = eval(`(${m[1]})`)
  const hasW = typeof icon.width === 'number'
  const hasH = typeof icon.height === 'number'
  if (hasW && hasH) {
    skipped++
    continue
  }
  // All defective icons are 24-unit lineicons artwork (verified via rendered
  // bounds audit — content stays within ~2..23 units on both axes).
  icon.width = 24
  icon.height = 24
  const json = JSON.stringify(icon)
  const next = src.replace(m[1], json)
  writeFileSync(p, next)
  if (hasW || hasH) fixedPartial++
  else fixedBoth++
}
console.log({ fixedBoth, fixedPartial, skipped })
