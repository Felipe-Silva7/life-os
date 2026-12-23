import { useEffect, useState, type ReactNode } from 'react'
import { renderSVG } from 'uqr'
import { Download, Upload } from 'lucide-react'
import type { Settings, Table } from '../../shared/entities.ts'
import { plural } from '../../shared/numbers.ts'
import { phone } from '../phone.ts'
import { reload, request, saveSettings, toast, useLife } from '../store.ts'
import { FormSheet } from '../form.tsx'
import { openSheet } from '../sheets.tsx'
import { Button, cx, PageHead, Panel, Segmented } from '../ui.tsx'

interface Backup { name: string; size: number; date: string; when: string }
interface Report { counts: Partial<Record<Table, number>>; already: number; problems: string[]; lostImages: number }

const LABELS: Partial<Record<Table, [string, string]>> = {
  transactions: ['lançamento', 'lançamentos'], recurring: ['conta fixa', 'contas fixas'], goals: ['cofrinho', 'cofrinhos'], goal_moves: ['depósito ou resgate', 'depósitos e resgates'], habit_entries: ['marcação de hábito', 'marcações de hábito'],
  checkins: ['nota de diário', 'notas de diário'], activities: ['atividade', 'atividades'], workout_plans: ['ficha', 'fichas'], plan_exercises: ['exercício', 'exercícios'], workout_sessions: ['treino', 'treinos'], workout_sets: ['série', 'séries'],
  measurements: ['medida', 'medidas'], books: ['livro', 'livros'], reading_sessions: ['sessão de leitura', 'sessões de leitura'], quotes: ['destaque', 'destaques'], vehicles: ['veículo', 'veículos'], vehicle_logs: ['registro de veículo', 'registros de veículos'],
}
const fail = (e: unknown) => toast((e as Error).message, 'error')

export default function Setup() {
  const { settings, remote } = useLife()
  return (
    <>
      <PageHead title="Ajustes" />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="grid gap-5"><Goals settings={settings} /><Look /></div>
        {remote ? <Panel title="Backup e dados"><p className="text-soft">Backup, importação e pareamento ficam disponíveis no computador.</p></Panel> : <div className="grid gap-5"><Data /><Legacy />{!phone && <Phone />}</div>}
      </div>
    </>
  )
}

