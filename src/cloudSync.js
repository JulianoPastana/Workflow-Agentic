import { validateSnapshot } from './storage.js'
import { supabaseRows } from './supabaseRows.js'

export const BACKUP_STORAGE_KEY = 'oficina-v3-backup'

export const UPLOAD_ORDER = [
  'skills',
  'agents',
  'personas',
  'agent_skills',
  'workflows',
  'projects',
  'workflow_steps',
  'workflow_step_dependencies',
  'project_workflows'
]

export const CHILD_DELETE_ORDER = [
  'project_workflows',
  'workflow_step_dependencies',
  'workflow_steps',
  'agent_skills'
]

export const ROOT_DELETE_ORDER = [
  'projects',
  'workflows',
  'personas',
  'agents',
  'skills'
]

const REMOTE_COLUMNS = {
  skills: ['id', 'created_at', 'updated_at', 'name', 'description', 'instructions'],
  agents: ['id', 'created_at', 'updated_at', 'name', 'description', 'instructions', 'avatar_color'],
  personas: ['id', 'created_at', 'updated_at', 'name', 'description', 'instructions', 'profile'],
  workflows: ['id', 'created_at', 'updated_at', 'name', 'description'],
  agent_skills: ['id', 'created_at', 'updated_at', 'agent_id', 'skill_id'],
  workflow_steps: [
    'id', 'created_at', 'updated_at', 'workflow_id', 'position', 'title',
    'agent_id', 'skill_id', 'persona_id', 'role', 'deliverable_type', 'deliverable_notes',
    'tone', 'x', 'y'
  ],
  workflow_step_dependencies: ['id', 'created_at', 'updated_at', 'step_id', 'depends_on_id']
}

function isPrivilegedJwt(token) {
  if (!token.startsWith('eyJ')) return false
  const parts = token.split('.')
  if (parts.length !== 3) return true
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const json = JSON.parse(atob(padded))
    return json?.role !== 'anon'
  } catch {
    return true
  }
}

export function validatePublicSupabaseConfig(url, key) {
  const cleanUrl = (url ?? '').trim()
  const cleanKey = (key ?? '').trim()
  if (!cleanUrl || !cleanKey) {
    return { ok: false, reason: 'Defina VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY em .env.local.' }
  }
  if (/^(sb_secret_|service_role)/i.test(cleanKey) || cleanKey.includes('service_role') || isPrivilegedJwt(cleanKey)) {
    throw Error('Chave privilegiada detectada. Use apenas a chave publicável (sb_publishable_...) no cliente.')
  }
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(cleanUrl)) {
    return { ok: false, reason: 'VITE_SUPABASE_URL inválida. Use o endereço https://<ref>.supabase.co do projeto.' }
  }
  return { ok: true, url: cleanUrl.replace(/\/$/, ''), key: cleanKey }
}

export function summarizeSnapshot(snapshot, projects = []) {
  return {
    skills: snapshot?.skills?.length ?? 0,
    agents: snapshot?.agents?.length ?? 0,
    personas: snapshot?.personas?.length ?? 0,
    workflows: snapshot?.workflows?.length ?? 0,
    steps: snapshot?.workflow_steps?.length ?? 0,
    projects: projects?.length ?? 0
  }
}

function pickAllowedColumns(table, row, optionalKeys = []) {
  const copy = {}
  for (const key of REMOTE_COLUMNS[table]) {
    if (optionalKeys.includes(key) && (row[key] === null || row[key] === undefined)) continue
    if (row[key] !== undefined) copy[key] = row[key]
  }
  if (copy.created_at) copy.created_at = new Date(copy.created_at).toISOString()
  if (copy.updated_at) copy.updated_at = new Date(copy.updated_at).toISOString()
  return copy
}

