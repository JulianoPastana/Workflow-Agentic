import {openLibrary,entity,resourceFields,editorValues,resourceTable,VALID_TONES} from './storage.js'
import {migrateProjects,projectStore,forgetWorkflowInstallations} from './projectStorage.js'
import {deliverableChip} from './deliverables.js'
import {compileWorkflow,workflowSlug} from './workflowCompiler.js'
import { buttonVariants } from './components/ui/button-variants.js'
import {hmSkills,hmAgents,workflowAgentUpgrade} from './hmSkills.js'
import './theme.css'
import {templates,createTemplate,defaultAgents,defaultSkills,defaultAgentSkills} from './templates.js'

const icons = {
  folder:'<svg viewBox="0 0 24 24"><path d="M3 6q0-2 2-2h5l3 3h6q2 0 2 2v9q0 2-2 2H5q-2 0-2-2Z"/></svg>',
  skills: '<svg viewBox="0 0 24 24"><path d="M12 3.5 14.4 9l5.9.5-4.5 3.9 1.4 5.7L12 16l-5.2 3.1 1.4-5.7-4.5-3.9L9.6 9 12 3.5Z"/></svg>',
  agents: '<svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M9 12h.01M15 12h.01M9 16h6M12 4v3"/></svg>',
  personas: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5a3 3 0 0 1 0 6m1.5 3.5a5 5 0 0 1 3 4.5"/></svg>',
  workflows: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><path d="M10 6.5h2a2 2 0 0 1 2 2v5.5"/></svg>',
  cloud: '<svg viewBox="0 0 24 24"><path d="M17.5 19H7a4.5 4.5 0 0 1-.8-8.93A6 6 0 0 1 17.8 8.2 4 4 0 0 1 17.5 19Z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>'
}

const seed = {
  name: 'validar-feature',
  description: 'Valida uma proposta de feature com entrevista sintética, análise heurística e relatório final',
  steps: [
    { id: 's1', title: 'Entrevista sintética', agent: 'pesquisador-ux', persona: 'gestora-ocupada', skill: '', role: 'simula', tone: 'blue' },
    { id: 's2', title: 'Análise heurística', agent: 'avaliador-ux', persona: 'gestora-ocupada', skill: '', role: 'contexto', tone: 'purple' },
    { id: 's3', title: 'Relatório final', agent: 'redator', persona: '', skill: 'sintese-de-pesquisa', role: '', tone: 'green' }
  ]
}

const collections = {
  Skills: [
    ['analise-heuristica', 'Avalie a experiência com critérios consistentes e severidade clara.', 'Método de avaliação', '08'],
    ['sintese-de-pesquisa', 'Transforme evidências em achados, oportunidades e recomendações.', 'Pesquisa', '04'],
    ['roteiro-de-entrevista', 'Prepare conversas abertas a partir de hipóteses e objetivos.', 'Método de pesquisa', '03']
  ],
  Agentes: [
    ['pesquisador-ux', 'Planeja pesquisas e conduz entrevistas com curiosidade.', 'Pesquisa', '02'],
    ['avaliador-ux', 'Encontra atritos na interface usando heurísticas de usabilidade.', 'Avaliação', '03'],
    ['redator', 'Organiza resultados em relatórios objetivos e acionáveis.', 'Comunicação', '01']
  ],
  'Personas Sintéticas': [
    ['gestora-ocupada', 'Busca resolver tarefas com rapidez entre reuniões.', 'Operações · 38 anos', '01'],
    ['analista-iniciante', 'Precisa de orientação clara e segurança para começar.', 'Finanças · 27 anos', '01'],
    ['cliente-cauteloso', 'Compara opções e quer entender cada próximo passo.', 'Serviços · 45 anos', '01']
  ]
}

