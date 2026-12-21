import test from 'node:test'
import assert from 'node:assert/strict'
import { openLibrary, STORAGE_KEY, entity, resourceFields } from '../src/storage.js'
import { metadata } from '../src/readMarkdown.js'
import { compileWorkflow, workflowSlug } from '../src/workflowCompiler.js'
import { suggestedAgentSkills } from '../src/templates.js'
import {
  fetchCloudTables,
  snapshotFromCloud,
  uploadLibraryToCloud,
  validatePublicSupabaseConfig
} from '../src/cloudSync.js'

const collections = {
  Skills: [['analise', 'quando usar', 'passos da skill']],
  Agentes: [['designer', 'papel', 'limites']],
  'Personas Sintéticas': [['gestora', 'contexto', 'objetivos']]
}

const seed = {
  name: 'Revisão Checkout',
  description: 'Fluxo completo de revisão e ajuste',
  steps: [
    { id: 's1', title: 'Mapear Figma', agent: 'designer', skill: 'analise', persona: 'gestora', role: 'simula', after: [] },
    { id: 's2', title: 'Implementar ajuste', agent: 'designer', skill: '', persona: '', role: '', after: ['s1'] }
  ]
}

test('restauração preserva vínculos vazios e apresenta skills disponíveis como sugestão', () => {
  const mem=new Map()
  const storage={getItem:key=>mem.get(key)??null,setItem:(key,value)=>mem.set(key,value)}
  const model=openLibrary(storage,collections,seed)
  const skill=entity({name:'hm-designer',description:'Design',instructions:'Revisar produto'})
  const agent=entity({name:'product-designer',description:'Produto',instructions:'Projetar',skill_ids:[]})
  model.library.skills.push(skill)
  model.library.agents.push(agent)
  model.save(model)
  const saved=JSON.parse(mem.get(STORAGE_KEY))
  const restored=snapshotFromCloud({...saved,projects:[],project_workflows:[]},saved)
  mem.set(STORAGE_KEY,JSON.stringify(restored))
  const reopened=openLibrary(storage,collections,seed)
  const product=reopened.library.agents.find(row=>row.id===agent.id)
  assert.deepEqual(product.skill_ids,[])
  assert.deepEqual(suggestedAgentSkills(product,reopened.library.skills).map(row=>row.id),[skill.id])
})

function createFakeSupabaseClient() {
  const db = new Map()
  return {
    db,
    client: {
      from(table) {
        if (!db.has(table)) db.set(table, new Map())
        const store = db.get(table)
        function makeSelectQuery(opts) {
          let rows = [...store.values()]
          const query = {
            eq(col, val) {
              rows = rows.filter(r => r[col] === val)
              return query
            },
            order(col) {
              const sorted = rows.slice().sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0))
              return Promise.resolve({ data: sorted, error: null })
            },
            then(resolve) {
              if (opts?.head) resolve({ count: rows.length, error: null })
              else resolve({ data: rows, error: null })
            }
          }
          return query
        }
        return {
          select(_cols, opts) {
            return makeSelectQuery(opts)
          },
          upsert(batch) {
            for (const row of batch) store.set(row.id, structuredClone(row))
            return Promise.resolve({ error: null })
          },
          delete() {
            const delQuery = {
              eq() {
                return delQuery
              },
              in(_col, ids) {
                for (const id of ids) store.delete(id)
                return Promise.resolve({ error: null })
              }
            }
            return delQuery
          }
        }
      }
    }
  }
}

