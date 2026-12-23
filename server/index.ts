import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { App } from './app.ts'
import { DATA_DIR } from './db.ts'

const port = Number(process.env.LIFEOS_PORT ?? 4747)
const url = `http://localhost:${port}`
const wantsWindow = process.argv.includes('--open')

function openWindow() {
  if (process.platform !== 'win32') return console.log(`Abra ${url}`)
  const bases = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean) as string[]
  const chrome = bases.map((b) => join(b, 'Google', 'Chrome', 'Application', 'chrome.exe')).find(existsSync)
  // Chrome em modo app: janela própria, sem abas nem barra de endereço.
  const child = chrome ? spawn(chrome, [`--app=${url}`], { detached: true, stdio: 'ignore' }) : spawn('explorer.exe', [url], { detached: true, stdio: 'ignore' })
  child.on('error', () => console.log(`Abra ${url}`)).unref()
}

try {
  const app = new App({
    dataDir: DATA_DIR, webDir: join(import.meta.dirname, '..', 'dist'), port, lanPort: Number(process.env.LIFEOS_LAN_PORT ?? port + 1),
    devOrigins: process.env.LIFEOS_DEV ? ['localhost:5173'] : [],
  })
  await app.listen()
  setInterval(() => { try { app.runDailyBackup() } catch (e) { console.error('Backup diário falhou:', e) } }, 3_600_000).unref()
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(sig, () => { app.close(); process.exit(0) })
  console.log(`Life OS aberto em ${url}\nSeus dados: ${DATA_DIR}\nDeixe esta janela aberta enquanto usa.`)
  if (wantsWindow) openWindow()
} catch (e) {
  if ((e as NodeJS.ErrnoException).code !== 'EADDRINUSE') throw e
  const other = await fetch(`${url}/api/health`).then((r) => r.json()).catch(() => null) as { app?: string } | null
  if (other?.app !== 'life-os') {
    console.error(`A porta ${port} está ocupada por outro programa. Feche-o ou defina LIFEOS_PORT com outro número.`)
    process.exit(1)
  }
  console.log('O Life OS já estava aberto.')
  if (wantsWindow) openWindow()
  process.exit(0)
}