const types = {
  agent: ['Agentes','Agente','Quem faz o trabalho? Defina o papel, as responsabilidades e os limites.','Papel e responsabilidades','Critérios e limites'],
  skill: ['Skills','Skill','Como fazer? Descreva um método que diferentes agentes podem aplicar.','Quando usar','Passos e formato da entrega'],
  persona: ['Personas Sintéticas','Persona','Para quem? Use perfis fictícios para explorar hipóteses de pesquisa.','Perfil e contexto','Objetivos, dores e jeito de falar']
}
const methods = [
  'Descreva cada problema, a heurística afetada, a evidência, a gravidade de 0 a 4 e uma correção.',
  'Agrupe achados por tema. Separe evidências, simulações e lacunas. Priorize ações por impacto.',
  'Formule perguntas abertas sobre situações recentes. Inclua perguntas de aprofundamento sem sugerir respostas.'
]
collections.Skills.forEach((item,i)=>item[2]=methods[i])
collections.Skills.push(['revisao-figma','Revisar um frame antes do handoff','Solicite o link do frame e o objetivo da tela. Com acesso ao Figma, inspecione o frame e seus componentes. Sem acesso, peça uma captura. Compare hierarquia, estados, tokens e espaçamento com o design system disponível. Liste divergências por componente e marque o que não foi possível verificar.'])
collections.Agentes.push(['product-designer','Revisa fluxos de interface e decisões de interação.','Justifique cada mudança com o objetivo da tarefa e registre dúvidas para desenvolvimento.'])
collections.Agentes.forEach(item=>item[2]+='. Identifique incertezas e não invente evidências.')
collections['Personas Sintéticas'].forEach((item,i)=>item[2]+=['. Evita etapas demoradas e fala de forma direta.','. Teme erros e pede exemplos em linguagem simples.','. Evita custos inesperados e faz perguntas detalhadas.'][i])
const presetConfig={
  workflowUpgrade:workflowAgentUpgrade,
  skills:hmSkills,
  agents:hmAgents,
  centralize:{
    skills:{'revisao-acessibilidade':defaultSkills['revisao-acessibilidade']},
    agents:{
      'designer-ui':defaultAgents['designer-ui'],
      'especialista-acessibilidade':defaultAgents['especialista-acessibilidade'],
      'design-engineer':defaultAgents['design-engineer']
    },
    links:defaultAgentSkills
  }
}
let saved
try {
  saved=openLibrary(localStorage,collections,seed,presetConfig)
} catch(error){
  document.querySelector('#app').textContent='Não foi possível abrir a biblioteca. Os dados anteriores foram preservados. Não limpe os dados do site. '+error.message
  throw error
}
let library=saved.library
let state=saved.current
let others=saved.others
let activeSection = 'Workflows'
let editingWorkflow=false
let selectedId = state.steps[0]?.id
let zoom = 100

function reloadFromStorage(message){
  saved=openLibrary(localStorage,collections,seed,presetConfig)
  library=saved.library
  state=saved.current
  others=saved.others
  selectedId=state.steps[0]?.id
  render()
  if(message) toast(message,true)
}
function persist(){
  try { saved.save({library,current:state,others}); return true }
  catch(error){
    toast(error.message.startsWith('Outra aba')?error.message:'Não foi possível salvar. Alterações apenas nesta aba.')
    return false
  }
}
const list=key=>library[resourceTable(key)]
const resource=(key,id)=>list(key).find(row=>row.id===id)
const linkedName=(step,key)=>resource(key,step[key+'_id'])?.name ?? step.unresolved?.[key] ?? ''
function validStep(step){
  return step.title.trim() && step.agent_id && Object.keys(types).every(key=>
    !step.unresolved?.[key] && (!step[key+'_id'] || resource(key,step[key+'_id'])))
}
function esc(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
}

