import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Cloud, Download, LogOut, ShieldCheck, Upload } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from './components/ui/dialog'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { STORAGE_KEY } from './storage.js'
import { projectStore } from './projectStorage.js'
import {
  BACKUP_STORAGE_KEY,
  fetchCloudTables,
  snapshotFromCloud,
  summarizeSnapshot,
  uploadLibraryToCloud,
  validatePublicSupabaseConfig
} from './cloudSync.js'

let supabaseClientPromise = null

async function getSupabaseClient() {
  const cfg = validatePublicSupabaseConfig(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  )
  if (!cfg.ok) return { client: null, reason: cfg.reason }
  if (!supabaseClientPromise) {
    supabaseClientPromise = import('@supabase/supabase-js')
      .then(({ createClient }) =>
        createClient(cfg.url, cfg.key, {
          auth: {
            flowType: 'pkce',
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        })
      )
      .catch(err => {
        supabaseClientPromise = null
        throw err
      })
  }
  return { client: await supabaseClientPromise, reason: '' }
}

function saveLocalRecoveryCopy() {
  const current = localStorage.getItem(STORAGE_KEY)
  if (current) localStorage.setItem(BACKUP_STORAGE_KEY, current)
}

function downloadJsonBackup() {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return
  const stamp = new Date().toISOString().slice(0, 10)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
  link.download = `flow-agents-backup-${stamp}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

function VaultModal({ flows, slug, origin, onRestored, onClose }) {
  const [open, setOpen] = useState(true)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [configIssue, setConfigIssue] = useState('')
  const [client, setClient] = useState(null)
  const [user, setUser] = useState(null)
  const [authMode, setAuthMode] = useState('otp')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [projects, setProjects] = useState([])
  const [projectsReady, setProjectsReady] = useState(false)
  const [confirmRestore, setConfirmRestore] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const snapshot = (() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    } catch {
      return null
    }
  })()
  const summary = summarizeSnapshot(snapshot, projects)

  useEffect(() => {
    let active = true
    let unsubscribe = null
    ;(async () => {
      try {
        try {
          const localProjects = await projectStore(flows, slug, 'getAll')
          if (active) {
            setProjects(localProjects)
            setProjectsReady(true)
          }
        } catch {
          if (active) setProjectsReady(false)
        }
        const { client: sb, reason } = await getSupabaseClient()
        if (!active) return
        if (!sb) {
          setConfigIssue(reason)
          setLoading(false)
          return
        }
        setClient(sb)
        const { data } = await sb.auth.getUser()
        if (active) setUser(data?.user ?? null)
        const sub = sb.auth.onAuthStateChange((_event, session) => {
          if (active) setUser(session?.user ?? null)
        })
        unsubscribe = () => sub.data.subscription.unsubscribe()
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [flows, slug])

  function handleOpenChange(nextOpen) {
    setOpen(nextOpen)
    if (!nextOpen) onClose()
  }

  async function handleSendOtp(event) {
    event.preventDefault()
    if (!client || !email.trim()) return
    setBusy(true)
    setError('')
    setStatus('')
    try {
      const { error: otpError } = await client.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: false,
          emailRedirectTo: window.location.origin
        }
      })
      if (otpError) throw otpError
      setOtpSent(true)
      setStatus('Enviamos o acesso para seu e-mail. Cole o código recebido abaixo ou abra o link.')
    } catch {
      setError('Não foi possível enviar o código. Confira se seu usuário único já está ativo no Supabase Auth.')
    } finally {
      setBusy(false)
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault()
    if (!client || !otpCode.trim()) return
    setBusy(true)
    setError('')
    try {
      const { data, error: verifyError } = await client.auth.verifyOtp({
        email: email.trim(),
        token: otpCode.trim(),
        type: 'email'
      })
      if (verifyError) throw verifyError
      setUser(data.user)
      setOtpSent(false)
      setOtpCode('')
      setStatus('Sessão autenticada no seu cofre pessoal.')
    } catch (err) {
      setError(err.message || 'Código inválido ou expirado.')
    } finally {
      setBusy(false)
    }
  }

  async function handlePasswordSignIn(event) {
    event.preventDefault()
    if (!client || !email.trim() || !password) return
    setBusy(true)
    setError('')
    setStatus('')
    try {
      const { data, error: signError } = await client.auth.signInWithPassword({
        email: email.trim(),
        password
      })
      if (signError) throw signError
      setUser(data.user)
      setPassword('')
      setStatus('Sessão autenticada no seu cofre pessoal.')
    } catch {
      setError('Não foi possível autenticar. Verifique suas credenciais de proprietário.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSignOut() {
    if (!client) return
    setBusy(true)
    setError('')
    setStatus('')
    try {
      await client.auth.signOut()
      setUser(null)
      setConfirmRestore(false)
      setStatus('Sessão encerrada neste navegador.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleUpload() {
    if (!client || !snapshot) return
    setBusy(true)
    setError('')
    setStatus('')
    setConfirmRestore(false)
    try {
      const { data, error: authError } = await client.auth.getUser()
      if (authError || !data?.user) throw Error('Sua sessão expirou. Entre novamente antes de salvar.')
      saveLocalRecoveryCopy()
      const syncProjects = projectsReady && projects.length > 0
      const counts = await uploadLibraryToCloud(client, snapshot, projects, data.user.id, { syncProjects })
      setStatus(
        `Cofre atualizado com sucesso: ${counts.skills} skills, ${counts.agents} agentes, ${counts.personas} personas e ${counts.workflows} workflows.`
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleRestore() {
    if (!client) return
    setBusy(true)
    setError('')
    setStatus('')
    try {
      const { data, error: authError } = await client.auth.getUser()
      if (authError || !data?.user) throw Error('Sua sessão expirou. Entre novamente antes de restaurar.')
      const remote = await fetchCloudTables(client, data.user.id)
      const nextSnapshot = snapshotFromCloud(remote, snapshot)
      saveLocalRecoveryCopy()
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSnapshot))
      if (projectsReady && projects.length) {
        const activeFlowIds = new Set(nextSnapshot.workflows.map(w => w.id))
        for (const proj of projects) {
          let changed = false
          for (const [pathKey, link] of Object.entries(proj.workflow_links ?? {})) {
            if (!activeFlowIds.has(link?.workflow_id)) {
              delete proj.workflow_links[pathKey]
              delete proj.installed?.[pathKey]
              changed = true
            }
          }
          if (changed) await projectStore(flows, slug, 'put', proj).catch(() => {})
        }
      }
      setConfirmRestore(false)
      const remoteProjects = remote.projects?.length ?? 0
      const note = remoteProjects
        ? ` (${remoteProjects} projeto(s) registrados; revincule as pastas locais em Projetos quando precisar instalar).`
        : '.'
      onRestored(`Biblioteca restaurada da nuvem${note}`)
      handleOpenChange(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="sm:max-w-lg"
        onCloseAutoFocus={event => {
          event.preventDefault()
          const target = origin?.isConnected ? origin : document.querySelector('#open-vault')
          target?.focus?.({ preventScroll: true })
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Cloud className="size-5 text-[var(--blue)]" />
            Cofre pessoal · Supabase
          </DialogTitle>
          <DialogDescription>
            Guarde e restaure sua biblioteca de skills, agentes, personas e workflows com isolamento por RLS.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-[var(--line)] bg-[var(--color-muted)] p-3.5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="block text-[var(--color-foreground)]">Biblioteca local atual</strong>
              <span className="text-[var(--color-muted-foreground)]">
                {summary.skills} skills · {summary.agents} agentes · {summary.personas} personas · {summary.workflows} workflows ({summary.steps} etapas) · {summary.projects} projetos locais
              </span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={downloadJsonBackup} disabled={!snapshot}>
              <Download className="size-4" />
              Backup .json
            </Button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--color-muted-foreground)]" role="status">
            Verificando conexão com o cofre…
          </p>
        ) : configIssue ? (
          <div className="rounded-lg border border-[var(--line)] p-3.5 text-sm" role="alert">
            <strong className="block mb-1">Conexão em nuvem não configurada</strong>
            <p>{configIssue} O That&rsquo;s Flow Agents continua operando 100% localmente.</p>
          </div>
        ) : !user ? (
          <div className="grid gap-3">
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={authMode === 'otp' ? 'default' : 'outline'}
                onClick={() => {
                  setAuthMode('otp')
                  setError('')
                  setStatus('')
                }}
              >
                Código / Link por e-mail
              </Button>
              <Button
                type="button"
                size="sm"
                variant={authMode === 'password' ? 'default' : 'outline'}
                onClick={() => {
                  setAuthMode('password')
                  setError('')
                  setStatus('')
                }}
              >
                E-mail e senha
              </Button>
            </div>

            {authMode === 'otp' ? (
              !otpSent ? (
                <form onSubmit={handleSendOtp} className="grid gap-3">
                  <label className="text-sm font-medium">
                    Seu e-mail de proprietário
                    <Input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="voce@exemplo.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="mt-1.5 h-10"
                    />
                  </label>
                  <Button type="submit" disabled={busy || !email.trim()}>
                    {busy ? 'Enviando…' : 'Receber código de acesso'}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="grid gap-3">
                  <label className="text-sm font-medium">
                    Código enviado para {email}
                    <Input
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      placeholder="Código recebido"
                      value={otpCode}
                      onChange={e => setOtpCode(e.target.value)}
                      className="mt-1.5 h-10 tracking-widest"
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={busy || !otpCode.trim()}>
                      {busy ? 'Validando…' : 'Confirmar código'}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setOtpSent(false)} disabled={busy}>
                      Trocar e-mail
                    </Button>
                  </div>
                </form>
              )
            ) : (
              <form onSubmit={handlePasswordSignIn} className="grid gap-3">
                <label className="text-sm font-medium">
                  Seu e-mail de proprietário
                  <Input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="voce@exemplo.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="mt-1.5 h-10"
                  />
                </label>
                <label className="text-sm font-medium">
                  Senha
                  <Input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="mt-1.5 h-10"
                  />
                </label>
                <Button type="submit" disabled={busy || !email.trim() || !password}>
                  {busy ? 'Entrando…' : 'Entrar no cofre'}
                </Button>
              </form>
            )}
            <p className="text-xs text-[var(--color-muted-foreground)]">
              Modo dono único: o app não solicita criação de conta, e você deve desativar &ldquo;Allow new users to sign up&rdquo; em Authentication → User Signups no painel do Supabase.
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] px-3.5 py-2.5 text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="size-4 shrink-0 text-[#13583f]" />
                <span className="truncate font-medium">{user.email}</span>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={handleSignOut} disabled={busy}>
                <LogOut className="size-4" />
                Sair
              </Button>
            </div>

            {!confirmRestore ? (
              <div className="grid gap-2 sm:grid-cols-2">
                <Button type="button" size="lg" onClick={handleUpload} disabled={busy || !snapshot}>
                  <Upload className="size-4" />
                  {busy ? 'Sincronizando…' : 'Salvar na nuvem'}
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    setError('')
                    setStatus('')
                    setConfirmRestore(true)
                  }}
                  disabled={busy}
                >
                  <Download className="size-4" />
                  Restaurar da nuvem
                </Button>
              </div>
            ) : (
              <div className="rounded-lg border border-[var(--line)] bg-[#fef8ee] p-3.5 text-sm grid gap-2.5">
                <strong className="text-[#7c4700]">Substituir a biblioteca deste navegador?</strong>
                <p className="text-[#59635d]">
                  Os dados atuais serão copiados para <code>{BACKUP_STORAGE_KEY}</code> antes de aplicar a versão salva no Supabase. Pastas locais no IndexedDB são preservadas.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={handleRestore} disabled={busy}>
                    {busy ? 'Restaurando…' : 'Confirmar restauração'}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setConfirmRestore(false)} disabled={busy}>
                    Cancelar
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {status && (
          <p className="rounded-md bg-[#eff5f2] px-3 py-2 text-sm text-[#13583f]" role="status">
            {status}
          </p>
        )}
        {error && (
          <p className="rounded-md bg-[#fdf0ef] px-3 py-2 text-sm text-[#ae302b]" role="alert">
            {error}
          </p>
        )}

        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  )
}

export function openCloudVault({ flows, slug, origin, onRestored }) {
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  const cleanup = () => {
    setTimeout(() => {
      root.unmount()
      host.remove()
    }, 220)
  }
  root.render(<VaultModal flows={flows} slug={slug} origin={origin} onRestored={onRestored} onClose={cleanup} />)
}
