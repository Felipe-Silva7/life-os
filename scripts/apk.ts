/**
 * Baixa o APK montado pelo GitHub Actions, assina aqui e deixa em "Life OS.apk". Uso: npm run apk [id da execução]
 * A chave fica em ~/LifeOS-chave e nunca sai deste computador. Sem ela não dá para atualizar o app já instalado: guarde uma cópia.
 */
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, globSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

const run = (cmd: string, args: string[]) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim()
const root = join(import.meta.dirname, '..')
const dir = join(homedir(), 'LifeOS-chave')
const store = join(dir, 'lifeos.p12')
const pass = join(dir, 'senha.txt')

const jar = globSync('.gradle/caches/modules-2/files-2.1/com.android.tools.build/apksig/*/*/apksig-*.jar', { cwd: homedir() }).filter((f) => !f.includes('sources')).sort().at(-1)
if (!jar) throw new Error('Não achei o assinador do Android (apksig) no cache do Gradle.')

if (!existsSync(store)) {
  mkdirSync(dir, { recursive: true })
  if (!existsSync(pass)) writeFileSync(pass, randomBytes(24).toString('hex'), { mode: 0o600 })
  run('keytool', ['-genkeypair', '-storetype', 'PKCS12', '-keystore', store, '-storepass:file', pass, '-alias', 'lifeos', '-keyalg', 'RSA', '-keysize', '3072', '-validity', '18250', '-dname', 'CN=Life OS'])
  console.log(`Chave criada em ${dir}. Guarde uma cópia dessa pasta.`)
}

// Só montagens enviadas direto à main deste repositório: a de um pull request pode ter código que ninguém revisou, e não deve ganhar a assinatura do app.
const id = process.argv[2] ?? run('gh', ['run', 'list', '--workflow', 'android.yml', '--branch', 'main', '--event', 'push', '--status', 'success', '--limit', '1', '--json', 'databaseId', '--jq', '.[0].databaseId'])
if (!/^\d+$/.test(id)) throw new Error('Nenhuma montagem concluída no GitHub Actions.')
const tmp = mkdtempSync(join(tmpdir(), 'lifeos-apk-'))
try {
  run('gh', ['run', 'download', id, '--name', 'apk', '--dir', tmp])
  const out = join(root, 'Life OS.apk')
  run('java', ['-cp', join(homedir(), jar), join(root, 'scripts', 'Assinar.java'), join(tmp, 'release', 'app-release-unsigned.apk'), out, store, pass])
  console.log(`Pronto: ${out} (${(statSync(out).size / 1e6).toFixed(1)} MB)`)
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