let unmountControls
let refreshCatalog
let renderGeneration=0
let clearSearch=()=>{}
document.addEventListener('keydown',()=>document.documentElement.setAttribute('data-keyboard',''),true)
document.addEventListener('pointerdown',()=>{
  if(!document.documentElement.hasAttribute('data-keyboard')) return
  // Switching input devices must not replay a mounted Radix popup's entrance.
  document.querySelectorAll('[data-slot][data-state="open"]').forEach(el=>{
    el.setAttribute('data-skip-entry','')
  })
  document.documentElement.removeAttribute('data-keyboard')
},true)
function render(focusName) {
  const generation=++renderGeneration
  unmountControls?.()
  unmountControls=undefined
  refreshCatalog=undefined
  state.steps.forEach((step,i)=>{
    step.after ??= i===state.steps.length-1 ? state.steps.slice(0,i).map(s=>s.id) : []
  })
  const selected = state.steps.find(step => step.id === selectedId) || state.steps[0]
  selectedId = selected?.id
  document.querySelector('#app').innerHTML = `
    <div class="shell">
      <nav class="rail" aria-label="Navegação principal">
        <img class="signature" src="/brand.svg" alt="pastana.design">
        <div class="rail-links">
          ${Object.entries({ Skills: 'skills', Agentes: 'agents', 'Personas Sintéticas': 'personas', Workflows: 'workflows', Projetos:'folder' }).map(([label, icon]) => `
            <button class="rail-link ${activeSection === label ? 'active' : ''}" data-section="${label}" aria-label="${label}" ${activeSection===label?'aria-current="page"':''}>
              ${icons[icon]}<span>${label === 'Personas Sintéticas' ? 'Personas' : label}</span>
            </button>`).join('')}
        </div>
        <div class="rail-end">
          <button class="button soft vault-trigger ${buttonVariants({variant:'outline',size:'sm'})}" id="open-vault" type="button" aria-label="Abrir cofre na nuvem">
            ${icons.cloud}<span>Cofre</span>
          </button>
          <div class="local">That&#39;s Flow Agents</div>
        </div>
      </nav>

      <main class="main-area">
        ${activeSection === 'Workflows' ? (editingWorkflow ? renderWorkflow(selected) : '<div id="catalog"></div>') : activeSection==="Projetos" ? '<div id="projects"></div>' : renderCollection()}
      </main>
    </div>
    <div class="toast" role="status" aria-live="polite"></div>`
  if(activeSection==='Workflows' && !editingWorkflow){
    import('./WorkflowCatalog.jsx').then(({mountCatalog})=>{
      if(generation!==renderGeneration) return
      const catalog=mountCatalog(document.querySelector('#catalog'),{
        flows:[state,...others],prepare:prepareWorkflow,customize:customizeTemplate,
        create:origin=>edit('flow',undefined,{origin,initial:['','']}),audit:createAuditWorkflow,remove:removeWorkflow,
        open:flow=>{
          editingWorkflow=true
          if(flow===state) render('#step-title')
          else switchFlow(flow.id)
        }
      })
      unmountControls=catalog.unmount
      refreshCatalog=catalog.refresh
    })
  }
  if(activeSection==='Workflows' && editingWorkflow) import('./workflowControls.jsx').then(({mountWorkflowControls})=>{
    if(generation!==renderGeneration) return
    unmountControls=mountWorkflowControls({flows:[state,...others],step:selected,steps:state.steps,types,list,resource,updateSelected,updateAfter,switchFlow,edit,addStep,focusTarget:focusName,
      saveFlow:()=>{if(persist()) toast('Workflow salvo neste navegador.')}})
    if(focusName==='#step-title') document.querySelector('#step-title')?.focus()
    else if(focusName && selected?.persona_id===focusName) document.querySelector('#step-persona')?.focus()
    else if(focusName && selected?.agent_id===focusName) document.querySelector('#step-agent')?.focus()
    else if(focusName && selected?.skill_id===focusName) document.querySelector('#step-skill')?.focus()
  })
  bindEvents()
  const kind=Object.keys(types).find(key=>types[key][0]===activeSection)
  if(kind){
    const container=document.querySelector('.skills-library')
    import('./skills.js').then(module=>{
      if(generation!==renderGeneration || !container.isConnected) return
      clearSearch=module.clearSearch
      unmountControls=module.mountLibrary(container,{kind,records:list(kind),usage,edit,remove:removeResource,resource,focusName,agentsUsing})
    })
  }
  if(activeSection==='Projetos'){
    const controller=new AbortController()
    unmountControls=()=>controller.abort()
    const container=document.querySelector('#projects')
    import('./projects.js').then(({projects})=>{
      if(controller.signal.aborted || generation!==renderGeneration) return
      return projects(container,{
        signal:controller.signal,flows:[state,...others],library,slug,compile,esc,persist,
        valid:f=>f.steps.length>0 && f.steps.every(validStep)
      })
    }).catch(error=>{ if(!controller.signal.aborted) toast(error.message) })
  }
}

function renderWorkflow(selected) {
  return `
    <div class="switch" id="flow-picker"></div>
    <header class="topbar">
      <div class="title-block"><span class="eyebrow lime">That&#39;s Flow Agents / Workflow</span><h1>${esc(state.name)}</h1><p>${esc(state.description)}</p></div>
      <div class="top-actions" id="flow-actions"></div>
    </header>
    <div class="work-area">
      <section class="canvas-wrap" aria-label="Canvas do workflow">
        <div class="canvas" id="canvas"><div class="canvas-grid"></div>
          <svg class="connections" id="connections" aria-hidden="true"></svg>
          <div class="node-layer" id="node-layer">${state.steps.map((step, i) => nodeHTML(step, i)).join('')}</div>
          <div class="zoom-controls"><button id="zoom-in" aria-label="Aumentar zoom">+</button><span id="zoom-value">${zoom}%</span><button id="zoom-out" aria-label="Diminuir zoom">−</button><button id="fit" aria-label="Ajustar canvas">⛶</button></div>
        <div class="canvas-label"><span class="live-dot"></span> ${state.steps.length} ${state.steps.length===1?'etapa':'etapas'}</div>
        </div>
      </section>
      <aside class="inspector">
        <section class="run-card">
          <span class="eyebrow">Resumo do workflow</span>
          <h2>${state.steps.length}${state.steps.length===1?" etapa":" etapas"}</h2>
          <button class="button full ${buttonVariants({variant:'secondary',size:'lg'})}" id="prepare">Preparar para o Codex</button>
        </section>
        <section class="edit-panel">
          <div class="panel-heading"><div><span class="eyebrow">ETAPA SELECIONADA</span><h3>${selected ? esc(selected.title) : 'Nenhuma etapa'}</h3></div></div>
          ${selected ? `<div id="stage-fields"></div>
          <button id="delete-step" class="remove" ${state.steps.length===1?"disabled":""}>Excluir etapa</button>` : '<p class="empty-copy">Adicione uma etapa para começar a montar o fluxo.</p>'}
        </section>
      </aside>
    </div>`
}

