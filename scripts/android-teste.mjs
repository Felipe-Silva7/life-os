/** Usa o app de verdade num Android (emulador), sem internet, e confere o que o usuário veria. Uso: node scripts/android-teste.mjs app-debug.apk */
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'

const PKG = 'com.lifeos.app'
const run = (...a) => execFileSync('adb', a, { encoding: 'buffer', maxBuffer: 64e6 })
const adb = (...a) => run(...a).toString().trim()
const sh = (cmd) => adb('shell', cmd)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync('telas', { recursive: true })
let shot = 0
const screen = async (name) => { await wait(2500); writeFileSync(`telas/${String(++shot).padStart(2, '0')}-${name}.png`, run('exec-out', 'screencap', '-p')) }
/** Quanto da tela mudou entre duas capturas (0 a 1). Só os pixels dizem o que a pessoa enxerga: um elemento pode existir na página e não ser desenhado. */
const pixels = () => run('exec-out', 'screencap')
const changed = (a, b) => { let n = 0; const from = a.length >> 4, total = a.length - from; for (let i = from; i < a.length; i += 40) if (a[i] !== b[i]) n++; return n / (total / 40) }
let failed = 0
const errors = []
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok   ' : 'FALHA'} ${name}${ok || extra === '' ? '' : `: ${JSON.stringify(extra)}`}`); if (!ok) failed++ }

