#!/usr/bin/env node
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { Writable } from 'node:stream'
import readline from 'node:readline/promises'
import { createClient } from '@supabase/supabase-js'
import { metadata } from '../src/readMarkdown.js'
import { openLibrary, STORAGE_KEY } from '../src/storage.js'
import { compileWorkflow, workflowSlug } from '../src/workflowCompiler.js'
import {
  fetchCloudTables,
  snapshotFromCloud,
  validatePublicSupabaseConfig
} from '../src/cloudSync.js'

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/
const RESERVED_WINDOWS = /^(con|prn|aux|nul|com\d|lpt\d)$/i
const STUDIO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SESSION_DIR = path.join(os.homedir(), '.flow-agents')
const SESSION_FILE = path.join(SESSION_DIR, 'session.json')
const LEGACY_SESSION_FILE = path.join(os.homedir(), '.oficina', 'session.json')

function assertValidSlug(slug) {
  if (!SLUG_PATTERN.test(slug) || RESERVED_WINDOWS.test(slug)) {
    throw Error(`Slug de workflow inválido: "${slug}". Use apenas letras minúsculas, números e hífens.`)
  }
}

async function readStudioEnv() {
  const envPath = path.join(STUDIO_ROOT, '.env.local')
  let text = ''
  try {
    text = await fs.readFile(envPath, 'utf8')
  } catch {
    // fallback to process.env if .env.local does not exist
  }
  const parsed = {}
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq > 0) {
      const key = trimmed.slice(0, eq).trim()
      const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '')
      parsed[key] = val
    }
  }
  const url =
    process.env.FLOW_AGENTS_SUPABASE_URL ||
    process.env.OFICINA_SUPABASE_URL ||
    parsed.VITE_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL
  const key =
    process.env.FLOW_AGENTS_SUPABASE_PUBLISHABLE_KEY ||
    process.env.OFICINA_SUPABASE_PUBLISHABLE_KEY ||
    parsed.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  const cfg = validatePublicSupabaseConfig(url, key)
  if (!cfg.ok) throw Error(cfg.reason)
  return cfg
}

async function loadSavedSession() {
  for (const candidate of [SESSION_FILE, LEGACY_SESSION_FILE]) {
    try {
      return JSON.parse(await fs.readFile(candidate, 'utf8'))
    } catch {
      // try next path
    }
  }
  return null
}

async function saveSession(session) {
  await fs.mkdir(SESSION_DIR, { recursive: true, mode: 0o700 })
  const payload = JSON.stringify(
    {
      access_token: session.access_token,
      refresh_token: session.refresh_token
    },
    null,
    2
  )
  await fs.writeFile(SESSION_FILE, payload, { encoding: 'utf8', mode: 0o600 })
}