const RowItem = ({ title, children, action }: { title: string; children?: ReactNode; action: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"><div className="min-w-0 flex-1 basis-56"><p className="font-semibold">{title}</p>{children && <p className="text-soft">{children}</p>}</div>{action}</div>
)

function Goals({ settings: s }: { settings: Settings }) {
  const open = () => openSheet((close) => (
    <FormSheet title="Suas metas" onClose={close} initial={{ ...s }} fields={[
      { name: 'savings_target_cents', label: 'Guardar por mês', type: 'money', hint: 'Sai da conta de quanto dá para gastar por dia.' },
      { name: 'daily_pages', label: 'Ler por dia', type: 'number', suffix: 'páginas', integer: true, min: 1, required: true },
    ]} onSubmit={async (v) => ((await saveSettings({ savings_target_cents: (v.savings_target_cents as number) ?? 0, daily_pages: v.daily_pages as number })) ? true : undefined)} />
  ))
  return (
    <Panel title="Metas" action={<Button small variant="line" onClick={open}>Alterar</Button>}>
      <dl className="grid grid-cols-2 gap-4"><div><dt className="text-soft">Guardar por mês</dt><dd className="font-semibold">{s.savings_target_cents ? (s.savings_target_cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Não definido'}</dd></div><div><dt className="text-soft">Ler por dia</dt><dd className="font-semibold">{plural(s.daily_pages, 'página', 'páginas')}</dd></div></dl>
    </Panel>
  )
}

function Look() {
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>(() => { const t = localStorage.getItem('tema'); return t === 'light' || t === 'dark' ? t : 'auto' })
  const [perm, setPerm] = useState<NotificationPermission>(() => (phone ? phone.notifications() : 'Notification' in window ? Notification.permission : 'denied'))
  const ask = () => (phone ? phone.askNotifications(() => setPerm(phone!.notifications())) : void Notification.requestPermission().then(setPerm))
  const pick = (t: typeof theme) => {
    setTheme(t)
    if (t === 'auto') { localStorage.removeItem('tema'); delete document.documentElement.dataset.theme } else { localStorage.setItem('tema', t); document.documentElement.dataset.theme = t }
  }
  return (
    <Panel title="Neste aparelho">
      <div className="divide-y divide-line">
        <RowItem title="Aparência" action={<Segmented label="Aparência" value={theme} onChange={pick} options={[{ value: 'auto', label: 'Do sistema' }, { value: 'light', label: 'Clara' }, { value: 'dark', label: 'Escura' }]} />} />
        <RowItem title="Lembretes" action={perm === 'granted' ? <span className="text-soft">Ligados</span> : <Button small variant="line" disabled={perm === 'denied'} onClick={ask}>Ligar</Button>}>{phone ? (perm === 'denied' ? 'Bloqueados. Libere em Configurações do Android › Apps › Life OS › Notificações.' : 'Avisam no horário de cada hábito e no fim do descanso do treino, mesmo com o app fechado.') : perm === 'denied' ? 'Bloqueados neste navegador.' : 'Avisam no horário definido em cada hábito, enquanto o app estiver aberto.'}</RowItem>
      </div>
    </Panel>
  )
}

function Data() {
  const { settings, backupWarning } = useLife()
  const [info, setInfo] = useState<{ list: Backup[]; dir: string } | null>(null)
  const load = () => request<{ list: Backup[]; dir: string }>('GET', 'backups').then(setInfo).catch(fail)
  useEffect(() => { void load() }, [])
  const make = async () => {
    try { const r = await request<{ warning: string | null }>('POST', 'backups'); toast(r.warning ? 'Cópia feita, mas só dentro do app' : 'Cópia feita', r.warning ? 'error' : 'ok'); await Promise.all([load(), reload()]) } catch (e) { fail(e) }
  }
  const restore = async (b: Backup) => {
    if (!confirm(`Voltar tudo para como estava em ${new Date(b.when).toLocaleString('pt-BR')}?\n\nO estado de agora é guardado antes, então dá para desfazer.`)) return
    try { await request('POST', 'restore', { name: b.name }); await Promise.all([load(), reload()]); toast('Backup restaurado') } catch (e) { fail(e) }
  }
  const fromFile = () => phone!.pickBackup(() => {
    if (!confirm('Trocar os dados deste celular pelos do arquivo?\n\nO estado de agora é guardado antes, então dá para desfazer.')) return
    try { phone!.applyPicked(); void Promise.all([load(), reload()]).then(() => toast('Dados restaurados')) } catch (e) { fail(e) }
  })
  const share = () => { try { phone!.share() } catch (e) { fail(e) } }
  const folder = () => openSheet((close) => <FormSheet title="Cópia em outra pasta" onClose={close} initial={{ backup_dir: settings.backup_dir }} fields={[{ name: 'backup_dir', label: 'Caminho da pasta', type: 'text', placeholder: 'D:\\Backups', hint: 'Use outro disco ou uma pasta sincronizada, como a do OneDrive. Deixe vazio para desligar.' }]} onSubmit={async (v) => ((await saveSettings({ backup_dir: (v.backup_dir as string) ?? '' })) ? true : undefined)} />)
  return (
    <Panel title="Seus dados">
      <div className="divide-y divide-line">
        <RowItem title="Backup automático" action={<Button small variant="line" onClick={() => void make()}>Fazer cópia agora</Button>}>{info?.list.length ? `${phone ? 'Uma cópia por dia, também na pasta Documentos/LifeOS do celular.' : 'Uma cópia por dia.'} Última em ${new Date(info.list[0].when).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.` : 'Uma cópia por dia.'}{phone && backupWarning && <span className="block text-warn">A última cópia não chegou em Documentos: {backupWarning}</span>}</RowItem>
        {phone ? <>
          <RowItem title="Guardar fora do celular" action={<Button small variant="line" onClick={share}><Upload size={16} aria-hidden />Enviar cópia</Button>}>Mande um arquivo com tudo, inclusive fotos, para o Drive, e-mail ou WhatsApp. É o que salva seus dados se o celular se perder.</RowItem>
          <RowItem title="Restaurar de um arquivo" action={<Button small variant="line" onClick={fromFile}>Escolher</Button>}>Use ao trocar de celular ou reinstalar o app.</RowItem>
        </> : <>
        <RowItem title="Cópia em outra pasta" action={<Button small variant="line" onClick={folder}>{settings.backup_dir ? 'Alterar' : 'Escolher'}</Button>}>{backupWarning ? <span className="text-warn">A última cópia falhou: {backupWarning}</span> : settings.backup_dir || 'Desligada. Protege contra defeito no disco.'}</RowItem>
        <RowItem title="Exportar tudo" action={<a href="/api/export" download="life-os.json" className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold hover:bg-sunken"><Download size={16} aria-hidden />Baixar JSON</a>}>Um arquivo aberto, para usar em outro lugar.</RowItem>
        </>}
      </div>
      {!!info?.list.length && (
        <details className="mt-1"><summary className="min-h-9 text-soft hover:text-ink">Restaurar uma cópia ({info.list.length})</summary>
          <ul className="mt-1 max-h-72 divide-y divide-line overflow-y-auto">{info.list.map((b) => <li key={b.name} className="flex items-center gap-3 py-1.5"><span className="min-w-0 flex-1">{new Date(b.when).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}<span className="block text-sm text-soft">{/antes-de/.test(b.name) ? 'antes de uma restauração ou importação' : /manual/.test(b.name) ? 'feita por você' : 'automática'} · {Math.max(1, Math.round(b.size / 1024)).toLocaleString('pt-BR')} KB</span></span><Button small variant="ghost" onClick={() => void restore(b)}>Restaurar</Button></li>)}</ul>
          {!phone && <p className="mt-2 text-sm break-all text-soft">Pasta: {info.dir}</p>}
        </details>
      )}
    </Panel>
  )
}

function Legacy() {
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState<Report | null>(null)
  const send = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try { setReport(await request<Report>('POST', 'legacy', file)); await reload() } catch (e) { fail(e) }
    setBusy(false)
  }
  const got = report && (Object.entries(report.counts) as [Table, number][]).flatMap(([t, n]) => (LABELS[t] ? [plural(n, ...LABELS[t])] : []))
  return (
    <Panel title="Trazer dados do Life OS antigo">
      <p className="max-w-prose text-soft">No site do Supabase, abra o projeto antigo e baixe o backup do banco (.gz ou .sql). Projetos pausados também deixam baixar. Depois, envie o arquivo aqui.</p>
      <label className={cx('relative mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-4 font-semibold focus-within:outline-2 hover:bg-sunken', busy && 'opacity-60')}><Upload size={18} aria-hidden />{busy ? 'Importando…' : 'Escolher arquivo'}<input type="file" accept=".gz,.sql,.backup,.txt" disabled={busy} onChange={(e) => { void send(e.target.files?.[0]); e.target.value = '' }} className="absolute inset-0 cursor-pointer opacity-0" /></label>
      {report && (
        <div role="status" className="mt-4 rounded-xl bg-sunken p-4">
          <p className="font-semibold">{got!.length ? 'Importação concluída' : 'Nada novo para importar'}</p>
          <p>{got!.join(', ')}{got!.length ? '.' : ''}{report.already ? ` ${plural(report.already, 'registro já estava aqui e foi mantido', 'registros já estavam aqui e foram mantidos')}.` : ''}</p>
          {report.lostImages > 0 && <p className="mt-1 text-soft">{plural(report.lostImages, 'imagem ficou', 'imagens ficaram')} de fora: estavam guardadas no próprio Supabase.</p>}
          {report.problems.length > 0 && <details className="mt-1 text-warn"><summary>{plural(report.problems.length, 'registro não pôde ser trazido', 'registros não puderam ser trazidos')}</summary><ul className="text-sm">{report.problems.slice(0, 30).map((p, i) => <li key={i}>{p}</li>)}</ul></details>}
        </div>
      )}
    </Panel>
  )
}

function Phone() {
  const [lan, setLan] = useState<{ enabled: boolean; urls: string[] } | null>(null)
  const [at, setAt] = useState(0)
  useEffect(() => { void request<{ enabled: boolean; urls: string[] }>('GET', 'lan').then(setLan).catch(fail) }, [])
  const call = (body: object, msg?: string) => request<{ enabled: boolean; urls: string[] }>('POST', 'lan', body).then((r) => { setLan(r); if (msg) toast(msg) }).catch(fail)
  const url = lan?.urls[at] ?? lan?.urls[0]
  return (
    <Panel title="Acesso pelo celular" action={lan && <Button small variant="line" onClick={() => void call({ enabled: !lan.enabled }, lan.enabled ? 'Acesso desligado' : undefined)}>{lan.enabled ? 'Desligar' : 'Ligar'}</Button>}>
      {!lan?.enabled ? <p className="max-w-prose text-soft">Use o app no celular pela mesma rede Wi-Fi, com o computador ligado. Só entra quem ler o código QR.</p> : url ? (
        <div className="flex flex-wrap items-start gap-5">
          <div role="img" aria-label="Código QR para parear o celular" className="size-44 shrink-0 rounded-xl bg-white p-2 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: renderSVG(url) }} />
          <div className="min-w-0 flex-1 basis-56">
            <ol className="flex list-decimal flex-col gap-1.5 pl-5"><li>Conecte o celular na mesma rede Wi-Fi.</li><li>Leia o código com a câmera.</li><li>No menu do navegador, toque em “Adicionar à tela inicial”.</li></ol>
            <p className="mt-3 text-sm text-soft">Se o Windows perguntar sobre o firewall, permita em redes privadas. Ligue só em redes de confiança: a conexão não é criptografada.</p>
            <div className="mt-2 -ml-3 flex flex-wrap">{lan.urls.length > 1 && <Button small variant="ghost" onClick={() => setAt((at + 1) % lan.urls.length)}>Não abriu? Tentar outro endereço</Button>}<Button small variant="danger" onClick={() => void call({ renew: true }, 'Celulares desconectados. Leia o novo código para parear.')}>Desconectar celulares</Button></div>
          </div>
        </div>
      ) : <p className="text-soft">Este computador não está em nenhuma rede. Conecte ao Wi-Fi e abra esta tela de novo.</p>}
    </Panel>
  )
}

