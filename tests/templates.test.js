import test from 'node:test'
import assert from 'node:assert/strict'
import {
  templates,
  createTemplate,
  defaultDelivery,
  defaultAgents,
  defaultSkills,
  defaultAgentSkills,
  suggestedAgentSkills
} from '../src/templates.js'
import { compileWorkflow } from '../src/workflowCompiler.js'
import { entity, openLibrary, snapshotOf, STORAGE_KEY } from '../src/storage.js'

const briefing = templates.find(template => template.id === 'codigo-briefing')

test('sugestões completam vínculos parciais sem alterar escolhas nem usar nomes ambíguos', () => {
  const engineer = entity({name:'hm-engineer', description:'Método', instructions:'Instruções'})
  const performance = entity({name:'hm-performance', description:'Método', instructions:'Instruções'})
  const duplicate = entity({name:'hm-data-integrity', description:'Método', instructions:'Instruções'})
  const duplicate2 = entity({name:'hm-data-integrity', description:'Outro', instructions:'Instruções'})
  const custom = entity({name:'meu-metodo', description:'Método', instructions:'Instruções'})
  const agent = entity({name:'engenheiro-software',description:'Papel',instructions:'Instruções',skill_ids:[custom.id, engineer.id]})
  const skills = [engineer,performance,duplicate,duplicate2,custom]
  assert.deepEqual(suggestedAgentSkills(agent,skills).map(skill=>skill.id),[performance.id])
  assert.deepEqual(agent.skill_ids,[custom.id,engineer.id])
})

test('recriação de agente sem skill HM preserva instruções completas', () => {
  const library={agents:[],skills:[],personas:[]}
  createTemplate(briefing,library)
  const engineer=library.skills.find(skill=>skill.name==='hm-engineer')
  const qa=library.skills.find(skill=>skill.name==='hm-qa')
  assert.ok(engineer.instructions.length>1000)
  assert.ok(qa.instructions.length>1000)
})

test('templates associam skills opcionais disponíveis a agentes novos', () => {
  const designer = entity({name:'hm-designer',description:'Método',instructions:'Avalie produto'})
  const ux = entity({name:'hm-ux-flow',description:'Método',instructions:'Avalie fluxo'})
  const library={agents:[],skills:[designer,ux],personas:[]}
  createTemplate(templates.find(item=>item.id==='produto'),library)
  const agent=library.agents.find(item=>item.name==='product-designer')
  assert.deepEqual(agent.skill_ids,[designer.id,ux.id])
  agent.skill_ids=[designer.id]
  assert.deepEqual(suggestedAgentSkills(agent,library.skills).map(skill=>skill.id),[ux.id])
  createTemplate(templates.find(item=>item.id==='produto'),library)
  assert.deepEqual(agent.skill_ids,[designer.id])
})

