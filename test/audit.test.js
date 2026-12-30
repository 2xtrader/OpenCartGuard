import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { audit, validate } from '../audit.js'

const demo = new URL('../examples/store.html', import.meta.url).href
const config = JSON.parse(await readFile(new URL('../examples/variants.json', import.meta.url)))

test('rejects empty test plans and missing expectations', () => {
  for (const variants of [[], [null], [{ click: 'button' }]])
    assert.throws(() => validate({ ...config, variants }))
})

test('tracks size changes in both directions at both widths', async () => {
  const rows = await audit(demo, { ...config, variants: [...config.variants, config.variants[0]] })
  assert.deepEqual(rows.map(r => r.width), [390,390,390,1440,1440,1440])
  for (const row of rows) assert.deepEqual(row.issues, [])
})

test('reports stale values, mobile overflow and missing controls', async () => {
  const html = '<style>body{width:700px}</style><button id="large">50 ml</button>' +
    '<span id="price">₹499</span><img id="hero" src="20ml.svg">'
  const output = await mkdtemp(join(tmpdir(), 'ocg-'))
  const rows = await audit('data:text/html;charset=utf-8,' + encodeURIComponent(html),
    config, { timeout: 800, output })
  assert.deepEqual(rows.map(r => r.issues), [
    ['control'], ['price','image','overflow'], ['control'], ['price','image']
  ])
  for (const row of rows) assert.ok((await stat(join(output, row.screenshot))).size > 0)
})
