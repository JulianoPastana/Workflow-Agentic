import test from 'node:test'
import assert from 'node:assert/strict'
import { openLibrary, STORAGE_KEY } from '../src/storage.js'
import { supabaseRows } from '../src/supabaseRows.js'
import {
  deliverableBrief,
  deliverableChip,
  MAX_DELIVERABLE_NOTES
} from '../src/deliverables.js'

const collections = {
  Skills: [['revisao', 'quando', 'passos']],
  Agentes: [['designer', 'papel', 'limites']],
  'Personas Sintéticas': [['usuaria', 'contexto', 'objetivos']]
}

const seed = {
  name: 'fluxo-projeto',
  description: 'Fluxo de teste de entregáveis',
  steps: [
    { id: 's1', title: 'Etapa 1', agent: 'designer', skill: 'revisao', persona: '', role: '', after: [] },
    { id: 's2', title: 'Etapa 2', agent: 'designer', skill: '', persona: '', role: '', after: ['s1'] }
  ]
}

test('deliverableChip oculta selo no padrão vazio e destaca modo de escrita em código', () => {
  assert.equal(deliverableChip({}), null)
  assert.equal(deliverableChip({ deliverable_type: '', deliverable_notes: '   ' }), null)
  assert.deepEqual(deliverableChip({ deliverable_type: '', deliverable_notes: 'Top 5 achados' }), {
    label: 'Entrega · Relatório (.md)',
    writesCode: false
  })
  assert.deepEqual(deliverableChip({ deliverable_type: 'figma' }), {
    label: 'Entrega · Figma',
    writesCode: false
  })
  assert.deepEqual(deliverableChip({ deliverable_type: 'implementacao-codigo' }), {
    label: 'Entrega · Alterar código',
    writesCode: true
  })
})

test('deliverableBrief explicita limites de atuação e critérios opcionais por modo', () => {
  assert.match(deliverableBrief({ deliverable_type: 'auditoria-codigo' }), /NÃO crie, edite nem exclua arquivos de código/)
  assert.match(deliverableBrief({ deliverable_type: 'figma' }), /Sem acesso autorizado ao Figma, não afirme acesso/)
  const codeBrief = deliverableBrief({
    deliverable_type: 'implementacao-codigo',
    deliverable_notes: 'Ajustar apenas o cabeçalho mobile.'
  })
  assert.match(codeBrief, /autorizado a criar ou editar arquivos de código/)
  assert.match(codeBrief, /> Ajustar apenas o cabeçalho mobile\./)
})

test('persistência e supabaseRows preservam etapas antigas e validam entregáveis', () => {
  const data = new Map()
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  const model = openLibrary(storage, collections, seed)
  const initial = JSON.parse(data.get(STORAGE_KEY))

  model.current.steps[1].deliverable_type = 'briefing'
  model.current.steps[1].deliverable_notes = 'Separar Discovery e UI.'
  model.save(model)

  const updated = JSON.parse(data.get(STORAGE_KEY))
  assert.deepEqual(updated.workflow_steps[0], initial.workflow_steps[0])
  assert.equal(updated.workflow_steps[1].deliverable_type, 'briefing')
  assert.equal(updated.workflow_steps[1].deliverable_notes, 'Separar Discovery e UI.')

  const rows = supabaseRows(updated, [], crypto.randomUUID())
  assert.equal(rows.workflow_steps[0].deliverable_type, null)
  assert.equal(rows.workflow_steps[0].deliverable_notes, null)
  assert.equal(rows.workflow_steps[1].deliverable_type, 'briefing')
  assert.equal(rows.workflow_steps[1].deliverable_notes, 'Separar Discovery e UI.')

  model.current.steps[1].deliverable_type = 'invalido'
  assert.throws(() => model.save(model), /Tipo de entrega inválido/)

  model.current.steps[1].deliverable_type = 'figma'
  model.current.steps[1].deliverable_notes = 'a'.repeat(MAX_DELIVERABLE_NOTES + 1)
  assert.throws(() => model.save(model), /Especificação de entrega inválida/)
})
