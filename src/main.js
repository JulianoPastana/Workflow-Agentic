import './style.css'

const icons = {
  skills: '<svg viewBox="0 0 24 24"><path d="M12 3.5 14.4 9l5.9.5-4.5 3.9 1.4 5.7L12 16l-5.2 3.1 1.4-5.7-4.5-3.9L9.6 9 12 3.5Z"/></svg>',
  agents: '<svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M9 12h.01M15 12h.01M9 16h6M12 4v3"/></svg>',
  personas: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5a3 3 0 0 1 0 6m1.5 3.5a5 5 0 0 1 3 4.5"/></svg>',
  workflows: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><path d="M10 6.5h2a2 2 0 0 1 2 2v5.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>'
}

const seed = {
  name: 'validar-feature',
  description: 'Valida uma proposta de feature com entrevista sintética, análise heurística e relatório final',
  steps: [
    { id: 's1', title: 'Entrevista sintética', agent: 'pesquisador-ux', persona: 'gestora-ocupada', skill: '', role: 'simula', tone: 'blue' },
    { id: 's2', title: 'Análise heurística', agent: 'avaliador-ux', persona: 'gestora-ocupada', skill: 'analise-heuristica', role: 'contexto', tone: 'purple' },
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

let state = loadWorkflow()
let activeSection = 'Workflows'
let selectedId = state.steps[0]?.id
let zoom = 100

function loadWorkflow() {
  try { return JSON.parse(localStorage.getItem('oficina-workflow')) || structuredClone(seed) }
  catch { return structuredClone(seed) }
}

function esc(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
}

function render() {
  const selected = state.steps.find(step => step.id === selectedId) || state.steps[0]
  selectedId = selected?.id
  document.querySelector('#app').innerHTML = `
    <div class="shell">
      <nav class="rail" aria-label="Navegação principal">
        <img class="signature" src="/brand.svg" alt="pastana.design">
        <div class="rail-links">
          ${Object.entries({ Skills: 'skills', Agentes: 'agents', 'Personas Sintéticas': 'personas', Workflows: 'workflows' }).map(([label, icon]) => `
            <button class="rail-link ${activeSection === label ? 'active' : ''}" data-section="${label}" aria-label="${label}">
              ${icons[icon]}<span>${label === 'Personas Sintéticas' ? 'Personas' : label}</span>
            </button>`).join('')}
        </div>
        <div class="local">Oficina · Workflow Studio</div>
      </nav>

      <main class="main-area">
        ${activeSection === 'Workflows' ? renderWorkflow(selected) : renderCollection()}
      </main>
    </div>
    <div class="toast" role="status" aria-live="polite"></div>`
  bindEvents()
}

function renderWorkflow(selected) {
  return `
    <header class="topbar">
      <div class="title-block"><span class="eyebrow lime">Oficina / Workflow</span><h1>${esc(state.name)}</h1><p>${esc(state.description)}</p></div>
      <div class="top-actions"><button class="button soft" id="add-step">${icons.plus}<span>Etapa</span></button><button class="button primary" id="save">Salvar fluxo</button></div>
    </header>
    <div class="work-area">
      <section class="canvas-wrap" aria-label="Canvas do workflow">
        <div class="canvas" id="canvas"><div class="canvas-grid"></div>
          <svg class="connections" id="connections" aria-hidden="true"></svg>
          <div class="node-layer" id="node-layer">${state.steps.map((step, i) => nodeHTML(step, i)).join('')}</div>
          <div class="zoom-controls"><button id="zoom-in" aria-label="Aumentar zoom">+</button><span id="zoom-value">${zoom}%</span><button id="zoom-out" aria-label="Diminuir zoom">−</button><button id="fit" aria-label="Ajustar canvas">⛶</button></div>
          <div class="canvas-label"><span class="live-dot"></span> Canvas de etapas <span>·</span> ${state.steps.length} etapas</div>
        </div>
      </section>
      <aside class="inspector">
        <section class="run-card">
          <span class="eyebrow">Resumo do workflow</span>
          <h2>${state.steps.length}${state.steps.length===1?" etapa":" etapas"}</h2>
          <div class="command">${state.steps.map((step,i)=>`<span>${String(i+1).padStart(2,"0")}</span> ${esc(step.title)}`).join('<br>')}</div>
          <button class="button full" id="export">Exportar Markdown ↓</button>
          <p>O arquivo descreve o fluxo. A execução por IA ainda não está disponível.</p>
        </section>
        <section class="edit-panel">
          <div class="panel-heading"><div><span class="eyebrow">ETAPA SELECIONADA</span><h3>${selected ? esc(selected.title) : 'Nenhuma etapa'}</h3></div></div>
          ${selected ? `<label class="field-label">Nome da etapa<input id="step-title" value="${esc(selected.title)}" /></label>
          <label class="field-label">Agente<select id="step-agent">${['pesquisador-ux','avaliador-ux','redator','estrategista-de-produto'].map(x => `<option ${selected.agent === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
          <label class="field-label">Persona sintética<select id="step-persona"><option value="">Nenhuma</option>${['gestora-ocupada','analista-iniciante','cliente-cauteloso'].map(x => `<option ${selected.persona === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
          <label class="field-label">Skill<select id="step-skill"><option value="">Nenhuma</option>${['analise-heuristica','sintese-de-pesquisa','roteiro-de-entrevista'].map(x => `<option ${selected.skill === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
          <button id="delete-step" class="remove" ${state.steps.length===1?"disabled":""}>Excluir etapa</button>` : '<p class="empty-copy">Adicione uma etapa para começar a montar o fluxo.</p>'}
        </section>
      </aside>
    </div>`
}

function nodeHTML(step, i) {
  const rows = Math.max(1,state.steps.length-1)
  const last = i === rows
  const defaultX = last ? 356 : 0
  const defaultY = last ? (rows-1)*102 : i*204
  const x = Number.isFinite(step.x) ? step.x : defaultX
  const y = Number.isFinite(step.y) ? step.y : defaultY
  return `<article class="node ${selectedId === step.id ? 'chosen' : ''}" data-node="${step.id}" style="--x:${x}px;--y:${y}px;--tone:var(--${step.tone || 'blue'})">
    <button class="node-content" aria-pressed="${selectedId===step.id}" data-select="${step.id}"><small>ETAPA ${String(i+1).padStart(2,"0")}</small><strong>${esc(step.title)}</strong>
      ${step.agent ? `<span class="node-chip"><i class="dot ${step.tone || 'blue'}"></i>${esc(step.agent)}</span>` : ''}
      ${step.persona ? `<span class="node-chip"><i class="dot ${step.tone || 'purple'}"></i>${esc(step.persona)} ${step.role ? `<em>${esc(step.role)}</em>` : ''}</span>` : ''}
      ${step.skill ? `<span class="skill-chip">${esc(step.skill)}</span>` : ''}
    </button><span class="port input"></span><span class="port output"></span>
  </article>`
}

function renderCollection() {
  const items = collections[activeSection]
  return `<header class="topbar"><div class="title-block"><span class="eyebrow">Oficina / Biblioteca</span>
    <h1>${activeSection}</h1><p>Recursos de exemplo disponíveis no editor de etapas.</p></div></header>
    <section class="resources">${items.map(([name,description,type],i)=>`
      <article><small>0${i+1} / ${esc(type)}</small><h2>${esc(name)}</h2><p>${esc(description)}</p></article>
    `).join('')}</section>`
}

function bindEvents() {
  document.querySelectorAll('[data-section]').forEach(button => button.addEventListener('click', () => { activeSection = button.dataset.section; render() }))
  document.querySelectorAll('[data-select]').forEach(button => button.addEventListener('click', () => { selectedId = button.dataset.select; render(); document.querySelector('.chosen button').focus({preventScroll:true}) }))
  document.querySelectorAll('.node').forEach(node => node.addEventListener('pointerdown', startNodeDrag))
  document.querySelector('#add-step')?.addEventListener('click', addStep)
  document.querySelector('#delete-step')?.addEventListener('click', deleteStep)
  document.querySelector('#save')?.addEventListener('click', () => { localStorage.setItem('oficina-workflow', JSON.stringify(state)); toast('Workflow salvo neste navegador.') })
  document.querySelector('#export')?.addEventListener('click', exportWorkflow)
  document.querySelector('#zoom-in')?.addEventListener('click', () => setZoom(Math.min(140, zoom + 10)))
  document.querySelector('#zoom-out')?.addEventListener('click', () => setZoom(Math.max(70, zoom - 10)))
  document.querySelector('#fit')?.addEventListener('click', () => setZoom(100))
  document.querySelector('#step-title')?.addEventListener('input', event => updateSelected('title', event.target.value))
  document.querySelector('#step-agent')?.addEventListener('change', event => updateSelected('agent', event.target.value))
  document.querySelector('#step-persona')?.addEventListener('change', event => updateSelected('persona', event.target.value))
  document.querySelector('#step-skill')?.addEventListener('change', event => updateSelected('skill', event.target.value))
  if (document.querySelector('#canvas')) setZoom(zoom)
}

function addStep() {
  const step = { id: `s${Date.now()}`, title: 'Nova etapa', agent: 'pesquisador-ux', persona: '', skill: '', role: '', tone: 'blue' }
  state.steps.splice(Math.max(0, state.steps.length - 1), 0, step)
  selectedId = step.id
  render()
}

function deleteStep() {
  if (state.steps.length <= 1) return toast('O workflow precisa ter ao menos uma etapa.')
  if (!confirm("Excluir a etapa selecionada?")) return
  const at = state.steps.findIndex(step => step.id === selectedId)
  state.steps = state.steps.filter(step => step.id !== selectedId)
  selectedId = state.steps[Math.max(0, at - 1)]?.id || state.steps[0]?.id
  render()
}

function updateSelected(key, value) {
  const step = state.steps.find(item => item.id === selectedId)
  if (!step) return
  step[key] = value
  if (key !== "title") {
    const index = state.steps.indexOf(step)
    const node = document.querySelector('.chosen')
    const template = document.createElement('template')
    template.innerHTML = nodeHTML(step,index)
    node.querySelector('button').innerHTML = template.content.querySelector('button').innerHTML
    setZoom(zoom)
    return
  }
  if (key === 'title') {
    document.querySelector(`.node[data-node="${selectedId}"] strong`).textContent = value
    setZoom(zoom)
    document.querySelector('.panel-heading h3').textContent = value
    document.querySelector('.command').innerHTML = state.steps.map((item, i) => `<span>${String(i + 1).padStart(2,'0')}</span> ${esc(item.title)}`).join('<br>')
  }
}

function setZoom(value) {
  const canvas = document.querySelector('#canvas')
  if (!canvas) return
  zoom = value
  const nodes = [...canvas.querySelectorAll('.node')]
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
    if (moved) drawConnections()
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
  const target = points.at(-1)
  svg.innerHTML = points.slice(0, -1).map(point => {
    const mid = Math.round((point.right + target.left) / 2)
    return `<path d="M ${point.right} ${point.y} H ${mid} V ${target.y} H ${target.left}" fill="none" stroke="#aaa89f" stroke-width="1.4"/><circle cx="${target.left}" cy="${target.y}" r="3" fill="#fff" stroke="#8e8a80"/>`
  }).join('')
}

function exportWorkflow() {
  const body = `# ${state.name}\n\n${state.description}\n\n> Rascunho local de workflow. Esta exportação não executa agentes nem modelos.\n\n${state.steps.map((step, i) => `## ${i + 1}. ${step.title}\n\n- Agente: ${step.agent || '—'}\n- Persona sintética: ${step.persona || '—'}\n- Skill: ${step.skill || '—'}\n`).join('\n')}`
  const url = URL.createObjectURL(new Blob([body], { type: 'text/markdown;charset=utf-8' }))
  const link = document.createElement('a'); link.href = url; link.download = `${state.name}.md`; link.click(); URL.revokeObjectURL(url)
  toast('Arquivo de estrutura preparado. Ainda não é uma skill executável.')
}

let toastTimer
function toast(message) { const el = document.querySelector('.toast'); if (!el) return; el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600) }

window.addEventListener('resize', () => setZoom(zoom))
render()