async function getAuthenticatedClient() {
  const cfg = await readStudioEnv()
  const client = createClient(cfg.url, cfg.key, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
  const saved = await loadSavedSession()
  if (!saved?.access_token || !saved?.refresh_token) {
    throw Error('Nenhuma sessão ativa no CLI. Execute "flow-agents login" primeiro.')
  }
  const { data, error } = await client.auth.setSession({
    access_token: saved.access_token,
    refresh_token: saved.refresh_token
  })
  if (error || !data?.session) {
    throw Error('Sessão expirada ou inválida. Execute "flow-agents login" novamente.')
  }
  const { data: userData, error: userError } = await client.auth.getUser()
  if (userError || !userData?.user) {
    throw Error('Sessão inválida. Execute "flow-agents login" novamente.')
  }
  await saveSession(data.session)
  return { client, userId: userData.user.id }
}

async function findLocalSkills(cwd) {
  const found = []
  for (const base of ['.agents/skills', '.codex/skills']) {
    const dir = path.join(cwd, base)
    let entries = []
    try {
      entries = await fs.readdir(dir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      const skillFile = path.join(dir, entry.name, 'SKILL.md')
      try {
        const stat = await fs.stat(skillFile)
        if (stat.size > 1024 * 1024) continue
        const [name, description] = metadata(await fs.readFile(skillFile, 'utf8'))
        found.push({ slug: entry.name, name, description, relPath: path.join(base, entry.name, 'SKILL.md') })
      } catch {
        // Ignore malformed or non-skill folders
      }
    }
  }
  return found.sort((a, b) => a.slug.localeCompare(b.slug))
}

function copyToClipboard(text) {
  if (process.platform === 'win32') {
    const clipPath = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'clip.exe')
    const utf16WithBom = Buffer.from('\uFEFF' + text, 'utf16le')
    const res = spawnSync(clipPath, [], { input: utf16WithBom, windowsHide: true })
    return res.status === 0
  }
  if (process.platform === 'darwin') {
    const res = spawnSync('/usr/bin/pbcopy', [], { input: text, encoding: 'utf8' })
    return res.status === 0
  }
  const res = spawnSync('xclip', ['-selection', 'clipboard'], { input: text, encoding: 'utf8' })
  return res.status === 0
}

async function cmdList(cwd) {
  const skills = await findLocalSkills(cwd)
  if (!skills.length) {
    console.log('Nenhum workflow/skill encontrado em .agents/skills ou .codex/skills nesta pasta.')
    console.log('Dica: use "flow-agents pull" para baixar do seu Cofre Supabase ou instale pela aba Projetos do That\'s Flow Agents.')
    return
  }
  console.log(`Skills e workflows disponíveis em ${path.basename(cwd)}:\n`)
  for (const item of skills) {
    console.log(`  $${item.slug.padEnd(26)} ${item.description}`)
  }
  console.log('\nPara preparar e copiar o acionador com briefing:')
  console.log(`  flow-agents run ${skills[0].slug} "Descreva aqui o objetivo da tarefa"`)
}

async function cmdRun(cwd, args) {
  const [slug, ...rest] = args
  if (!slug) {
    throw Error('Informe o slug do workflow. Exemplo: flow-agents run revisao-portfolio "Revise a home mobile"')
  }
  assertValidSlug(slug)
  const skills = await findLocalSkills(cwd)
  const match = skills.find(item => item.slug === slug)
  if (!match) {
    throw Error(
      `Workflow "$${slug}" não está instalado nesta pasta. Use "flow-agents pull ${slug}" ou instale pela aba Projetos.`
    )
  }

  let briefing = rest.join(' ').trim()
  if (!briefing && process.stdin.isTTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    try {
      briefing = (await rl.question(`Briefing para $${slug} (opcional, Enter para pular): `)).trim()
    } finally {
      rl.close()
    }
  }

  const prompt = briefing ? `$${slug} ${briefing}` : `$${slug} `
  const copied = copyToClipboard(prompt)
  console.log(`\nWorkflow localizado: ${match.relPath}`)
  console.log(`Acionador pronto:\n\n  ${prompt}\n`)
  if (copied) {
    console.log('✔ Comando copiado para a área de transferência! Cole no Codex / agente de código aberto neste projeto.')
  }
}

function readHiddenPassword(promptText) {
  let muted = false
  const out = new Writable({
    write(chunk, encoding, callback) {
      if (!muted) process.stdout.write(chunk, encoding)
      callback()
    }
  })
  const rl = readline.createInterface({ input: process.stdin, output: out, terminal: true })
  const ask = rl.question(promptText)
  muted = true
  return ask.finally(() => {
    muted = false
    process.stdout.write('\n')
    rl.close()
  })
}

async function cmdLogin() {
  if (!process.stdin.isTTY) throw Error('O login do CLI exige um terminal interativo.')
  const cfg = await readStudioEnv()
  const client = createClient(cfg.url, cfg.key, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  try {
    const email = (await rl.question('E-mail do proprietário: ')).trim()
    if (!email) throw Error('E-mail obrigatório.')
    const mode = (await rl.question('Método [1 = Código por e-mail (OTP), 2 = Senha] (padrão 1): ')).trim() || '1'
    if (mode === '2') {
      rl.close()
      const password = await readHiddenPassword('Senha: ')
      const { data, error } = await client.auth.signInWithPassword({ email, password })
      if (error || !data?.session) throw Error('Falha na autenticação. Verifique suas credenciais.')
      await saveSession(data.session)
      console.log(`✔ Autenticado como ${data.user.email}. Sessão salva em ${SESSION_FILE}`)
      return
    }
    const { error: otpError } = await client.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false }
    })
    if (otpError) throw Error(otpError.message)
    const token = (await rl.question('Digite o código recebido por e-mail: ')).trim()
    const { data, error: verifyError } = await client.auth.verifyOtp({ email, token, type: 'email' })
    if (verifyError || !data?.session) throw Error(verifyError?.message || 'Código inválido.')
    await saveSession(data.session)
    console.log(`✔ Autenticado como ${data.user.email}. Sessão salva em ${SESSION_FILE}`)
  } finally {
    rl.close()
  }
}

async function cmdLogout() {
  await fs.rm(SESSION_FILE, { force: true })
  await fs.rm(LEGACY_SESSION_FILE, { force: true })
  console.log('Sessão local do CLI removida.')
}