export function snapshotFromCloud(remote, previousSnapshot = null) {
  if (!remote?.workflows?.length) {
    throw Error('Nenhum workflow encontrado no cofre da nuvem para restaurar.')
  }
  const preferredId = previousSnapshot?.current_workflow_id
  const current_workflow_id = remote.workflows.some(w => w.id === preferredId)
    ? preferredId
    : remote.workflows[0].id

  const snapshot = {
    version: 3,
    hm_initialized: true,
    agents_centralized: true,
    current_workflow_id,
    skills: (remote.skills ?? []).map(row => ({
      ...pickAllowedColumns('skills', row),
      description: row.description ?? '',
      instructions: row.instructions ?? ''
    })),
    agents: (remote.agents ?? []).map(row => ({
      ...pickAllowedColumns('agents', row, ['avatar_color']),
      description: row.description ?? '',
      instructions: row.instructions ?? ''
    })),
    personas: (remote.personas ?? []).map(row => ({
      ...pickAllowedColumns('personas', row, ['profile']),
      description: row.description ?? '',
      instructions: row.instructions ?? ''
    })),
    agent_skills: (remote.agent_skills ?? []).map(row => pickAllowedColumns('agent_skills', row)),
    workflows: (remote.workflows ?? []).map(row => ({
      ...pickAllowedColumns('workflows', row),
      description: row.description ?? ''
    })),
    workflow_steps: (remote.workflow_steps ?? [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map(row => ({
        ...pickAllowedColumns('workflow_steps', row, ['deliverable_type', 'deliverable_notes', 'tone', 'x', 'y']),
        title: row.title ?? '',
        role: row.role ?? ''
      })),
    workflow_step_dependencies: (remote.workflow_step_dependencies ?? []).map(row =>
      pickAllowedColumns('workflow_step_dependencies', row)
    )
  }

  validateSnapshot(snapshot)
  return snapshot
}

async function pruneObsoleteRows(client, tables, rows, userId) {
  for (const table of tables) {
    const { data: existing, error: readError } = await client
      .from(table)
      .select('id')
      .eq('owner_id', userId)
    if (readError) throw Error(`Falha ao consultar ${table}: ${readError.message}`)
    const localIds = new Set(rows[table].map(r => r.id))
    const obsoleteIds = (existing ?? []).map(r => r.id).filter(id => !localIds.has(id))
    if (obsoleteIds.length) {
      const { error: deleteError } = await client
        .from(table)
        .delete()
        .eq('owner_id', userId)
        .in('id', obsoleteIds)
      if (deleteError) throw Error(`Falha ao limpar registros removidos em ${table}: ${deleteError.message}`)
    }
  }
}

const PROJECT_TABLES = new Set(['projects', 'project_workflows'])

export async function uploadLibraryToCloud(client, snapshot, projects, userId, { syncProjects = true } = {}) {
  const safeProjects = syncProjects ? projects : []
  const rows = supabaseRows(snapshot, safeProjects, userId)
  const activeTables = tables => (syncProjects ? tables : tables.filter(t => !PROJECT_TABLES.has(t)))

  // 1. Prune removed links/steps first so reordered step positions and removed links don't collide.
  await pruneObsoleteRows(client, activeTables(CHILD_DELETE_ORDER), rows, userId)

  // 2. Upsert all tables in forward FK order so updated references point to new targets before pruning roots.
  for (const table of activeTables(UPLOAD_ORDER)) {
    const batch = rows[table]
    if (batch.length) {
      const { error: upsertError } = await client.from(table).upsert(batch, { onConflict: 'id' })
      if (upsertError) throw Error(`Falha ao salvar ${table}: ${upsertError.message}`)
    }
  }

  // 3. Prune removed root entities now that no child rows reference them, then verify counts.
  await pruneObsoleteRows(client, activeTables(ROOT_DELETE_ORDER), rows, userId)

  const counts = {}
  for (const table of activeTables(UPLOAD_ORDER)) {
    const batch = rows[table]
    const { count, error: countError } = await client
      .from(table)
      .select('*', { count: 'exact', head: true })
      .eq('owner_id', userId)
    if (countError) throw Error(`Falha ao conferir contagem de ${table}: ${countError.message}`)
    if (count !== batch.length) {
      throw Error(`Divergência de contagem em ${table}: esperado ${batch.length}, gravado ${count}.`)
    }
    counts[table] = count
  }

  return counts
}

export async function fetchCloudTables(client, userId) {
  if (!userId) throw Error('Informe o usuário autenticado.')
  const remote = {}
  for (const table of UPLOAD_ORDER) {
    const orderColumn = table === 'workflow_steps' ? 'position' : 'created_at'
    const { data, error } = await client
      .from(table)
      .select('*')
      .eq('owner_id', userId)
      .order(orderColumn, { ascending: true })
    if (error) throw Error(`Falha ao carregar ${table}: ${error.message}`)
    remote[table] = data ?? []
  }
  return remote
}
