#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { join } from 'node:path'
import { audit } from './audit.js'

const usage = 'Usage: opencartguard (--demo | URL --config variants.json) [--out reports] [--json]'
try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { config: { type: 'string' }, out: { type: 'string' },
      demo: { type: 'boolean' }, json: { type: 'boolean' }, help: { type: 'boolean' } }
  })
  if (values.help) {
    console.log(usage)
  } else {
    if (values.demo ? positionals.length || values.config :
        positionals.length !== 1 || !values.config || !/^https?:\/\//i.test(positionals[0]))
      throw new Error(usage)
    const url = values.demo ? new URL('./examples/store.html', import.meta.url).href : positionals[0]
    const path = values.demo ? new URL('./examples/variants.json', import.meta.url) : values.config
    const config = JSON.parse(await readFile(path, 'utf8'))
    const rows = await audit(url, config, { output: values.out })
    const data = JSON.stringify(rows, null, 2)
    if (values.out) await writeFile(join(values.out, 'report.json'), data + '\n')
    if (values.json) console.log(data)
    else for (const row of rows) {
      console.log(row.width + 'px', row.expected.click, row.issues.length ?
        'FAIL ' + row.issues.join(', ') + ' ' + JSON.stringify(row) : 'PASS')
    }
    if (rows.some(row => row.issues.length)) process.exitCode = 1
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
