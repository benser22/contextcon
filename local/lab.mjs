import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'

export const receipt = new URL('../.local/receipt.json', import.meta.url)
export const author = 'demo:contextcon'
export const decision = 'ADR-MET-01 v1. Synthetic metrics example. Count SSE traffic and errors. Exclude stream durations from ordinary latency percentiles.'

export async function lab(...args) {
  const {stdout} = await promisify(execFile)('docker',
    ['compose', '-p', 'contextcon-replay-v3', '-f', 'local/compose.yaml', 'exec', '-T', 'meko', ...args],
    {cwd:fileURLToPath(new URL('../',import.meta.url)), timeout:12000, windowsHide:true})
  return stdout.trim()
}

export async function cli(...args) {
  return JSON.parse(await lab('meko-cli', ...args, '--json'))
}