function nodeHTML(step, i) {
  const levels = new Map()
  for(const s of state.steps) levels.set(s.id,Math.max(0,...s.after.map(id=>levels.get(id)+1)))
  const level=levels.get(step.id)
  const peers=state.steps.filter(s=>levels.get(s.id)===level)
  const defaultX=level*336
  const defaultY=peers.indexOf(step)*240 + (peers.length===1 && level && state.steps.length>2?120:0)
  const x = Number.isFinite(step.x) ? step.x : defaultX
  const y = Number.isFinite(step.y) ? step.y : defaultY
  const tone = step.tone && VALID_TONES.has(step.tone) ? step.tone : 'blue'
  const personaTone = step.tone && VALID_TONES.has(step.tone) ? step.tone : 'purple'
  const delivery = deliverableChip(step)
  const stepSkill = linkedName(step,'skill')
  const inheritedSkills = stepSkill ? [] : (resource('agent',step.agent_id)?.skill_ids ?? [])
    .map(id => resource('skill',id)?.name)
    .filter(Boolean)
  const skillBadge = stepSkill || (inheritedSkills.length
    ? inheritedSkills[0] + (inheritedSkills.length > 1 ? ` +${inheritedSkills.length - 1}` : '')
    : '')
  return `<article class="node ${selectedId === step.id ? 'chosen' : ''}" data-node="${step.id}" style="--x:${x}px;--y:${y}px;--tone:var(--${tone})">
    <button class="node-content" aria-pressed="${selectedId===step.id}" data-select="${step.id}"><small>ETAPA ${String(i+1).padStart(2,"0")}</small><strong>${esc(step.title)}</strong>
      ${linkedName(step,'agent') ? `<span class="node-chip"><i class="dot ${tone}"></i>${esc(linkedName(step,'agent'))}</span>` : ''}
      ${linkedName(step,'persona') ? `<span class="node-chip"><i class="dot ${personaTone}"></i>${esc(linkedName(step,'persona'))} <em>${step.role==='simula'?'Simulação':'Referência'}</em></span>` : ''}
      ${skillBadge ? `<span class="skill-chip">${esc(skillBadge)}</span>` : ''}
      ${delivery ? `<span class="deliverable-chip ${delivery.writesCode ? 'code' : ''}">${esc(delivery.label)}</span>` : ''}
    </button><span class="port input"></span><span class="port output"></span>
  </article>`
}

function renderCollection(){
  if(activeSection==='Agentes') return '<div class="skills-library agents-library"></div>'
  if(activeSection==='Skills') return '<div class="skills-library"></div>'
  return '<div class="skills-library personas-library"></div>'
}
function usage(key,id){
  return [state,...others].filter(f=>f.steps.some(s=>s[key+'_id']===id))
}
function agentsUsing(id){
  return library.agents.filter(agent=>agent.skill_ids?.includes(id))
}
function removeResource(kind,id,next){
  const rows=list(kind)
  const index=rows.findIndex(item=>item.id===id)
  if(index<0 || usage(kind,id).length || (kind==='skill' && agentsUsing(id).length)) return
  const [item]=rows.splice(index,1)
  if(!persist()){
    rows.splice(index,0,item)
    toast('Não foi possível excluir '+item.name+'.')
    return
  }
  render(next ?? '')
  toast({agent:'Agente excluído.',skill:'Skill excluída.',persona:'Persona excluída.'}[kind])
}

function savePersona(original,values,{profile}){
  const row=entity({...original,...resourceFields(values),profile})
  const personas=original?library.personas.map(item=>item===original?row:item):[...library.personas,row]
  const attach=!original && activeSection==='Workflows'
  const current=attach?{...state,steps:state.steps.map(step=>{
    if(step.id!==selectedId) return step
    const next={...step,persona_id:row.id,role:step.role||'contexto'}
    if(step.unresolved){
      next.unresolved={...step.unresolved}
      delete next.unresolved.persona
    }
    return next
  })}:state
  // Commit the new profile and its optional workflow link in a single write.
  try { saved.save({library:{...library,personas},current,others}) }
  catch(error){
    toast(error.message.startsWith('Outra aba')?error.message:'Não foi possível salvar a persona.')
    return false
  }
  library.personas=personas
  state=current
  if(!original) clearSearch('persona')
  render(attach?row.id:row.name)
  toast((original?'Persona atualizada':'Persona criada')+' · '+row.name,true)
  return true
}