test('briefing textual orienta implementação, QA e correções sem exigir design', () => {
  const library = { agents: [], skills: [], personas: [] }
  const flow = createTemplate(briefing, library)
  const [criteria, implementation, verification, correction, review, visualReview] = flow.steps
  assert.deepEqual(flow.steps.map(step => step.deliverable_type), [
    '', 'implementacao-codigo', 'auditoria-codigo', 'implementacao-codigo', 'auditoria-codigo', ''
  ])
  assert.deepEqual(implementation.after, [criteria.id])
  assert.deepEqual(verification.after, [criteria.id, implementation.id])
  assert.deepEqual(correction.after, [criteria.id, implementation.id, verification.id])
  assert.deepEqual(review.after, [criteria.id, verification.id, correction.id])
  assert.deepEqual(visualReview.after, [criteria.id, review.id])
  const output = compileWorkflow(flow, library)
  assert.doesNotMatch(output, /figma/i)
  assert.match(output, /projeto novo confirmado.*hm-init/i)
  for (const skill of ['briefing-de-produto', 'hm-engineer', 'hm-qa', 'revisao-interface-em-codigo']) {
    assert.ok(output.includes('): ' + skill), skill)
  }
  assert.match(output, /resultados\/implementar-a-partir-de-um-briefing\//)
  assert.equal(output.match(/NÃO crie, edite nem exclua arquivos de código/g)?.length, 2)
  library.agents = library.agents.filter(agent => agent.id !== verification.agent_id)
  assert.throws(() => compileWorkflow(flow, library), /Recurso ausente na etapa 3: agent/)
})

test('briefing preserva skills personalizadas e evita duplicação ao reabrir a biblioteca', () => {
  const engineer = entity({ name: 'hm-engineer', description: 'Projeto', instructions: 'Respeite a arquitetura local.' })
  const extra = entity({ name: 'convencoes', description: 'Equipe', instructions: 'Use os componentes internos.' })
  const agent = entity({
    name: 'engenheiro-software', description: 'Engenharia', instructions: 'Implemente o pedido.',
    skill_ids: [engineer.id, extra.id]
  })
  const library = { agents: [agent], skills: [engineer, extra], personas: [] }
  const current = createTemplate(briefing, library)
  // Simula uma etapa antiga com prioridade e modo de entrega definidos manualmente.
  current.steps[1].skill_id = extra.id
  current.steps[1].deliverable_type = 'auditoria-codigo'
  const snapshot = snapshotOf({ library, current, others: [] })
  const data = new Map([[STORAGE_KEY, JSON.stringify(snapshot)]])
  const restored = openLibrary({ getItem: key => data.get(key) ?? null })
  assert.equal(restored.current.template_id, briefing.id)
  assert.equal(restored.current.steps[1].agent_id, agent.id)
  assert.equal(restored.current.steps[1].skill_id, extra.id)
  assert.equal(restored.current.steps[1].deliverable_type, 'auditoria-codigo')
  const output = compileWorkflow(restored.current, restored.library)
  assert.equal(output, compileWorkflow(current, library))
  const sections = output.split(/^## \d+\. /m)
  for (const index of [2, 4]) {
    assert.equal(sections[index].match(/Respeite a arquitetura local/g)?.length, 1)
    assert.equal(sections[index].match(/Use os componentes internos/g)?.length, 1)
  }
  assert.match(sections[2], /^Skill: convencoes /m)
  for (const index of [3, 5]) assert.match(sections[index], /hm-qa/)
})

test('os sete modelos geram workflows completos e compiláveis',()=>{
  assert.equal(templates.length,7)
  const ids=new Set()
  for(const template of templates){
    assert.ok(!ids.has(template.id), 'identificador repetido '+template.id)
    ids.add(template.id)
    const library={agents:[],skills:[],personas:[]}
    const flow=createTemplate(template,library)
    assert.equal(flow.template_id,template.id)
    assert.equal(flow.steps.length,template.steps.length)
    assert.ok(flow.steps.every(step=>step.title && step.agent_id))
    assert.ok(flow.steps.every(step=>step.skill_id === null), template.id)
    assert.ok(flow.steps.every(step=>step.after.every(id=>flow.steps.some(source=>source.id===id))))
    assert.ok(flow.steps.every((step,index)=>step.after.every(id=>
      flow.steps.findIndex(source=>source.id===id)<index)))
    assert.doesNotThrow(()=>compileWorkflow(flow,{
      agents:library.agents,skills:library.skills,personas:library.personas
    }))
  }
})

test('modelos de design e implementação declaram suas permissões e revisões',()=>{
  const byId=Object.fromEntries(templates.map(template=>[template.id,template]))
  assert.ok(byId.validar.steps.every(step=>step.type!=='figma'))
  assert.ok(byId.ajustar.steps.some(step=>step.type==='figma'))
  assert.ok(byId.codigo.steps.some(step=>step.type==='implementacao-codigo'))
  assert.ok(byId.codigo.steps.some(step=>step.type==='auditoria-codigo'))
  assert.match(byId.codigo.steps[1].notes,/hm-init/)
})

test('modelos compartilham vínculos dos agentes e refletem a edição da skill', () => {
  const library = { agents: [], skills: [], personas: [] }
  const flows = templates.map(template => createTemplate(template, library))
  const expected = {
    'avaliador-ux': 'analise-heuristica',
    'designer-ui': 'revisao-figma',
    'especialista-acessibilidade': 'revisao-acessibilidade',
    'engenheiro-software': 'hm-engineer',
    'qa-produto': 'hm-qa'
  }
  for (const [agentName, skillName] of Object.entries(expected)) {
    const agents = library.agents.filter(agent => agent.name === agentName)
    const skills = library.skills.filter(skill => skill.name === skillName)
    assert.equal(agents.length, 1, agentName)
    assert.equal(skills.length, 1, skillName)
    assert.ok(agents[0].skill_ids.includes(skills[0].id))
    skills[0].instructions = 'Instruções editadas para ' + skillName
    for (const flow of flows) {
      const uses = flow.steps.filter(step => step.agent_id === agents[0].id).length
      const output = compileWorkflow(flow, library)
      assert.equal(output.split(skills[0].instructions).length - 1, uses, flow.name)
    }
  }
})

test('entrega sugerida acompanha o papel e adota relatório para agentes desconhecidos', () => {
  assert.equal(defaultDelivery('engenheiro-software'), 'implementacao-codigo')
  assert.equal(defaultDelivery('qa-produto'), 'auditoria-codigo')
  assert.equal(defaultDelivery('auditor-seguranca'), 'auditoria-codigo')
  assert.equal(defaultDelivery('design-engineer'), 'figma')
  assert.equal(defaultDelivery('product-designer'), '')
  assert.equal(defaultDelivery('agente-personalizado'), '')
})

test('centralização em biblioteca existente vincula skills padrão uma vez e preserva fluxos salvos', () => {
  const collections = {
    Skills: [
      ['analise-heuristica', ...defaultSkills['analise-heuristica']],
      ['sintese-de-pesquisa', ...defaultSkills['sintese-de-pesquisa']],
      ['roteiro-de-entrevista', ...defaultSkills['roteiro-de-entrevista']],
      ['revisao-figma', ...defaultSkills['revisao-figma']]
    ],
    Agentes: [
      ['pesquisador-ux', defaultAgents['pesquisador-ux'], 'Siga o escopo.'],
      ['avaliador-ux', defaultAgents['avaliador-ux'], 'Siga o escopo.'],
      ['redator', defaultAgents.redator, 'Siga o escopo.']
    ],
    'Personas Sintéticas': [['gestora', 'Operações', 'Objetivos']]
  }
  const seed = {
    name: 'fluxo-salvo',
    description: 'Fluxo anterior com personalizações',
    steps: [
      {
        id: 's1',
        title: 'Revisar jornada',
        agent: 'avaliador-ux',
        skill: 'sintese-de-pesquisa',
        persona: 'gestora',
        role: 'simula',
        deliverable_type: 'briefing',
        deliverable_notes: 'Manter formato executivo',
        after: []
      }
    ]
  }
  const data = new Map()
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  // Simula biblioteca v3 criada antes da centralização nos agentes
  const legacyModel = openLibrary(storage, collections, seed)
  assert.deepEqual(
    legacyModel.library.agents.find(a => a.name === 'avaliador-ux').skill_ids,
    []
  )

  const presetConfig = {
    skills: [],
    agents: [],
    centralize: {
      skills: { 'revisao-acessibilidade': defaultSkills['revisao-acessibilidade'] },
      agents: {
        'designer-ui': defaultAgents['designer-ui'],
        'especialista-acessibilidade': defaultAgents['especialista-acessibilidade'],
        'design-engineer': defaultAgents['design-engineer']
      },
      links: defaultAgentSkills
    }
  }

  const migrated = openLibrary(storage, collections, seed, presetConfig)
  const uxEval = migrated.library.agents.find(a => a.name === 'avaliador-ux')
  const uxResearcher = migrated.library.agents.find(a => a.name === 'pesquisador-ux')
  const a11y = migrated.library.agents.find(a => a.name === 'especialista-acessibilidade')
  const heuristic = migrated.library.skills.find(s => s.name === 'analise-heuristica')
  const a11ySkill = migrated.library.skills.find(s => s.name === 'revisao-acessibilidade')

  assert.deepEqual(uxEval.skill_ids, [heuristic.id])
  assert.equal(uxResearcher.skill_ids.length, 2)
  assert.deepEqual(a11y.skill_ids, [a11ySkill.id])

  // Preserva integralmente o workflow salvo com skill prioritária e entrega personalizada
  const savedStep = migrated.current.steps[0]
  assert.equal(savedStep.deliverable_type, 'briefing')
  assert.equal(savedStep.deliverable_notes, 'Manter formato executivo')
  assert.equal(
    savedStep.skill_id,
    migrated.library.skills.find(s => s.name === 'sintese-de-pesquisa').id
  )

  // Se o usuário remover o vínculo do agente depois, a escolha é respeitada ao reabrir
  uxEval.skill_ids = []
  migrated.save(migrated)
  const reopened = openLibrary(storage, collections, seed, presetConfig)
  assert.deepEqual(reopened.library.agents.find(a => a.name === 'avaliador-ux').skill_ids, [])
})