async function cmdPull(cwd, args) {
  const force = args.includes('--force')
  const slugArg = args.find(arg => !arg.startsWith('--'))
  if (slugArg) assertValidSlug(slugArg)

  const { client, userId } = await getAuthenticatedClient()
  const remote = await fetchCloudTables(client, userId)
  const snapshot = snapshotFromCloud(remote)

  const mem = new Map([[STORAGE_KEY, JSON.stringify(snapshot)]])
  const model = openLibrary(
    { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) },
    { Skills: [], Agentes: [], 'Personas Sintéticas': [] },
    { name: 'seed', description: '', steps: [] }
  )
  const flows = [model.current, ...model.others]

  if (!slugArg) {
    console.log('Workflows disponíveis no seu Cofre Supabase:\n')
    for (const flow of flows) {
      console.log(`  ${workflowSlug(flow).padEnd(26)} ${flow.description || flow.name}`)
    }
    console.log('\nPara instalar um workflow nesta pasta:')
    console.log(`  flow-agents pull ${workflowSlug(flows[0])}`)
    return
  }

  const matchingFlows = flows.filter(flow => workflowSlug(flow) === slugArg)
  if (!matchingFlows.length) {
    throw Error(`Workflow "${slugArg}" não encontrado no cofre. Use "flow-agents pull" para listar os disponíveis.`)
  }
  if (matchingFlows.length > 1) {
    throw Error(`Há mais de um workflow no cofre com o destino "${slugArg}". Renomeie um deles no That's Flow Agents antes de instalar.`)
  }
  const targetFlow = matchingFlows[0]
  if (!targetFlow.steps.length || targetFlow.steps.some(step => !step.title?.trim() || !step.agent_id)) {
    throw Error(`O workflow "${targetFlow.name}" ainda está em rascunho (etapa sem título ou sem agente). Complete-o no That's Flow Agents antes de instalar.`)
  }

  const compiled = compileWorkflow(targetFlow, model.library)
  const targetDir = path.join(cwd, '.agents', 'skills', slugArg)
  const targetFile = path.join(targetDir, 'SKILL.md')

  let existing = null
  try {
    existing = await fs.readFile(targetFile, 'utf8')
  } catch {
    // File doesn't exist yet
  }

  if (existing !== null && existing !== compiled && !force) {
    throw Error(
      `O arquivo .agents/skills/${slugArg}/SKILL.md já existe com conteúdo diferente. Revise ou use "flow-agents pull ${slugArg} --force" para atualizar.`
    )
  }

  await fs.mkdir(targetDir, { recursive: true })
  const realCwd = await fs.realpath(cwd)
  const realTargetDir = await fs.realpath(targetDir)
  if (!realTargetDir.startsWith(realCwd + path.sep)) {
    throw Error('Caminho de destino fora da raiz do projeto (symlink detectado).')
  }
  const st = await fs.lstat(targetFile).catch(() => null)
  if (st?.isSymbolicLink()) {
    throw Error('Recusando sobrescrever symlink em ' + targetFile)
  }
  await fs.writeFile(targetFile, compiled, 'utf8')
  console.log(
    existing === compiled
      ? `✔ $${slugArg} já estava atualizado em .agents/skills/${slugArg}/SKILL.md`
      : `✔ $${slugArg} instalado em .agents/skills/${slugArg}/SKILL.md`
  )
  console.log(`Acione com: flow-agents run ${slugArg} "Seu briefing"`)
}

function printHelp() {
  console.log(`That's Flow Agents CLI — Acionador rápido de workflows

Uso dentro da pasta de qualquer projeto:
  flow-agents                         Lista workflows/skills instalados na pasta atual
  flow-agents run <slug> [briefing]   Prepara e copia o acionador $<slug> com o briefing
  flow-agents login                   Autentica no seu Cofre Pessoal (Supabase)
  flow-agents logout                  Remove a sessão local do CLI
  flow-agents pull                    Lista workflows salvos no seu Cofre Supabase
  flow-agents pull <slug> [--force]   Baixa e instala .agents/skills/<slug>/SKILL.md nesta pasta
`)
}

async function main() {
  const [, , subcommand = 'list', ...args] = process.argv
  const cwd = process.cwd()

  switch (subcommand) {
    case 'list':
    case 'ls':
      return await cmdList(cwd)
    case 'run':
      return await cmdRun(cwd, args)
    case 'login':
      return await cmdLogin()
    case 'logout':
      return await cmdLogout()
    case 'pull':
    case 'install':
      return await cmdPull(cwd, args)
    case 'help':
    case '--help':
    case '-h':
      return printHelp()
    default:
      // Shorthand: `flow-agents revisao-portfolio "Briefing"` acts as `flow-agents run`
      if (SLUG_PATTERN.test(subcommand)) {
        return await cmdRun(cwd, [subcommand, ...args])
      }
      printHelp()
      process.exitCode = 1
  }
}

main().catch(err => {
  console.error('Erro:', err.message)
  process.exitCode = 1
})