function edit(key,index,{importFile=false,duplicate=false,origin,initial:prefill}={}){
  if(key==='flow' && index===undefined && !prefill){
    document.querySelector('[data-section="Workflows"]').click()
    return
  }
  const flow = key==='flow'
  const [,label,help,...labels] = flow ? ['', 'Workflow','Cada fluxo pode ser reutilizado com um novo briefing.','Objetivo'] : types[key]
  const original=flow || duplicate ? null : list(key)[index]
  const old = flow ? (index===0?[state.name,state.description]:null) : original?editorValues(original):null
  const names=flow ? [...others,...(old?[]:[state])].map(f=>f.name) : list(key).filter(r=>r!==original).map(r=>r.name)
  function save(values,configuration){
    const name=values[0]
    let focusTarget=name
    if(flow){
      editingWorkflow=true
      if(!old){
        others.push(state)
        state=entity({steps:[entity({title:'Primeira etapa',agent_id:null,skill_id:null,persona_id:null,after:[]})]})
        selectedId=state.steps[0].id
      }
      state.name=name
      state.description=values[1]
    } else if(old){
      Object.assign(original,resourceFields(values),configuration)
    } else {
      const row=entity({...resourceFields(values),...configuration})
      list(key).push(row)
      if(activeSection==='Workflows'){
        const step=state.steps.find(s=>s.id===selectedId)
        if(step){
          step[key+'_id']=row.id
          if(step.unresolved) delete step.unresolved[key]
          focusTarget=row.id
        }
      }
    }
    if(!old) clearSearch(key)
    render(focusTarget)
    if(persist()){
      const status=key==='skill' ? (old?'Skill atualizada':'Skill criada')
        : key==='agent' ? (old?'Agente atualizado':'Agente criado') : ''
      toast(status?status+' · '+name:'Salvo neste navegador.',!!status)
    }
  }
  let initial=prefill??old??['','','']
  if(duplicate){
    const [name,description,body]=editorValues(list(key)[index])
    const taken=new Set(names.map(n=>n.toLowerCase()))
    let copy,number=1
    do {
      const suffix=number===1?' (cópia)':' (cópia '+number+')'
      copy=name.slice(0,60-suffix.length)+suffix
      number++
    } while(taken.has(copy.toLowerCase()))
    initial=[copy,description,body]
  }
  if(key==='persona'){
    const trigger=origin??document.activeElement
    return import('./PersonaEditor.jsx').then(({openPersonaEditor})=>openPersonaEditor({
      old,initial,names,importFile,origin:trigger,duplicate,source:list(key)[index],
      save:(values,config)=>savePersona(original,values,config)
    }))
  }
  if(key==='skill'||key==='agent') return import('./SkillEditor.jsx').then(({openResourceEditor})=>openResourceEditor({
    old,initial,names,importFile,save,origin,duplicate,agent:key==='agent',
    skills:library.skills,source:list(key)[index]
  }))
  const dialog = document.createElement('dialog')
  document.body.append(dialog)
  import('./editor.jsx').then(({mountEditor})=>{
    if(!dialog.isConnected) return
    mountEditor(dialog,{old,label,help,labels,initial,duplicate})
    dialog.addEventListener('close',()=>origin?.focus({preventScroll:true}),{once:true})
    dialog.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      const values=[...dialog.querySelectorAll('input,textarea')].map(el=>el.value.trim())
      const error=values.includes('')?'Preencha todos os campos.':names.some(n=>n.toLowerCase()===values[0].toLowerCase())?'Esse nome já existe. Escolha outro.':''
      if(error){dialog.querySelector('[role=alert]').textContent=error;return}
      dialog.close()
      save(values)
    }
    dialog.showModal()
  })
}

function switchFlow(id){
  const index=others.findIndex(flow=>flow.id===id)
  if(index<0)return
  ;[state,others[index]]=[others[index],state]
  selectedId=state.steps[0]?.id
  zoom=100
  render()
  persist()
  document.querySelector('#switch')?.focus({preventScroll:true})
}

function updateAfter(after){
  const step=state.steps.find(s=>s.id===selectedId)
  if(!step) return
  step.after=after
  state.steps.forEach(s=>{delete s.x;delete s.y})
  persist()
  render()
}

