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
        <a class="brand-mark" href="#" aria-label="Oficina"><span></span></a>
        <div class="rail-links">
          ${Object.entries({ Skills: 'skills', Agentes: 'agents', 'Personas Sintéticas': 'personas', Workflows: 'workflows' }).map(([label, icon]) => `
            <button class="rail-link ${activeSection === label ? 'active' : ''}" data-section="${label}" aria-label="${label}">
              ${icons[icon]}<span>${label === 'Personas Sintéticas' ? 'Personas' : label}</span>
            </button>`).join('')}
        </div>
        <div class="rail-bottom"><span class="avatar">J</span></div>
      </nav>

      <aside class="library">
        <div class="library-head">
          <div><h2>${activeSection}</h2><p>${activeSection === 'Workflows' ? `${state.steps.length - 1} etapas conectadas` : `${collections[activeSection]?.length || 0} itens na biblioteca`}</p></div>
          <button class="icon-button dark" id="new-item" aria-label="Novo">${icons.plus}</button>
        </div>
        ${activeSection === 'Workflows' ? `
          <button class="workflow-tile selected" id="workflow-tile">
            <span class="eyebrow lime">Workflow</span><strong>${esc(state.name)}</strong><span>${esc(state.description)}</span>
            <span class="tile-meta"><i></i> ${state.steps.length} etapas <b>·</b> atualizado agora</span>
          </button>
          <div class="library-tip"><span class="tip-icon">✳</span><p>Guarde um processo que funciona. Reutilize com um novo briefing.</p></div>
        ` : (collections[activeSection] || []).map((item, i) => `
          <button class="resource-card" data-resource="${esc(item[0])}">
            <span class="resource-symbol ${['mint','peach','blue'][i % 3]}">${activeSection === 'Skills' ? '✳' : activeSection === 'Agentes' ? '◉' : '◎'}</span>
            <span class="resource-copy"><strong>${esc(item[0])}</strong><span>${esc(item[1])}</span><small>${esc(item[2])}</small></span>
            <span class="resource-count">${esc(item[3])}</span>
          </button>`).join('')}
        <div class="workspace-path"><span class="path-dot"></span><span>Workspace</span><code>~/design/agent-studio</code></div>
      </aside>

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
      <div class="title-block"><span class="eyebrow lime">Workflow</span><h1>${esc(state.name)}</h1><p>${esc(state.description)}</p></div>
      <div class="top-actions"><button class="button soft" id="add-step">${icons.plus}<span>Etapa</span></button><button class="button danger" id="delete-step">Excluir</button><button class="button primary" id="save">Salvar</button></div>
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
          <div class="run-top"><span class="run-orb">✳</span><span class="eyebrow">PRÓXIMO PASSO</span></div>
          <h2>Leve este fluxo para o seu projeto</h2>
          <p>Este protótipo organiza as etapas. A execução local com Codex ou Claude será conectada depois.</p>
          <div class="command-label">ESTRUTURA DO FLUXO</div>
          <div class="command">${state.steps.map((step, i) => `<span>${String(i + 1).padStart(2,'0')}</span> ${esc(step.title)}`).join('<br>')}</div>
          <button class="button primary full" id="export">Preparar arquivo de workflow <span>↗</span></button>
          <div class="integration-state"><span class="state-icon">i</span><span><strong>Modo protótipo</strong><br>Sem chamada a modelos ou serviços externos</span></div>
        </section>
        <section class="edit-panel">
          <div class="panel-heading"><div><span class="eyebrow">ETAPA SELECIONADA</span><h3>${selected ? esc(selected.title) : 'Nenhuma etapa'}</h3></div><button class="icon-button light" id="step-menu" aria-label="Opções da etapa">${icons.dots}</button></div>
          ${selected ? `<label class="field-label">Nome da etapa<input id="step-title" value="${esc(selected.title)}" /></label>
          <label class="field-label">Agente<select id="step-agent">${['pesquisador-ux','avaliador-ux','redator','estrategista-de-produto'].map(x => `<option ${selected.agent === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
          <label class="field-label">Persona sintética<select id="step-persona"><option value="">Nenhuma</option>${['gestora-ocupada','analista-iniciante','cliente-cauteloso'].map(x => `<option ${selected.persona === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
          <label class="field-label">Skill<select id="step-skill"><option value="">Nenhuma</option>${['analise-heuristica','sintese-de-pesquisa','roteiro-de-entrevista'].map(x => `<option ${selected.skill === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
          <p class="edit-hint">As alterações ficam neste navegador até você salvar o fluxo.</p>` : '<p class="empty-copy">Adicione uma etapa para começar a montar o fluxo.</p>'}
        </section>
      </aside>
    </div>`
}

function nodeHTML(step, i) {
  const total = state.steps.length
  const positions = total <= 3
    ? [[72, 80], [72, 295], [410, 188]]
    : Array.from({ length: total }, (_, index) => index === total - 1
      ? [410, 205]
      : [72, 35 + (index * 350) / Math.max(1, total - 2)])
  const [defaultX, defaultY] = positions[i] || [72, 35]
  const x = Number.isFinite(step.x) ? step.x : defaultX
  const y = Number.isFinite(step.y) ? step.y : defaultY
  return `<article class="node ${selectedId === step.id ? 'chosen' : ''}" data-node="${step.id}" style="--x:${x}px;--y:${y}px;--tone:var(--${step.tone || 'blue'})">
    <button class="node-content" data-select="${step.id}"><strong>${esc(step.title)}</strong>
      ${step.agent ? `<span class="node-chip"><i class="dot ${step.tone || 'blue'}"></i>${esc(step.agent)}</span>` : ''}
      ${step.persona ? `<span class="node-chip"><i class="dot ${step.tone || 'purple'}"></i>${esc(step.persona)} ${step.role ? `<em>${esc(step.role)}</em>` : ''}</span>` : ''}
      ${step.skill ? `<span class="skill-chip">${esc(step.skill)}</span>` : ''}
    </button><span class="port input"></span><span class="port output"></span>
  </article>`
}

function renderCollection() {
  const items = collections[activeSection] || []
  return `<header class="topbar collection-top"><div class="title-block"><span class="eyebrow lime">BIBLIOTECA</span><h1>${activeSection}</h1><p>Peças reutilizáveis para dar consistência ao seu trabalho de design e pesquisa.</p></div><button class="button primary" id="new-item-main">${icons.plus} Novo ${activeSection === 'Personas Sintéticas' ? 'perfil' : activeSection === 'Skills' ? 'skill' : 'agente'}</button></header>
  <section class="collection-content"><div class="collection-intro"><div><span class="eyebrow">SUA BIBLIOTECA</span><h2>${items.length} ${activeSection.toLowerCase()} prontos para usar</h2></div><button class="button soft">Todos <span>⌄</span></button></div><div class="resource-grid">${items.map((item, i) => `<article class="resource-large"><span class="resource-symbol ${['mint','peach','blue'][i % 3]}">${activeSection === 'Skills' ? '✳' : activeSection === 'Agentes' ? '◉' : '◎'}</span><span class="resource-tag">${esc(item[2])}</span><h3>${esc(item[0])}</h3><p>${esc(item[1])}</p><div class="large-footer"><span>${activeSection === 'Skills' ? 'Usado em' : 'Incluído em'} <b>${item[3]} workflows</b></span><button class="icon-button light" aria-label="Abrir">${icons.arrow}</button></div></article>`).join('')}</div><div class="collection-note"><span>✳</span><p>Estas peças de demonstração mostram como sua biblioteca pode apoiar workflows consistentes. Edição completa entra na próxima etapa.</p></div></section>`
}

function bindEvents() {
  document.querySelectorAll('[data-section]').forEach(button => button.addEventListener('click', () => { activeSection = button.dataset.section; render() }))
  document.querySelectorAll('[data-select]').forEach(button => button.addEventListener('click', () => { selectedId = button.dataset.select; render() }))
  document.querySelectorAll('.node').forEach(node => node.addEventListener('pointerdown', startNodeDrag))
  document.querySelectorAll('[data-resource]').forEach(button => button.addEventListener('click', () => toast(`“${button.dataset.resource}” está disponível na biblioteca.`)))
  document.querySelector('#add-step')?.addEventListener('click', addStep)
  document.querySelector('#delete-step')?.addEventListener('click', deleteStep)
  document.querySelector('#new-item')?.addEventListener('click', () => activeSection === 'Workflows' ? toast('Criação de workflow entra na próxima etapa.') : toast('Criação de recurso entra na próxima etapa.'))
  document.querySelector('#new-item-main')?.addEventListener('click', () => toast('Criação de recurso entra na próxima etapa.'))
  document.querySelector('#save')?.addEventListener('click', () => { localStorage.setItem('oficina-workflow', JSON.stringify(state)); toast('Workflow salvo neste navegador.') })
  document.querySelector('#export')?.addEventListener('click', exportWorkflow)
  document.querySelector('#step-menu')?.addEventListener('click', deleteStep)
  document.querySelector('#zoom-in')?.addEventListener('click', () => setZoom(Math.min(140, zoom + 10)))
  document.querySelector('#zoom-out')?.addEventListener('click', () => setZoom(Math.max(70, zoom - 10)))
  document.querySelector('#fit')?.addEventListener('click', () => setZoom(100))
  document.querySelector('#step-title')?.addEventListener('input', event => updateSelected('title', event.target.value))
  document.querySelector('#step-agent')?.addEventListener('change', event => updateSelected('agent', event.target.value))
  document.querySelector('#step-persona')?.addEventListener('change', event => updateSelected('persona', event.target.value))
  document.querySelector('#step-skill')?.addEventListener('change', event => updateSelected('skill', event.target.value))
  drawConnections()
}

function addStep() {
  const step = { id: `s${Date.now()}`, title: 'Nova etapa', agent: 'pesquisador-ux', persona: '', skill: '', role: '', tone: 'blue' }
  state.steps.splice(Math.max(0, state.steps.length - 1), 0, step)
  selectedId = step.id
  render()
}

function deleteStep() {
  if (state.steps.length <= 1) return toast('O workflow precisa ter ao menos uma etapa.')
  const at = state.steps.findIndex(step => step.id === selectedId)
  state.steps = state.steps.filter(step => step.id !== selectedId)
  selectedId = state.steps[Math.max(0, at - 1)]?.id || state.steps[0]?.id
  render()
}

function updateSelected(key, value) {
  const step = state.steps.find(item => item.id === selectedId)
  if (!step) return
  step[key] = value
  if (key === 'title') {
    document.querySelector(`.node[data-node="${selectedId}"] strong`).textContent = value
    document.querySelector('.panel-heading h3').textContent = value
    document.querySelector('.command').innerHTML = state.steps.map((item, i) => `<span>${String(i + 1).padStart(2,'0')}</span> ${esc(item.title)}`).join('<br>')
  }
}

function setZoom(value) { zoom = value; document.querySelector('#zoom-value').textContent = `${zoom}%`; const scale = `scale(${zoom / 100})`; document.querySelector('#node-layer').style.transform = scale; document.querySelector('#connections').style.transform = scale; drawConnections() }

function startNodeDrag(event) {
  if (event.button !== 0) return
  const node = event.currentTarget
  const step = state.steps.find(item => item.id === node.dataset.node)
  if (!step) return
  const startX = event.clientX
  const startY = event.clientY
  const originX = parseFloat(node.style.getPropertyValue('--x'))
  const originY = parseFloat(node.style.getPropertyValue('--y'))
  let moved = false
  node.setPointerCapture(event.pointerId)
  const move = moveEvent => {
    const dx = moveEvent.clientX - startX
    const dy = moveEvent.clientY - startY
    if (!moved && Math.hypot(dx, dy) < 3) return
    moved = true
    const canvas = document.querySelector('#canvas')
    const scale = zoom / 100
    step.x = Math.max(8, Math.min(canvas.clientWidth - node.offsetWidth, originX + dx / scale))
    step.y = Math.max(8, Math.min(canvas.clientHeight - node.offsetHeight, originY + dy / scale))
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

window.addEventListener('resize', drawConnections)
render()
