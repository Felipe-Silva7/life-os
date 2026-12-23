/** Desenvolvimento: API na 4747 (reinicia ao salvar) e Vite na 5173. */
import { spawn } from 'node:child_process'
const env = { ...process.env, LIFEOS_DEV: '1' }
const kids = [
  spawn(process.execPath, ['--watch', 'server/index.ts'], { stdio: 'inherit', env }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { stdio: 'inherit', env }),
]
const stop = () => { for (const k of kids) k.kill(); process.exit() }
process.on('SIGINT', stop)
for (const k of kids) k.on('exit', stop)
