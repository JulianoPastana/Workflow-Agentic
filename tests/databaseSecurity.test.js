import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const schemaPath = new URL('../supabase/migrations/20261220162524_oficina_schema.sql', import.meta.url)
const isolationPath = new URL('../supabase/tests/rls_isolation.sql', import.meta.url)
const withoutLineComments = sql => sql.replace(/--[^\r\n]*/g, '')

test('todas as tabelas públicas do schema recebem RLS e políticas por proprietário', async () => {
  const sql = withoutLineComments(await readFile(schemaPath, 'utf8'))
  const tables = [...sql.matchAll(/create\s+table\s+public\.([a-z_]+)/gi)].map(match => match[1])

  assert.deepEqual(tables.sort(), [
    'agent_skills', 'agents', 'personas', 'project_workflows', 'projects',
    'skills', 'workflow_step_dependencies', 'workflow_steps', 'workflows'
  ])
  assert.match(sql, /revoke all on table public\.%I from public, anon, authenticated/i)
  assert.match(sql, /grant select, insert, update, delete on table public\.%I to authenticated/i)
  assert.match(sql, /alter table public\.%I enable row level security/i)
  assert.match(sql, /create policy %I on public\.%I as restrictive for all to authenticated/i)
  assert.match(sql, /create policy %I on public\.%I for select to authenticated\s+using \(\(select auth\.uid\(\)\) = owner_id\)/i)
  assert.match(sql, /create policy %I on public\.%I for insert to authenticated\s+with check \(\(select auth\.uid\(\)\) = owner_id\)/i)
  assert.match(sql, /create policy %I on public\.%I for update to authenticated\s+using \(\(select auth\.uid\(\)\) = owner_id\)\s+with check \(\(select auth\.uid\(\)\) = owner_id\)/i)
  assert.match(sql, /create policy %I on public\.%I for delete to authenticated\s+using \(\(select auth\.uid\(\)\) = owner_id\)/i)
  assert.doesNotMatch(sql, /grant\s+all\s+on\s+table\s+public\./i)
  assert.doesNotMatch(sql, /security\s+definer/i)
})

test('teste de isolamento é transacional e cobre acesso anônimo', async () => {
  const sql = withoutLineComments(await readFile(isolationPath, 'utf8'))
  assert.match(sql, /^\s*begin;/i)
  assert.match(sql, /set_config\('role', 'anon', true\)/i)
  assert.match(sql, /anon sem acesso/i)
  assert.match(sql, /rollback;\s*$/i)
})

test('configuração de exemplo nunca habilita chaves privilegiadas no bundle do navegador', async () => {
  const envExample = await readFile(new URL('../.env.example', import.meta.url), 'utf8')
  const gitignore = await readFile(new URL('../.gitignore', import.meta.url), 'utf8')
  const cloudSync = await readFile(new URL('../src/cloudSync.js', import.meta.url), 'utf8')

  assert.match(envExample, /^VITE_SUPABASE_URL=https:\/\/seu-projeto\.supabase\.co$/m)
  assert.match(envExample, /^VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_x+/m)
  assert.match(gitignore, /^\.env\*$/m)
  assert.match(gitignore, /^!\.env\.example$/m)
  assert.match(cloudSync, /sb_secret_/i)
  assert.match(cloudSync, /service_role/i)
})