test('validatePublicSupabaseConfig recusa chaves secretas e valida URL do projeto', () => {
  assert.equal(validatePublicSupabaseConfig('', '').ok, false)
  assert.equal(validatePublicSupabaseConfig('http://localhost:5432', 'sb_publishable_123').ok, false)
  assert.throws(
    () => validatePublicSupabaseConfig('https://abc.supabase.co', 'sb_secret_12345'),
    /Chave privilegiada detectada/
  )
  assert.throws(
    () => validatePublicSupabaseConfig('https://abc.supabase.co', 'service_role_token'),
    /Chave privilegiada detectada/
  )
  // Bloqueia também JWT legado com role=service_role codificado em Base64URL
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const servicePayload = Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url')
  const anonPayload = Buffer.from(JSON.stringify({ role: 'anon' })).toString('base64url')
  assert.throws(
    () => validatePublicSupabaseConfig('https://abc.supabase.co', `${header}.${servicePayload}.sig`),
    /Chave privilegiada detectada/
  )
  assert.equal(
    validatePublicSupabaseConfig('https://abc.supabase.co', `${header}.${anonPayload}.sig`).ok,
    true
  )
  const ok = validatePublicSupabaseConfig('https://uvzjobcpdpbhrscgytyl.supabase.co/', 'sb_publishable_abc')
  assert.deepEqual(ok, {
    ok: true,
    url: 'https://uvzjobcpdpbhrscgytyl.supabase.co',
    key: 'sb_publishable_abc'
  })
})

test('uploadLibraryToCloud sincroniza em 3 fases, é idempotente e snapshotFromCloud reconstrói v3 válido', async () => {
  const mem = new Map()
  const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }
  const model = openLibrary(storage, collections, seed)
  model.current.steps[0].deliverable_type = 'figma'
  model.current.steps[0].deliverable_notes = 'Criar tela mobile'
  model.current.steps[1].deliverable_type = 'implementacao-codigo'
  model.save(model)

  const { client, db } = createFakeSupabaseClient()
  const owner = crypto.randomUUID()
  const firstSnapshot = JSON.parse(mem.get(STORAGE_KEY))

  const counts1 = await uploadLibraryToCloud(client, firstSnapshot, [], owner)
  assert.equal(counts1.workflows, 1)
  assert.equal(counts1.workflow_steps, 2)

  // Repetir envio não duplica registros (idempotência)
  const counts2 = await uploadLibraryToCloud(client, firstSnapshot, [], owner)
  assert.deepEqual(counts2, counts1)

  // Trocar agente da etapa 2 para novo agente e remover etapa 1 testa poda segura
  const newAgent = entity(resourceFields(['engenheiro', 'dev', 'regras']))
  model.library.agents.push(newAgent)
  model.current.steps = [{ ...model.current.steps[1], agent_id: newAgent.id, after: [] }]
  model.save(model)

  const secondSnapshot = JSON.parse(mem.get(STORAGE_KEY))
  const counts3 = await uploadLibraryToCloud(client, secondSnapshot, [], owner)
  assert.equal(counts3.agents, 2)
  assert.equal(counts3.workflow_steps, 1)
  assert.equal(counts3.workflow_step_dependencies, 0)

  // fetchCloudTables + normalização de timestamptz (+00:00 -> Z) + preservação de projects quando syncProjects=false
  const projectRow = {
    id: crypto.randomUUID(),
    owner_id: owner,
    name: 'Projeto Remoto',
    created_at: '2026-12-20T15:00:00+00:00',
    updated_at: '2026-12-20T15:00:00+00:00'
  }
  await client.from('projects').upsert([projectRow])
  await uploadLibraryToCloud(client, secondSnapshot, [], owner, { syncProjects: false })
  const remote = await fetchCloudTables(client, owner)
  assert.equal(remote.projects.length, 1)
  remote.skills[0].created_at = '2026-12-20T12:30:00+00:00'
  remote.skills[0].extra_unexpected_col = 'ignorar'

  const restored = snapshotFromCloud(remote, secondSnapshot)
  assert.equal(restored.workflow_steps[0].deliverable_type, 'implementacao-codigo')
  assert.equal(restored.skills[0].created_at, '2026-12-20T12:30:00.000Z')
  assert(!('owner_id' in restored.skills[0]))
  assert(!('extra_unexpected_col' in restored.skills[0]))

  // Compilador compartilhado gera SKILL.md válido em round-trip com metadata()
  assert.equal(workflowSlug(model.current), 'revisao-checkout')
  const markdown = compileWorkflow(model.current, model.library)
  assert.match(markdown, /name: revisao-checkout/)
  assert.match(markdown, /Construção ou alteração no código/)
  const [parsedName, parsedDesc, parsedBody] = metadata(markdown)
  assert.equal(parsedName, 'revisao-checkout')
  assert.match(parsedDesc, /^Use para /)
  assert.match(parsedBody, /NUNCA alterando \.env\*/)
})