let ws, seq = 0
const pending = new Map()
const cdp = (method, params = {}) => new Promise((ok, fail) => { const id = ++seq; pending.set(id, [ok, fail]); ws.send(JSON.stringify({ id, method, params })) })
async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const pid = sh(`pidof ${PKG}`)
      adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`)
      const page = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((p) => p.type === 'page' && p.url.includes('lifeos'))
      ws = new WebSocket(page.webSocketDebuggerUrl)
      await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail })
      ws.onmessage = ({ data }) => {
        const m = JSON.parse(data)
        if (m.id) { const [ok, fail] = pending.get(m.id); pending.delete(m.id); m.error ? fail(new Error(m.error.message)) : ok(m.result) }
        else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
        else if (m.method === 'Log.entryAdded' && m.params.entry.source === 'security') errors.push(m.params.entry.text.slice(0, 200))
        else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '))
      }
      await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Log.enable')
      await until(`!!document.querySelector('h1')`)
      return
    } catch { await wait(1000) }
  }
  throw new Error('o app não abriu')
}
const js = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression: `(async()=>{${expression.includes('return ') ? expression : `return (${expression})`}})()`, awaitPromise: true, returnByValue: true, userGesture: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
  return r.result.value
}
async function until(cond, ms = 10000) { for (const end = Date.now() + ms; Date.now() < end; await wait(150)) if (await js(cond).catch(() => false)) return true; return false }
const click = (text, sel = 'main button, main a') => js(`const b=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.textContent.trim()===${JSON.stringify(text)}); if(!b) throw new Error('não achei ${text}'); b.click(); return true`)
const nav = (label) => js(`const a=[...document.querySelectorAll('nav a')].filter(x=>x.offsetParent&&x.textContent.trim()===${JSON.stringify(label)})[0]; a.click(); return true`)
const sql = (q) => js(`const r=JSON.parse(LifeAndroid.sql(${JSON.stringify(q)},'[]')); if(r.error) throw new Error(r.error); return r.rows`)
/** Toque de verdade no meio do primeiro elemento desse tipo ou com esse texto. */
async function tap(what) {
  for (let i = 0; i < 8; i++, await wait(1000)) {
    sh('rm -f /sdcard/tela.xml; uiautomator dump /sdcard/tela.xml || true')
    const node = sh('cat /sdcard/tela.xml 2>/dev/null || true').match(/<node [^>]*>/g)?.find((n) => n.includes(`class="${what}"`) || [`text="${what.toLowerCase()}"`, `content-desc="${what.toLowerCase()}"`].some((x) => n.toLowerCase().includes(x)))
    const b = node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/)
    if (b) { sh(`input tap ${(+b[1] + +b[3]) >> 1} ${(+b[2] + +b[4]) >> 1}`); await wait(1500); return }
  }
  throw new Error(`não achei ${what} na tela`)
}
const back = async () => { sh('input keyevent 4'); await wait(600) }
const start = async () => { sh(`am start -W -n ${PKG}/.MainActivity`); await connect() }

try {
  adb('install', '-r', process.argv[2])
  sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`)
  sh('settings put secure show_ime_with_hard_keyboard 1')
  sh('cmd connectivity airplane-mode enable')
  await start()
  console.log('WebView', await js('navigator.userAgent.match(/Chrome.(\\d+)/)[1]'))
  await screen('hoje-vazio')

  // Escrever e tocar em Registrar, como a pessoa faria.
  const tall = await js('innerHeight')
  await tap('android.widget.EditText')
  await cdp('Input.insertText', { text: 'almoço 32,50, comprei tênis 300 em 3x, bebi 500ml de água e dormi 7h30' })
  await wait(1200)
  await screen('registro-com-teclado')
  const h = await js('innerHeight')
  check('o teclado abre e a tela encolhe para caber', sh('dumpsys input_method').includes('mInputShown=true') && h < tall - 150, { h, tall })
  check('o que está sendo escrito fica visível', await js(`const r=document.getElementById('captura').getBoundingClientRect(); return r.top>=0 && r.bottom<=innerHeight`))
  await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  await cdp('Input.dispatchKeyEvent', { type: 'char', text: '\r', key: 'Enter' })
  await wait(1000)
  check('a frase vira 4 lançamentos (almoço e 3 parcelas)', (await sql('SELECT * FROM transactions')).length === 4)
  check('valores em centavos', (await sql("SELECT amount_cents c FROM transactions WHERE description = 'Almoço'"))[0]?.c === 3250)
  check('água registrada', (await sql("SELECT value v FROM habit_entries"))[0]?.v === 0.5)
  await screen('hoje-registrado')

  sh(`am force-stop ${PKG}`)
  await start()
  check('os dados continuam depois de fechar o app à força', (await sql('SELECT * FROM transactions')).length === 4)
  check('e aparecem na tela', await until(`document.querySelector('main').textContent.includes('Almoço')`))

  // Botão voltar do Android.
  await nav('Dinheiro'); await until(`location.pathname==='/dinheiro'`)
  await screen('dinheiro')
  const before = pixels()
  await tap('Novo lançamento')
  check('formulário abre', await until(`!!document.querySelector('dialog[open]')`))
  await wait(1500)
  const seen = changed(before, pixels())
  check('e aparece na tela', seen > 0.2, seen)
  await screen('formulario')
  // Preencher com o teclado do Android, fechar o teclado com voltar e salvar.
  await tap('android.widget.EditText')
  sh('input text 25,90')
  await js(`document.querySelector('dialog input[placeholder^=Mercado]').focus(); return 1`)
  await cdp('Input.insertText', { text: 'Farmácia' })
  await screen('formulario-preenchido')
  if (sh('dumpsys input_method').includes('mInputShown=true')) await back()
  check('voltar com o teclado aberto não fecha o formulário', await js(`!!document.querySelector('dialog[open]')`))
  await tap('Salvar')
  check('lançamento salvo pelo formulário', (await sql("SELECT amount_cents c FROM transactions WHERE description = 'Farmácia'"))[0]?.c === 2590)
  await js(`[...document.querySelectorAll('button')].find(b=>b.textContent==='Desfazer').click(); return 1`)
  await wait(500)
  check('desfazer remove o lançamento', (await sql('SELECT * FROM transactions')).length === 4)

  // Sem toque (sem o redesenho forçado), só para medir; com animações desligadas e ligadas.
  const measure = async (label) => {
    const out = []
    for (let i = 0; i < 3; i++) {
      const a = pixels()
      await js(`document.querySelector('[aria-label="Novo lançamento"]').click(); return 1`); await wait(1200)
      const opened = changed(a, pixels())
      await js(`return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`); await wait(400)
      const raf = changed(a, pixels())
      await js(`history.length; lifeBack(); return 1`); await wait(1200)
      out.push([opened, raf, changed(a, pixels())].map((n) => n.toFixed(2)).join('/'))
    }
    console.log('MEDIDA', label, 'abrir/quadro extra/fechar:', out.join('  '))
  }
  await measure('sem animação')
  ws.close(); sh(`am force-stop ${PKG}`); sh('settings put global animator_duration_scale 1; settings put global transition_animation_scale 1; settings put global window_animation_scale 1')
  await start(); await nav('Dinheiro'); await wait(1500)
  await measure('com animação')
  sh('settings put global animator_duration_scale 0; settings put global transition_animation_scale 0; settings put global window_animation_scale 0')

  await tap('Novo lançamento')
  await back()
  check('voltar fecha só o formulário', await js(`!document.querySelector('dialog[open]') && location.pathname==='/dinheiro'`))
  await back()
  check('voltar de novo leva a Hoje', await js(`location.pathname==='/'`))
  for (const [l, n] of [['Corpo', 'corpo'], ['Mente', 'mente'], ['Garagem', 'garagem']]) { await nav(l); await wait(500); await screen(n) }
  await nav('Hoje'); await wait(400)
  await js(`document.querySelector('[aria-label="Ajustes"]').click()`)
  await until(`document.querySelector('main').textContent.includes('Enviar cópia')`)
  await screen('ajustes')

  // Foto.
  const photo = await js(`const c=document.createElement('canvas');c.width=c.height=40;c.getContext('2d').fillRect(0,0,40,40);const r=JSON.parse(LifeAndroid.saveImage(c.toDataURL('image/jpeg').split(',')[1]));const i=new Image();i.src=r.url;await i.decode();return {url:r.url,w:i.naturalWidth}`)
  check('foto guardada e exibida', photo.w === 40, photo)

  // Cópia manual: precisa chegar em Documentos, íntegra e com a foto.
  await click('Fazer cópia agora')
  await wait(1500)
  const files = sh('ls /sdcard/Documents/LifeOS').split('\n').filter(Boolean)
  check('uma única cópia do dia em Documentos', files.length === 1 && /^life-os-\d{4}-\d\d-\d\d( \(\d+\))?\.zip$/.test(files[0]), files)
  adb('pull', `/sdcard/Documents/LifeOS/${files[0]}`, '/tmp/copia.zip')
  execFileSync('unzip', ['-o', '-q', '/tmp/copia.zip', '-d', '/tmp/copia'])
  const db = new DatabaseSync('/tmp/copia/lifeos.db')
  check('a cópia é um banco íntegro com os dados', db.prepare('PRAGMA integrity_check').get().integrity_check === 'ok' && db.prepare('SELECT count(*) n FROM transactions').get().n === 4)
  check('a cópia traz a foto', execFileSync('ls', ['/tmp/copia/arquivos']).toString().trim() === photo.url.split('/').pop())
  db.close()

  // Restaurar de dentro do app.
  await sql('DELETE FROM transactions')
  await js(`document.querySelector('details').open=true`)
  await js(`setTimeout(()=>[...document.querySelectorAll('main button')].find(b=>b.textContent==='Restaurar').click(),50); return 1`)
  await screen('confirmar')
  await tap('Continuar')
  await wait(1500)
  check('restaurar cópia interna traz tudo de volta', (await sql('SELECT * FROM transactions')).length === 4)

  // Celular novo: apaga o app inteiro e restaura pelo arquivo.
  ws.close(); adb('uninstall', PKG); adb('install', process.argv[2]); sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`)
  check('a cópia em Documentos sobrevive à desinstalação', sh('ls /sdcard/Documents/LifeOS').includes(files[0]))
  await start()
  check('app reinstalado começa vazio', (await sql('SELECT * FROM transactions')).length === 0)
  await js(`document.querySelector('[aria-label="Ajustes"]').click()`)
  await until(`document.querySelector('main').textContent.includes('Restaurar de um arquivo')`)
  await click('Escolher'); await wait(2500)
  check('o seletor de arquivos abre', /documentsui/i.test(sh('dumpsys activity activities | grep -i ResumedActivity')))
  await screen('seletor-de-arquivos')
  await back()
  adb('push', '/tmp/copia.zip', '/data/local/tmp/copia.zip'); sh(`chmod 644 /data/local/tmp/copia.zip; run-as ${PKG} cp /data/local/tmp/copia.zip cache/restaurar`)
  sh(`am start -W -n ${PKG}/.MainActivity`); await wait(800)
  await js(`setTimeout(()=>lifeEvent('picked'),50); return 1`)
  await tap('Continuar')
  await wait(1500)
  check('restaurar do arquivo traz os lançamentos', (await sql('SELECT * FROM transactions')).length === 4)
  check('e as fotos', await js(`const i=new Image();i.src=${JSON.stringify(photo.url)};await i.decode();return i.naturalWidth===40`).catch(() => false))
  sh(`echo lixo > /data/local/tmp/ruim; run-as ${PKG} cp /data/local/tmp/ruim cache/restaurar`)
  await js(`setTimeout(()=>lifeEvent('picked'),50); return 1`)
  await tap('Continuar')
  check('arquivo errado é recusado com aviso', await until(`document.body.textContent.includes('não é uma cópia válida')`))
  check('sem perder nada', (await sql('SELECT * FROM transactions')).length === 4)

  // Backup .gz do Supabase pelo campo de arquivo.
  await js(`const d='COPY public.library (id, titulo, autor, status, created_at) FROM stdin;\\nabc\\tSapiens\\tHarari\\tlendo\\t2026-05-01 10:00:00+00\\n\\\\.\\n'; const gz=await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('gzip'))).blob(); const i=[...document.querySelectorAll('input[type=file]')].find(x=>x.accept.includes('.sql')); const t=new DataTransfer(); t.items.add(new File([gz],'b.gz')); i.files=t.files; i.dispatchEvent(new Event('change',{bubbles:true})); return 1`)
  check('importa o backup antigo do Supabase', await until(`document.querySelector('[role=status]')?.textContent.includes('1 livro')`))

  // Compartilhar.
  await click('Enviar cópia'); await wait(2000)
  check('a tela de compartilhar abre', /chooser|resolver/i.test(sh('dumpsys activity activities | grep -i ResumedActivity')))
  await screen('compartilhar')
  sh('rm -f /sdcard/tela.xml; uiautomator dump /sdcard/tela.xml || true')
  check('com o nome certo do arquivo', /life-os-\d{4}-\d\d-\d\d/.test(sh('cat /sdcard/tela.xml 2>/dev/null || true')))
  await back()
  sh(`am start -W -n ${PKG}/.MainActivity`)

  // Lembrete com o app fechado em segundo plano, e fim do descanso com a tela apagada.
  const [hh, mm] = sh('date +%H:%M').split(':').map(Number)
  const at = `${String((hh + Math.floor((mm + 2) / 60)) % 24).padStart(2, '0')}:${String((mm + 2) % 60).padStart(2, '0')}`
  await sql(`UPDATE habits SET reminder = '${at}' WHERE id = 'creatina'`)
  await js(`setTimeout(()=>location.reload(),20); return 1`); await wait(3000)
  await js(`LifeAndroid.rest(Date.now()+15000)`)
  sh('input keyevent 3'); sh('input keyevent 223')
  const notes = () => sh('dumpsys notification --noredact')
  const appears = async (text, s) => { for (let i = 0; i < s; i += 3) { if (notes().includes(text)) return true; await wait(3000) } return false }
  check('avisa o fim do descanso com a tela apagada', await appears('Fim do descanso', 40))
  check(`lembrete do hábito toca às ${at}`, await appears('Creatina', 150))
  sh('input keyevent 224'); sh('wm dismiss-keyguard')

  // Tema escuro do sistema.
  sh('cmd uimode night yes'); await wait(1500); ws.close(); await start(); await wait(800)
  check('acompanha o tema escuro', (await js(`getComputedStyle(document.documentElement).backgroundColor`)) === 'rgb(13, 20, 18)')
  await screen('ajustes-escuro')
  await nav('Dinheiro'); await wait(800); await screen('dinheiro-escuro')
  check('nenhum erro na interface', errors.length === 0, errors.slice(0, 5))
} catch (e) {
  check('roteiro completo', false, String(e?.stack ?? e))
  await screen('falha').catch(() => {})
}
const log = adb('logcat', '-d')
writeFileSync('telas/logcat.txt', log.split('\n').filter((l) => /LifeOS|lifeos|AndroidRuntime|chromium/.test(l)).slice(-400).join('\n'))
check('o app não caiu', !/FATAL EXCEPTION[\s\S]{0,300}com\.lifeos\.app/.test(log))
console.log(failed ? `${failed} falha(s)` : 'tudo certo')
process.exit(failed ? 1 : 0)
