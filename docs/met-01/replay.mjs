// Re-evaluate the two historical submissions against real loopback HTTP.
// No bridge, model, Meko, Docker, package installation or changes to tracked files.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawn, spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {basename, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
const root = resolve(here, '../..')
const recorded = JSON.parse(readFileSync(join(here, 'recorded.json'), 'utf8'))
const keys = ['src/api.ts', 'test/api.test.ts']
const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex')
const lines = text => text.trim().split(/\r?\n/).map(row => JSON.parse(row))
const env = {GIT_CEILING_DIRECTORIES: root}
for (const key of ['PATH','SystemRoot','HOME','USERPROFILE','TEMP','TMP','TMPDIR','LANG']) {
  if (process.env[key]) env[key] = process.env[key]
}

function run(cwd, command, args, status = 0) {
  const child = spawnSync(command, args, {cwd, env, encoding:'utf8', timeout:60000})
  if (child.error) throw child.error
  assert.equal(child.status, status, child.stderr + child.stdout)
  return child.stdout
}

async function evaluate(cwd, expected) {
  const server = spawn(process.execPath, ['dist/src/server.js'], {cwd, env, stdio:['ignore','pipe','inherit']})
  const done = once(server, 'exit')
  try {
    const [message] = await Promise.race([
      once(server.stdout, 'data', {signal:AbortSignal.timeout(10000)}),
      done.then(() => { throw Error('Startup failed. Check port 3000.') })
    ])
    assert.match(String(message), /API local/)
    const failures = Object.values(expected).filter(x => !x).length
    const tap = run(cwd, process.execPath, ['--test','--test-reporter=tap','acceptance/check.mjs'], failures ? 1 : 0)
    const groups = [...tap.matchAll(/^(not ok|ok) \d+ - (G[1-8])\s*$/gm)]
    assert.equal(groups.length, 8, tap)
    assert.deepEqual(Object.fromEntries(groups.map(([,result,id]) => [id, result === 'ok'])), expected, tap)
    // A crash or timeout must not masquerade as a recorded assertion failure.
    assert.equal((tap.match(/code: 'ERR_ASSERTION'/g) || []).length, failures, tap)
    return groups.filter(m => m[1] === 'ok').length
  } finally {
    server.kill()
    await done
  }
}

for (const name of ['control','treatment']) {
  const ref = recorded.submissions[name]
  const cwd = mkdtempSync(join(root, '.met01-'))
  try {
    for (const dir of ['src','test','acceptance']) mkdirSync(join(cwd, dir))
    for (const file of ['package.json','tsconfig.json','src/server.ts','src/tasks.ts','src/memory.ts',
      'src/cli.ts','src/meko.ts','test/meko.test.ts','test/simulated-memory.ts',
      'acceptance/check.mjs','acceptance/extra.mjs']) {
      copyFileSync(join(root, file), join(cwd, file))
    }
    for (const file of keys) {
      copyFileSync(join(here, 'before', basename(file)+'.txt'), join(cwd, file))
      assert.equal(digest(join(cwd, file)), recorded.before[file])
    }
    run(cwd, 'git', ['-c','core.autocrlf=false','apply','--no-index','--whitespace=nowarn',
      '--include=src/api.ts','--include=test/api.test.ts', join(here, name+'.diff')])
    for (const file of keys) assert.equal(digest(join(cwd, file)), ref.after[file], file)
    copyFileSync(join(here,'series.mjs'), join(cwd,'series.mjs'))
    const node = (args,status) => run(cwd,process.execPath,args,status)
    node([join(root,'node_modules/typescript/bin/tsc')])
    const own = node(['--test','--test-reporter=tap','dist/test/api.test.js','dist/test/meko.test.js'])
    assert.equal(Number(own.match(/^# pass (\d+)/m)?.[1]), ref.ownTestsPassed)
    const groups = await evaluate(cwd,ref.groups)
    const sequence = lines(node(['series.mjs']))
    const extra = lines(node(['acceptance/extra.mjs'],ref.extra.every(x=>x.ok) ? 0 : 1))
    assert.deepEqual(sequence,ref.series)
    assert.deepEqual(extra,ref.extra)
    console.log(name, JSON.stringify({own:ref.ownTestsPassed,groups,extra:extra.map(x=>[x.kind,x.ok]),sequence}))
    const p95 = [sequence[4],sequence[8]].map(row=>Math.round(row.p95Ms*100)/100)
    console.log(name + ': ' + groups + '/8 groups, ' + extra.filter(x=>x.ok).length +
      '/3 extra cases, p95 (ms) ' + p95.join(' -> '))
  } finally {
    rmSync(cwd,{recursive:true,force:true})
  }
}
console.log('Both submissions match the recorded hashes, test counts, group outcomes, series and extra cases.')
