// Run a Python file inside the open Blender through the MCP for Blender addon (127.0.0.1:9876).
// usage: node send.mjs <script.py> [wide|tall]
import net from 'node:net'
import { resolve, dirname } from 'node:path'

const file = resolve(process.argv[2]).replaceAll('\\', '/')
const code = `exec(compile(open(r"${file}", encoding="utf-8").read(), r"${file}", "exec"), {"__name__": "__main__", "__file__": r"${file}", "VARIANT": "${process.argv[3] || "wide"}"})`
const sock = net.connect(9876, '127.0.0.1', () => sock.write(JSON.stringify({ type: 'execute_code', params: { code } })))
let buf = ''
sock.on('data', (d) => {
  buf += d
  try {
    const j = JSON.parse(buf)
    const out = j.result?.result ?? j.message ?? JSON.stringify(j)
    console.log(j.status, String(out).split('\n').filter((l) => /ROOM_|Error|Traceback|line \d+/.test(l)).join('\n') || String(out).slice(0, 600))
    sock.end()
    process.exitCode = j.status === 'success' ? 0 : 1
  } catch { /* the reply is not all here yet */ }
})
sock.on('error', (e) => { console.log('bridge error', e.message); process.exitCode = 1 })
setTimeout(() => { console.log('timeout', dirname(file)); process.exit(1) }, 540000).unref()