function bindEvents() {
  document.querySelectorAll('[data-section]').forEach(button => button.addEventListener('click', () => {
    activeSection = button.dataset.section
    editingWorkflow=false
    render()
    document.querySelector('.rail-link.active').focus({preventScroll:true})
  }))
  document.querySelectorAll('[data-select]').forEach(button => button.addEventListener('click', () => { selectedId = button.dataset.select; render(); document.querySelector('.chosen button').focus({preventScroll:true}) }))
  document.querySelectorAll('.node').forEach(node => node.addEventListener('pointerdown', startNodeDrag))
  document.querySelector('#delete-step')?.addEventListener('click', deleteStep)
  document.querySelector('#prepare')?.addEventListener('click',event=>prepareWorkflow(event.currentTarget))
  document.querySelector('#open-vault')?.addEventListener('click', event => {
    const origin = event.currentTarget
    import('./CloudVault.jsx').then(({ openCloudVault }) =>
      openCloudVault({ flows: [state, ...others], slug, origin, onRestored: reloadFromStorage })
    ).catch(error => toast('Cofre: ' + error.message))
  })
  document.querySelector('#zoom-in')?.addEventListener('click', () => setZoom(Math.min(140, zoom + 10)))
  document.querySelector('#zoom-out')?.addEventListener('click', () => setZoom(Math.max(70, zoom - 10)))
  document.querySelector('#fit')?.addEventListener('click', () => setZoom(100))
  if (document.querySelector('#canvas')) setZoom(zoom)
}

function addStep() {
  const step=entity({title:'Nova etapa',agent_id:null,persona_id:null,skill_id:null,role:'',tone:'blue',after:selectedId?[selectedId]:[]})
  state.steps.push(step)
  persist()
  selectedId = step.id
  render('#step-title')
}

function deleteStep() {
  if (state.steps.length <= 1) return toast('O workflow precisa ter ao menos uma etapa.')
  if (!confirm("Excluir a etapa selecionada?")) return
  const at = state.steps.findIndex(step => step.id === selectedId)
  state.steps = state.steps.filter(step => step.id !== selectedId)
  state.steps.forEach(s=>s.after=s.after.filter(id=>id!==selectedId))
  persist()
  selectedId = state.steps[Math.max(0, at - 1)]?.id || state.steps[0]?.id
  render()
  document.querySelector('.chosen button')?.focus({preventScroll:true})
}

function updateSelected(keyOrPatch, value) {
  const step = state.steps.find(item => item.id === selectedId)
  if (!step) return
  const prevChip = deliverableChip(step)
  const patch = typeof keyOrPatch === 'object' ? keyOrPatch : { [keyOrPatch]: value }
  for (const [k, v] of Object.entries(patch)) {
    step[k] = v
    if (k.endsWith('_id') && step.unresolved) delete step.unresolved[k.slice(0, -3)]
  }
  persist()
  const keys = Object.keys(patch)
  if (keys.length === 1 && keys[0] === 'title') {
    document.querySelector(`.node[data-node="${selectedId}"] strong`).textContent = patch.title
    setZoom(zoom)
    document.querySelector('.panel-heading h3').textContent = patch.title
    return
  }
  const nextChip = deliverableChip(step)
  if (keys.length === 1 && keys[0] === 'deliverable_notes' && Boolean(prevChip) === Boolean(nextChip)) return
  const index = state.steps.indexOf(step)
  const node = document.querySelector('.chosen')
  if (!node) return
  const template = document.createElement('template')
  template.innerHTML = nodeHTML(step, index)
  node.querySelector('button').innerHTML = template.content.querySelector('button').innerHTML
  setZoom(zoom)
}

function setZoom(value) {
  const canvas = document.querySelector('#canvas')
  if (!canvas) return
  zoom = value
  document.querySelector('#zoom-value').textContent = zoom+'%'
  const nodes = [...canvas.querySelectorAll('.node')]
  if (!nodes.length) return
  const width = Math.max(...nodes.map(n=>n.offsetLeft+n.offsetWidth))
  const height = Math.max(...nodes.map(n=>n.offsetTop+n.offsetHeight))
  const scale = Math.min(1,(canvas.clientWidth-40)/width,(canvas.clientHeight-72)/height)*zoom/100
  canvas.dataset.scale = scale
  document.querySelector('#zoom-value').textContent = zoom+'%'
  for(const layer of canvas.querySelectorAll('.connections,.node-layer')){
    layer.style.transform = 'translate('+((canvas.clientWidth-width*scale)/2)+'px,'+((canvas.clientHeight-40-height*scale)/2)+'px) scale('+scale+')'
  }
  drawConnections()
}

