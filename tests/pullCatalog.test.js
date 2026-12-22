import test from 'node:test'
import assert from 'node:assert/strict'
import { entity } from '../src/storage.js'
import { canonicalModelSlug, listPullableItems, resolvePullTarget } from '../src/pullCatalog.js'

test('canonicalModelSlug traduz atalhos curtos para o slug instalado e preserva outros nomes', () => {
  assert.equal(canonicalModelSlug('codigo-briefing'), 'implementar-a-partir-de-um-briefing')
  assert.equal(canonicalModelSlug('validar'), 'validar-layout')
  assert.equal(canonicalModelSlug('produto'), 'estruturar-um-produto')
  assert.equal(canonicalModelSlug('meu-fluxo'), 'meu-fluxo')
})

test('listPullableItems lista fluxos salvos no cofre e marca modelos personalizados', () => {
  const customValidar = entity({
    name: 'Validar layout',
    description: 'Minha versão personalizada de validação',
    steps: []
  })
  const ownFlow = entity({
    name: 'revisao-checkout',
    description: 'Fluxo próprio de checkout',
    steps: []
  })

  const { saved, models } = listPullableItems([customValidar, ownFlow])
  assert.equal(saved.length, 2)
  assert.equal(models.length, 7)

  const validarModel = models.find(item => item.id === 'validar')
  const briefingModel = models.find(item => item.id === 'codigo-briefing')
  assert.equal(validarModel.slug, 'validar-layout')
  assert.equal(validarModel.customizedInVault, true)
  assert.equal(briefingModel.slug, 'implementar-a-partir-de-um-briefing')
  assert.equal(briefingModel.customizedInVault, false)
})

test('resolvePullTarget aceita atalho curto e herda agentes e skills personalizados do Cofre', () => {
  const emil = entity({
    name: 'emil-design-eng',
    description: 'Design engineering',
    instructions: 'Tabela obrigatoria Antes | Depois | Por que'
  })
  const customUiAgent = entity({
    name: 'designer-ui',
    description: 'UI Sênior do Cofre',
    instructions: 'Preserve tokens locais do estúdio.',
    skill_ids: [emil.id]
  })
  const library = { agents: [customUiAgent], skills: [emil], personas: [] }

  const resolved = resolvePullTarget('validar', { flows: [], library })
  assert.equal(resolved.slug, 'validar-layout')
  assert.equal(resolved.source, 'template')
  assert.match(resolved.compiled, /name: validar-layout/)
  assert.match(resolved.compiled, /Preserve tokens locais do estúdio/)
  assert.match(resolved.compiled, /Tabela obrigatoria Antes \| Depois \| Por que/)
  // Não deve mutar a biblioteca original em memória
  assert.equal(library.agents.length, 1)
})

test('resolvePullTarget prioriza versão personalizada salva no Cofre mesmo ao usar atalho curto', () => {
  const agent = entity({
    name: 'product-designer',
    description: 'Produto',
    instructions: 'Defina critérios.'
  })
  const customFlow = entity({
    name: 'Validar layout',
    description: 'Validação enxuta do Cofre',
    steps: [
      entity({
        title: 'Única etapa customizada',
        agent_id: agent.id,
        skill_id: null,
        persona_id: null,
        after: []
      })
    ]
  })
  const library = { agents: [agent], skills: [], personas: [] }

  const byAlias = resolvePullTarget('validar', { flows: [customFlow], library })
  const bySlug = resolvePullTarget('validar-layout', { flows: [customFlow], library })

  assert.equal(byAlias.source, 'vault')
  assert.equal(bySlug.source, 'vault')
  assert.match(byAlias.compiled, /Única etapa customizada/)
  assert.equal(byAlias.compiled, bySlug.compiled)
})

test('resolvePullTarget compila todos os 7 modelos offline com localOnly e recusa rascunhos/inexistentes', () => {
  const aliases = ['produto', 'orcamento', 'validar', 'criar', 'ajustar', 'codigo', 'codigo-briefing']
  for (const alias of aliases) {
    const resolved = resolvePullTarget(alias, { localOnly: true })
    assert.equal(resolved.source, 'template-local')
    assert.match(resolved.compiled, /^---\nname: [a-z0-9-]+\n/)
  }

  // codigo-briefing offline inclui instruções completas de hm-engineer e hm-qa
  const briefing = resolvePullTarget('codigo-briefing', { localOnly: true })
  assert.equal(briefing.slug, 'implementar-a-partir-de-um-briefing')
  assert.match(briefing.compiled, /hm-engineer/)
  assert.match(briefing.compiled, /hm-qa/)

  assert.throws(
    () => resolvePullTarget('modelo-inexistente', { localOnly: true }),
    /não encontrado/
  )

  const draftFlow = entity({
    name: 'rascunho',
    description: '',
    steps: [entity({ title: 'Sem agente', agent_id: null, after: [] })]
  })
  assert.throws(
    () => resolvePullTarget('rascunho', { flows: [draftFlow] }),
    /ainda está em rascunho/
  )
})