function startNodeDrag(event) {
  if (!event.isPrimary || event.button !== 0) return
  const node = event.currentTarget
  const step = state.steps.find(item => item.id === node.dataset.node)
  if (!step) return
  const startX = event.clientX
  const startY = event.clientY
  const originX = parseFloat(node.style.getPropertyValue('--x'))
  const originY = parseFloat(node.style.getPropertyValue('--y'))
  let moved = false
  node.querySelector("button").setPointerCapture(event.pointerId)
  const move = moveEvent => {
    const dx = moveEvent.clientX - startX
    const dy = moveEvent.clientY - startY
    if (!moved && Math.hypot(dx, dy) < 3) return
    moved = true
    const canvas = document.querySelector('#canvas')
    const scale = Number(canvas.dataset.scale)
    step.x = Math.max(8, Math.min(canvas.clientWidth / scale - node.offsetWidth, originX + dx / scale))
    step.y = Math.max(8, Math.min(canvas.clientHeight / scale - node.offsetHeight, originY + dy / scale))
    node.style.setProperty('--x', `${step.x}px`)
    node.style.setProperty('--y', `${step.y}px`)
    drawConnections()
  }
  const finish = () => {
    node.removeEventListener('pointermove', move)
    node.removeEventListener('pointerup', finish)
    node.removeEventListener('pointercancel', finish)
    node.classList.remove('moving')
    if (moved) {persist();drawConnections()}
  }
  node.classList.add('moving')
  node.addEventListener('pointermove', move)
  node.addEventListener('pointerup', finish)
  node.addEventListener('pointercancel', finish)
}

function drawConnections() {
  const canvas = document.querySelector('#canvas')
  const svg = document.querySelector('#connections')
  if (!canvas || !svg) return
  svg.setAttribute('viewBox', `0 0 ${canvas.clientWidth} ${canvas.clientHeight}`)
  const nodes = [...document.querySelectorAll('.node')]
  if (nodes.length < 2) { svg.innerHTML = ''; return }
  const points = nodes.map(node => ({
    left: parseFloat(node.style.getPropertyValue('--x')),
    right: parseFloat(node.style.getPropertyValue('--x')) + node.offsetWidth,
    y: parseFloat(node.style.getPropertyValue('--y')) + node.offsetHeight / 2
  }))
  svg.innerHTML=state.steps.map((step,i)=>step.after.map(id=>{
    const from=points[state.steps.findIndex(s=>s.id===id)]
    const to=points[i]
    const mid=(from.right+to.left)/2
    return `<path d="M${from.right} ${from.y} C${mid} ${from.y} ${mid} ${to.y} ${to.left} ${to.y}" fill="none" stroke="#70847a" stroke-width="2"/>`
  }).join('')).join('')
}

function slug(flow=state){
  return workflowSlug(flow)
}

function createAuditWorkflow(){
  const flows=[state,...others]
  const base='Revisar código e segurança'
  let name=base
  for(let n=2;flows.some(flow=>slug(flow)===slug({name}));n++) name=base+' '+n
  const definitions=[
    ['Revisar qualidade do código','engenheiro-software',null,'Avalie arquitetura, legibilidade e manutenção dentro do escopo informado. Registre achados, evidências e recomendações.'],
    ['Revisar controles de segurança','auditor-seguranca',null,'Faça uma revisão defensiva dos controles aplicáveis por leitura do código e da configuração. Registre evidências, impacto e correções.'],
    ['Consolidar relatório','redator','sintese-de-pesquisa','Reúna os achados das duas etapas. Priorize as correções e indique o que não foi verificado.']
  ]
  const steps=[]
  for(const [title,agent,skill,notes] of definitions){
    steps.push(entity({
      title,agent_id:library.agents.find(row=>row.name===agent)?.id??null,
      skill_id:library.skills.find(row=>row.name===skill)?.id??null,
      persona_id:null,role:'',tone:'blue',
      after:steps.length===2?steps.map(step=>step.id):[],
      deliverable_type:steps.length===2?'':'auditoria-codigo',deliverable_notes:notes
    }))
  }
  const next=entity({name,description:'Revisar o repositório e entregar um relatório em Markdown com achados de código e segurança.',steps})
  try { saved.save({library,current:next,others:flows}) }
  catch(error){toast(error.message);return}
  others=flows
  state=next
  editingWorkflow=true
  selectedId=steps[0].id
  zoom=100
  render('#step-title')
}

function templateDraft(template,reuse){
  const resources=structuredClone(library)
  const flow=createTemplate(template,resources)
  const flows=[state,...others]
  for(let number=2;;number++){
    const existing=flows.find(item=>slug(item)===slug(flow))
    if(!existing) return {flow,resources}
    if(reuse && existing.steps.every(validStep) && compile(existing)===compileWorkflow(flow,resources)){
      return {flow:existing,resources:library}
    }
    flow.name=template.name+' '+number
  }
}

function customizeTemplate(template){
  const {flow,resources}=templateDraft(template,false)
  const previous=[state,...others]
  try { saved.save({library:resources,current:flow,others:previous}) }
  catch(error){toast(error.message);return}
  library=resources
  others=previous
  state=flow
  selectedId=flow.steps[0].id
  zoom=100
  editingWorkflow=true
  render('#step-title')
  toast('Cópia salva em Meus workflows.')
}

async function removeWorkflow(flow){
  if(!confirm('Excluir "'+flow.name+'" dos workflows salvos? Arquivos já instalados nas pastas de projeto continuarão lá.')) return
  const previous=[state,...others]
  let next=[...previous].filter(item=>item.id!==flow.id)
  if(!next.length){
    next=[entity({name:'Meu workflow',description:'',steps:[entity({
      title:'Primeira etapa',agent_id:null,skill_id:null,persona_id:null,role:'',after:[]
    })]})]
  }
  try {
    saved.save({library,current:next[0],others:next.slice(1)})
    state=next[0]
    others=next.slice(1)
    selectedId=state.steps[0]?.id
    refreshCatalog?.([state,...others])
    await forgetWorkflowInstallations(previous,slug,flow.id)
    toast('Workflow removido. Os arquivos instalados permanecem nas pastas.')
  } catch(error){toast(error.message)}
}

async function prepareWorkflow(origin,model=null,selected=state,initialContext={}){
  origin.disabled=true
  try{
    const {flow,resources}=model?templateDraft(model,true):{flow:selected,resources:library}
    const template=model??templates.find(item=>item.id===flow.template_id)
    const flows=[state,...others]
    const [{openWorkflowReview},{installWorkflow,linkProject,saveWorkflowImages},projects]=await Promise.all([
      import('./WorkflowReview.jsx'),import('./projects.js'),projectStore(flows,slug,'getAll').catch(()=>[])
    ])
    if(!origin.isConnected) return
    const issues=flow.steps.flatMap((step,i)=>model||validStep(step)?[]:[
      'Etapa '+(i+1)+' · '+(step.title||'Sem nome')+' — confira a tarefa, o agente e os vínculos.'
    ])
    if(!flow.steps.length) issues.push('Adicione ao menos uma etapa.')
    const command='$'+slug(flow)+' '
    const linked=projects.filter(project=>project.handle)
    const compiled=issues.length?'':compileWorkflow(flow,resources)
    origin.disabled=false
    openWorkflowReview({
      origin,flow,issues,command,projectOptions:linked.map(project=>[project.id,project.name]),
      template,compiled:issues.length?'':compileWorkflow(flow,resources,{inChat:true}),initialContext,
      agents:Object.fromEntries(resources.agents.map(agent=>[agent.id,agent])),
      skillNames:Object.fromEntries(resources.skills.map(skill=>[skill.id,skill.name])),
      onLink:()=>linkProject(flows,slug),
      onContinue:(id,context)=>prepareWorkflow(origin,templates.find(item=>item.id===id),state,context),
      onDownload:()=>downloadWorkflow(compiled),
      onSaveImages:async (id,images)=>{
        const projects=await projectStore(flows,slug,'getAll')
        const project=projects.find(item=>item.id===id)
        if(!project?.handle) throw Error('Vincule a pasta novamente.')
        return saveWorkflowImages(project.handle,images)
      },
      onInstall:async id=>{
        const projects=await projectStore(flows,slug,'getAll')
        const project=projects.find(item=>item.id===id)
        if(!project?.handle) throw Error('Vincule a pasta novamente.')
        if(!flows.includes(flow)){
          saved.save({library:resources,current:state,others:[flow,...others]})
          library=resources
          others.unshift(flow)
          flows.push(flow)
          refreshCatalog?.([state,...others])
        }
        return installWorkflow(project,flow,{flows,slug,compile})
      }
    })
  }catch(error){
    toast(error.message)
  }finally{
    origin.disabled=false
  }
}

function downloadWorkflow(body){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([body],{type:'text/markdown'}))
  link.download='SKILL.md'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

let toastTimer
function toast(message,skillSuccess=false) {
  const el=document.querySelector('.toast')
  if(!el) return
  el.textContent=message
  el.classList.toggle('skill-success',skillSuccess)
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>el.classList.remove('show'),2600)
}

window.addEventListener('resize', () => setZoom(zoom))
render()
migrateProjects([state,...others],slug).catch(error=>toast('Projetos: '+error.message))
if (/[?#&](code|access_token)=/.test(window.location.search + window.location.hash)) {
  import('./CloudVault.jsx').then(({ openCloudVault }) =>
    openCloudVault({
      flows: [state, ...others],
      slug,
      origin: document.querySelector('#open-vault'),
      onRestored: reloadFromStorage
    })
  ).catch(() => {})
}

function compile(flow){
  return compileWorkflow(flow,library)
}
