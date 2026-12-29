import { DEFAULT_WORKFLOW, slugify, validateWorkflow } from "/shared/workflow.mjs";
import { ROUTINE_TEMPLATES, renderRunPrompt } from "/shared/routines.mjs";

const STORAGE_KEY = "flow-agents.workspace.v2";
const viewContent = document.querySelector("#viewContent");
const fileInput = document.querySelector("#fileInput");
const toast = document.querySelector("#toast");
const agentDialog = document.querySelector("#agentDialog");
const stepDialog = document.querySelector("#stepDialog");
const installDialog = document.querySelector("#installDialog");
let workflow = structuredClone(DEFAULT_WORKFLOW);
let currentView = "workflows";
let currentAgentId = null;
let currentStepId = null;
let draftAgent;
let pendingNewAgent = false;
let toastTimer;
let skillManifestPromise;
let installRootPromise;

try {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    const candidate = JSON.parse(stored);
    if (validateWorkflow(candidate).length === 0) {
      const savedIds = new Set(candidate.skills.map(skill => skill.id));
      candidate.skills.push(...structuredClone(DEFAULT_WORKFLOW.skills.filter(skill => !savedIds.has(skill.id))));
      workflow = candidate;
    }
  }
} catch {
  showToast("Não foi possível ler os dados salvos. A configuração inicial foi carregada.");
}

function ph(name) {
  return `<svg class="ph" aria-hidden="true" focusable="false"><use href="/phosphor.svg#${name}"></use></svg>`;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function skillById(id) {
  return workflow.skills.find((skill) => skill.id === id) ?? null;
}

function agentById(id) {
  return workflow.agents.find((agent) => agent.id === id) ?? null;
}

function activeWorkflow() {
  return workflow.workflows.find((flow) => flow.id === workflow.activeWorkflowId) ?? workflow.workflows[0] ?? null;
}

function saveLocal() {
  try {
    const saved = structuredClone(workflow);
    for (const skill of saved.skills) delete skill.files;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    const state = document.querySelector("#savedState");
    if (state) state.innerHTML = '<i aria-hidden="true">' + ph("check") + '</i> Salvo neste navegador';
  } catch {
    const state = document.querySelector("#savedState");
    if (state) state.textContent = "Armazenamento indisponível";
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 3000);
}

function uniqueId(name, existing) {
  const base = slugify(name);
  let candidate = base;
  let suffix = 2;
  while (existing.some((item) => item.id === candidate)) {
    candidate = base.slice(0, 42) + "-" + suffix;
    suffix += 1;
  }
  return candidate;
}

function setView(view, flowId) {
  currentView = view;
  if (flowId && workflow.workflows.some((flow) => flow.id === flowId)) {
    workflow.activeWorkflowId = flowId;
  }
  renderApp();
  saveLocal();
}

function renderNavigation() {
  document.querySelector("#agentCount").textContent = workflow.agents.length;
  document.querySelector("#skillCount").textContent = workflow.skills.length;
  document.querySelector("#workflowCount").textContent = workflow.workflows.length;
  document.querySelectorAll(".primary-nav [data-view]").forEach((link) => {
    const selected = link.dataset.view === currentView;
    link.classList.toggle("active", selected);
    if (selected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  document.querySelector("#workflowNav").innerHTML = workflow.workflows.map((flow) => {
    const selected = currentView === "workflows" && flow.id === workflow.activeWorkflowId;
    return '<a class="workflow-nav-link ' + (selected ? "active" : "") + '" href="#workflows" data-view="workflows" data-flow="' + escapeHTML(flow.id) + '"><i aria-hidden="true"></i><span>' + escapeHTML(flow.name) + "</span></a>";
  }).join("");
}

function updateHeading() {
  const copy = {
    agents: ["Agentes para o seu trabalho", "Defina as responsabilidades, instruções e skills de cada papel."],
    skills: ["Skills da sua rotina", "Habilidades especializadas entram quando a tarefa pede. O catálogo mantém claro o que é local e o que depende de uma integração."],
    workflows: ["Caminhos de trabalho", "Escolha como começar o projeto e veja os handoffs que você conduz entre os agentes."],
  }[currentView];
  document.querySelector("#pageTitle").textContent = currentView==="workflows" ? activeWorkflow()?.name ?? "Caminhos" : copy[0];
  document.querySelector("#pageDescription").textContent = copy[1];
  document.querySelector("#breadcrumbCurrent").textContent = { agents: "Agentes", skills: "Skills", workflows: "Caminhos" }[currentView];
}

function skillPillMarkup(assignment) {
  const skill = skillById(assignment.skillId);
  if (!skill) return "";
  const type = skill.distribution === "extension" ? "external" : assignment.activation === "core" ? "core" : "optional";
  return '<span class="skill-pill ' + type + '" title="' + escapeHTML(skill.description) + '">' + escapeHTML(skill.name) + "</span>";
}

function renderAgents() {
  const cards = workflow.agents.map((agent) => {
    const icon = ({ "product-designer": "pencil-simple", "design-engineer": "code", reviewer: "checks" })[agent.id] ?? "robot";
    const skillMarkup = agent.skills.slice(0, 5).map(skillPillMarkup).join("");
    const extra = agent.skills.length > 5 ? '<span class="skill-pill more-pill">+' + (agent.skills.length - 5) + " mais</span>" : "";
    const activeCount = agent.skills.filter((assignment) => assignment.activation === "core").length;
    const persona = agent.kind === "persona";
    return '<article class="agent-card"><div class="agent-card-top"><span class="agent-avatar" aria-hidden="true">' + ph(persona ? "user-circle" : icon) + '</span><span class="agent-status">' + (persona ? "PERSONA SINTÉTICA" : "AGENTE DE TRABALHO") + '</span></div>' +
      "<h3>" + escapeHTML(agent.name) + "</h3><p class=\"agent-role\">" + escapeHTML(agent.role) + "</p><p class=\"agent-description\">" + escapeHTML(agent.description) +
      '</p><div class="card-divider"></div><span class="mini-label">SKILLS ASSOCIADAS</span><div class="skill-pills">' + (skillMarkup || '<span class="field-helper">Nenhuma skill associada</span>') + extra +
      '</div><div class="agent-card-footer"><span class="agent-skill-count">' + activeCount + ' centrais · ' + agent.skills.length + ' no total</span><button class="text-button" type="button" data-action="edit-agent" data-id="' + escapeHTML(agent.id) + '">Editar papel <span aria-hidden="true">' + ph("arrow-up-right") + '</span></button></div></article>';
  }).join("");
  viewContent.innerHTML = '<div class="section-header"><div class="section-heading"><h2>Uma equipe pequena, com responsabilidades claras</h2><p>O Designer de Produto organiza o problema, a copy, o fluxo e a direção visual; o Design Engineer constrói; o Revisor verifica o resultado com contexto.</p></div><div class="section-actions"><button class="button button-secondary" type="button" data-action="new-persona">' + ph("user-plus") + ' Persona sintética</button><button class="button button-secondary" type="button" data-action="new-agent">' + ph("plus") + ' Novo agente</button></div></div>' +
    '<div class="agent-grid">' + (cards || '<div class="flow-empty">Adicione um agente para começar.</div>') + '</div>' +
    '<aside class="routine-note"><span class="routine-note-icon" aria-hidden="true">' + ph("info") + '</span><p><strong>O projeto mantém o contexto.</strong> Cada agente deve ler a stack, componentes, decisões e referências existentes antes de propor mudanças. As passagens deixam objetivos e evidências explícitos; você escolhe quando avançar.</p></aside>';
}

function assignmentFor(agent, skillId) {
  return agent.skills.find((assignment) => assignment.skillId === skillId) ?? null;
}

function renderSkillCard(skill) {
  const assigned = workflow.agents.map((agent) => ({ agent, assignment: assignmentFor(agent, skill.id) })).filter((item) => item.assignment);
  const assignmentMarkup = assigned.map(({ agent, assignment }) => '<span class="assigned-agent">' + escapeHTML(agent.name) + (assignment.activation === "core" ? " · núcleo" : " · quando necessário") +
    '<button type="button" data-action="remove-skill" data-agent="' + escapeHTML(agent.id) + '" data-skill="' + escapeHTML(skill.id) + '" aria-label="Remover ' + escapeHTML(skill.name) + ' de ' + escapeHTML(agent.name) + '">' + ph("x") + '</button></span>').join("");
  const isExternal = skill.distribution === "extension";
  const isBlender = skill.id === "blender-product-fidelity";
  const requirements = skill.requirements.length ? '<p class="catalog-requirements">Requer: ' + escapeHTML(skill.requirements.join(" · ")) + "</p>" : "";
  const options = workflow.agents.map((agent) => '<option value="' + escapeHTML(agent.id) + '">' + escapeHTML(agent.name) + "</option>").join("");
  const addMarkup = workflow.agents.length ? '<div class="catalog-add"><select aria-label="Agente para ' + escapeHTML(skill.name) + '" data-assignment-agent="' + escapeHTML(skill.id) + '">' + options + '</select><select aria-label="Quando usar ' + escapeHTML(skill.name) + '" data-assignment-mode="' + escapeHTML(skill.id) + '"><option value="when-needed">Quando necessário</option><option value="core">Skill central</option></select><button class="small-add-button" type="button" data-action="add-skill" data-skill="' + escapeHTML(skill.id) + '">Associar</button></div>' : "";
  const distributionLabel = isExternal ? "Integração externa" : "Skill local";
  const outsideLabel = isBlender ? '<p class="catalog-standalone">Mantida na biblioteca para uso por fora dos agentes.</p>' : "";
  return '<article class="catalog-card" data-skill-search="' + escapeHTML((skill.name + " " + skill.description + " " + skill.category).toLowerCase()) + '"><div class="catalog-top"><div class="catalog-title-wrap"><span class="catalog-mark" aria-hidden="true">' + ph("stack") + '</span><div><h3>' + escapeHTML(skill.name) + '</h3><span class="catalog-category">' + escapeHTML(skill.category) + '</span></div></div><span class="distribution-badge ' + (isExternal ? "extension" : isBlender ? "outside" : "") + '">' + (isBlender ? "Biblioteca" : distributionLabel) + '</span></div><p class="catalog-description">' + escapeHTML(skill.description) + '</p>' + requirements +
    '<div class="catalog-assigned">' + (assignmentMarkup || '<span class="field-helper">Ainda sem agente associado</span>') + '</div>' + addMarkup + outsideLabel + '</article>';
}

function renderSkills() {
  const categories = [...new Set(workflow.skills.map((skill) => skill.category))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  viewContent.innerHTML = '<div class="section-header"><div class="section-heading"><h2>Biblioteca de skills</h2><p>Associe só as capacidades úteis a cada papel. “Quando necessário” mantém instruções especializadas fora das tarefas comuns.</p></div></div>' +
    '<div class="catalog-toolbar"><label class="search-wrap"><span aria-hidden="true">' + ph("magnifying-glass") + '</span><input class="search-input" id="skillSearch" type="search" placeholder="Buscar por nome ou função" aria-label="Buscar skills" /></label><select class="filter-select" id="skillCategory" aria-label="Filtrar por categoria"><option value="">Todas as categorias</option>' + categories.map((category) => '<option value="' + escapeHTML(category) + '">' + escapeHTML(category) + '</option>').join("") + '</select><span class="catalog-count" id="catalogCount">' + workflow.skills.length + ' skills</span></div><div class="skill-grid" id="skillGrid">' + workflow.skills.map(renderSkillCard).join("") + '</div>';
  document.querySelector("#skillSearch").addEventListener("input", filterSkillCards);
  document.querySelector("#skillCategory").addEventListener("change", filterSkillCards);
}

function filterSkillCards() {
  const query = document.querySelector("#skillSearch").value.trim().toLowerCase();
  const category = document.querySelector("#skillCategory").value;
  let visible = 0;
  document.querySelectorAll(".catalog-card").forEach((card, index) => {
    const skill = workflow.skills[index];
    const show = card.dataset.skillSearch.includes(query) && (!category || skill.category === category);
    card.hidden = !show;
    if (show) visible += 1;
  });
  document.querySelector("#catalogCount").textContent = visible + (visible === 1 ? " skill" : " skills");
}

function stepOwner(step) {
  if (step.type === "checkpoint") return step.role || "Sua decisão";
  const agent = agentById(step.agentId);
  return agent ? (agent.kind === "persona" ? "Persona · " : "") + agent.name : "Agente removido";
}

let selectedId, zoom = 100;

function renderWorkflows() {
  const flow = activeWorkflow();
  const e = escapeHTML;
  if (!flow) {
    viewContent.innerHTML = '<button class="button button-primary" data-action="new-flow">' + ph("plus") + ' Novo caminho</button>';
    return;
  }
  const { steps, connections } = flow;
  const selected = steps.find(s => s.id === selectedId) ?? steps[0];
  selectedId = selected?.id;
  const compact = matchMedia("(max-width: 620px)").matches;
  const positions = new Map(steps.map((s,i) => [s.id, {
    x: compact ? 40 : [40, 350, 350, 40][i % 4], y: compact ? 20+i*152 : 48 + Math.floor(i / 2) * 208
  }]));
  const height = compact ? steps.length*152 : Math.max(240, Math.ceil(steps.length / 2) * 208);
  const links = connections.map(({from,to,feedback,label}) => {
    const a = positions.get(from), b = positions.get(to);
    if (!a || !b) return "";
    const color = feedback ? "#b26024" : "#526dbd";
    const offset = feedback ? 22 : -12;
    let d;
    if (a.y === b.y) {
      const right = a.x < b.x;
      d = `M${a.x+(right?220:0)} ${a.y+56+offset} H${b.x+(right?0:220)}`;
    } else if (a.x === b.x && Math.abs(a.y-b.y) === (compact ? 152 : 208)) {
      const down = a.y < b.y;
      d = `M${a.x+110+offset} ${a.y+(down?112:0)} V${b.y+(down?0:112)}`;
    } else {
      const mid = a.x === b.x ? (a.x === 40 ? 14 : 596) : 305;
      d = `M${a.x+(mid>a.x?220:0)} ${a.y+56+offset} H${mid} V${b.y+56+offset} H${b.x+(mid>b.x?0:220)}`;
    }
    return `<path d="${d}" stroke="${color}" stroke-dasharray="${feedback?'5 5':'none'}" marker-end="url(#${feedback?'back':'next'})"><title>${e(label)}</title></path>`;
  }).join("");
  const nodes = steps.map((s,i) => {
    const {x,y} = positions.get(s.id);
    return `<button class="node ${s.type==='checkpoint'?'human':s.agentId==='reviewer'?'review':s.agentId==='design-engineer'?'build':''}" style="left:${x}px;top:${y}px" data-action="inspect" data-id="${e(s.id)}" aria-pressed="${s===selected}">
      <span><b>${String(i+1).padStart(2,'0')}</b>${e(stepOwner(s))}</span><strong>${e(s.name)}</strong></button>`;
  }).join("");
  const related = connections.filter(c => c.from===selectedId || c.to===selectedId).map(c => {
    const outgoing = c.from===selectedId;
    const other = steps.find(s=>s.id===(outgoing?c.to:c.from));
    if (!other) return "";
    return `<button class="relation" data-action="inspect" data-id="${e(other.id)}"><small>${c.feedback?(outgoing?'Retorno para':'Retorno de'):(outgoing?'Envia para':'Recebe de')} · ${e(c.label)}</small>${e(other.name)}</button>`;
  }).join("");
  viewContent.innerHTML = `<div class="studio">
    <div class="board">
      <div class="tools"><select aria-label="Caminho ativo" id="pathPicker">${workflow.workflows.map(f=>`<option value="${e(f.id)}" ${f===flow?'selected':''}>${e(f.name)}</option>`).join('')}</select>
      <button class="button button-secondary" data-action="new-flow">${ph("plus")} Caminho</button>
      <button class="button button-primary" data-action="prepare-run">Preparar trabalho</button>
      <div class="zoom"><button aria-label="Diminuir zoom" data-action="out">${ph("minus")}</button><button data-action="reset" title="Zoom original">${zoom}%</button><button aria-label="Aumentar zoom" data-action="in">${ph("plus")}</button></div></div>
      <div class="viewport" tabindex="0" aria-label="Mapa das etapas">
        <div class="map" style="width:${compact?300:610}px;height:${height}px;zoom:${zoom}%">
        <svg aria-hidden="true" width="${compact?300:610}" height="${height}" stroke-width="1.6" fill="none"><defs>
        ${['next','back'].map((id,i)=>`<marker id="${id}" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="${i?'#b26024':'#526dbd'}"/></marker>`).join('')}</defs>${links}</svg>${nodes}</div>
      </div>
      <div class="legend"><span>${ph("arrow-right")} Passagem de contexto</span><span>${ph("arrow-bend-up-left")} Ajustes</span></div>
      <div class="dock"><button data-action="add-step" data-type="agent">${ph("plus")} Agente ou persona</button><button data-action="add-step" data-type="checkpoint">${ph("plus")} Decisão humana</button></div>
    </div>
    <aside class="inspector" aria-label="Detalhes da etapa">
    ${selected?`<small>Etapa ${steps.indexOf(selected)+1} de ${steps.length} · ${e(stepOwner(selected))}</small>
    <h2>${e(selected.name)}</h2>
    <button class="button button-secondary" data-action="edit-step" data-id="${e(selected.id)}">${ph("pencil-simple")}Editar etapa e conexões</button>
    <h3>Brief</h3><p>${e(selected.brief)}</p><h3>Entrega</h3><p>${e(selected.deliverable)}</p>
    <h3>Conexões</h3>${related||'<p>Sem conexões.</p>'}`:''}
    </aside></div>`;
  document.querySelector('#pathPicker').onchange = event => setView('workflows',event.target.value);
  const viewport = viewContent.querySelector('.viewport');
  const fit = () => {
    const map = viewport.querySelector('.map');
    const scale = Math.min(1,viewport.clientWidth / (compact?300:610)) * zoom / 100;
    map.style.zoom = scale;
    const node = map.querySelector('[aria-pressed=true]');
    if (node) {
      viewport.scrollTop = (node.offsetTop+56)*scale - viewport.clientHeight/2;
      viewport.scrollLeft = (node.offsetLeft+110)*scale - viewport.clientWidth/2;
    }
  };
  fit();
  window.onresize = () => {
    if (compact !== matchMedia("(max-width: 620px)").matches) renderWorkflows();
    else fit();
  };
}

function renderApp() {
  window.onresize = null;
  document.body.classList.toggle("mapping",currentView==="workflows");
  if (workflow.activeWorkflowId && !workflow.workflows.some((flow) => flow.id === workflow.activeWorkflowId)) {
    workflow.activeWorkflowId = workflow.workflows[0]?.id;
  }
  renderNavigation();
  updateHeading();
  if (currentView === "skills") renderSkills();
  else if (currentView === "workflows") renderWorkflows();
  else renderAgents();
}

function renderAgentSkillEditor(agent) {
  document.querySelector("#agentSkillList").innerHTML = workflow.skills.map((skill) => {
    const assignment = assignmentFor(agent, skill.id);
    const defaultValue = assignment?.activation ?? "";
    const state = skill.distribution === "extension" ? "Integração externa" : "Portátil";
    return '<div class="agent-editor-row"><div class="agent-editor-skill"><strong>' + escapeHTML(skill.name) + '</strong><small>' + escapeHTML(skill.category) + ' · ' + state + '</small></div><span class="field-helper">' + escapeHTML(skill.description) + '</span><select data-agent-skill="' + escapeHTML(skill.id) + '" aria-label="Uso de ' + escapeHTML(skill.name) + '"><option value=""' + (!defaultValue ? " selected" : "") + '>Não associada</option><option value="core"' + (defaultValue === "core" ? " selected" : "") + '>Skill central</option><option value="when-needed"' + (defaultValue === "when-needed" ? " selected" : "") + '>Quando necessário</option></select></div>';
  }).join("");
}

function openAgentEditor(id, kind = "agent") {
  let agent = id ? agentById(id) : null;
  pendingNewAgent = !agent;
  if (!agent) {
    const persona = kind === "persona";
    agent = {
      id: uniqueId(persona ? "persona sintética" : "novo agente", workflow.agents),
      kind,
      name: persona ? "Persona sintética" : "Novo agente",
      role: persona ? "Perspectiva de pessoa usuária" : "Especialidade do agente",
      description: persona
        ? "Represente uma perspectiva específica sem tratar a simulação como pesquisa com pessoas reais."
        : "Descreva a responsabilidade e os limites deste agente.",
      instructions: persona
        ? "Use somente atributos, contexto e necessidades descritos neste perfil. Separe evidências fornecidas de hipóteses. Explique como uma decisão de interface pode afetar esta perspectiva e indique o que precisa ser validado com pessoas reais."
        : "Inspecione o contexto existente antes de propor mudanças. Separe fatos, hipóteses e decisões. Entregue próximos passos claros para a pessoa responsável.",
      skills: [],
    };
    draftAgent = agent;
  }
  currentAgentId = agent.id;
  document.querySelector("#agentDialogTitle").textContent = pendingNewAgent
    ? (agent.kind === "persona" ? "Criar persona sintética" : "Criar agente")
    : (agent.kind === "persona" ? "Editar persona sintética" : "Editar agente");
  document.querySelector("#agentId").value = agent.id;
  document.querySelector("#agentName").value = agent.name;
  document.querySelector("#agentRole").value = agent.role;
  document.querySelector("#agentKind").value = agent.kind === "persona" ? "persona" : "agent";
  document.querySelector("#agentDescription").value = agent.description;
  document.querySelector("#agentInstructions").value = agent.instructions;
  document.querySelector("#deleteAgent").hidden = pendingNewAgent || workflow.agents.length <= 1;
  const original = DEFAULT_WORKFLOW.agents.find(a=>a.id===id);
  const restore = document.querySelector("#restore");
  restore.hidden = !original;
  restore.onclick = () => {
    document.querySelector("#agentInstructions").value = original.instructions;
    renderAgentSkillEditor(original);
  };
  renderAgentSkillEditor(agent);
  agentDialog.showModal();
  document.querySelector("#agentName").focus();
  saveLocal();
}

function openStepEditor(stepId) {
  const flow = activeWorkflow();
  const step = flow?.steps.find((candidate) => candidate.id === stepId);
  if (!step) return;
  currentStepId = step.id;
  document.querySelector("#stepDialogTitle").textContent = step.name;
  document.querySelector("#stepId").value = step.id;
  document.querySelector("#stepName").value = step.name;
  document.querySelector("#stepBrief").value = step.brief;
  document.querySelector("#stepDeliverable").value = step.deliverable;
  document.querySelector("#stepAgent").innerHTML = workflow.agents.map((agent) => '<option value="' + escapeHTML(agent.id) + '"' + (agent.id === step.agentId ? " selected" : "") + '>' + escapeHTML((agent.kind === "persona" ? "Persona · " : "") + agent.name) + '</option>').join("");
  document.querySelector("#stepType").value = step.type;
  document.querySelector("#stepRole").value = step.role || "Sua decisão";
  updateStepTypeFields();
  const otherSteps = flow.steps.filter((candidate) => candidate.id !== step.id);
  const incoming = otherSteps.map((candidate) => {
    const checked = flow.connections.some((connection) => connection.from === candidate.id && connection.to === step.id && !connection.feedback);
    return '<label class="step-check-row"><input type="checkbox" data-incoming="' + escapeHTML(candidate.id) + '"' + (checked ? " checked" : "") + '><span>' + escapeHTML(candidate.name) + '</span></label>';
  }).join("") || '<span class="field-helper">Nenhuma outra etapa.</span>';
  const returns = otherSteps.map((candidate) => {
    const checked = flow.connections.some((connection) => connection.from === step.id && connection.to === candidate.id && connection.feedback);
    return '<label class="step-check-row"><input type="checkbox" data-return="' + escapeHTML(candidate.id) + '"' + (checked ? " checked" : "") + '><span>' + escapeHTML(candidate.name) + '</span></label>';
  }).join("") || '<span class="field-helper">Nenhuma outra etapa.</span>';
  document.querySelector("#stepIncoming").innerHTML = incoming;
  document.querySelector("#stepReturns").innerHTML = returns;
  document.querySelector("#deleteStep").hidden = flow.steps.length <= 1;
  stepDialog.showModal();
  document.querySelector("#stepName").focus();
}

function createFlow() {
  const dialog = document.querySelector("#templateDialog");
  document.querySelector("#templateList").innerHTML = ROUTINE_TEMPLATES.map(item => {
    const available = item.steps.every(step => step.type !== "agent" || agentById(step.agentId));
    return '<button class="template-choice" type="button" data-action="use-template" data-id="' +
      escapeHTML(item.id) + '"' + (available ? "" : " disabled") + '><strong>' + escapeHTML(item.name) +
      '</strong><span>' + escapeHTML(item.description) + (available ? "" : " Requer os três agentes padrão.") + '</span></button>';
  }).join("");
  dialog.showModal();
}

function createBlankFlow() {
  const agent = workflow.agents[0];
  const id = uniqueId("novo caminho", workflow.workflows);
  workflow.workflows.push({
    id,
    name: "Novo caminho de trabalho",
    description: "Descreva quando este caminho ajuda e quais resultados deve produzir.",
    steps: agent ? [{ id: "entendimento", name: "Entender o pedido", type: "agent", agentId: agent.id, brief: "Registre o objetivo, as referências, as decisões existentes e as perguntas em aberto.", deliverable: "Contexto claro e próximos passos para o papel responsável.", x: 80, y: 180 }] : [],
    connections: [],
  });
  workflow.activeWorkflowId = id;
  currentView = "workflows";
  renderApp();
  saveLocal();
  showToast("Caminho criado. Edite a etapa para ajustar o handoff.");
}

function addStep(type) {
  const flow = activeWorkflow();
  if (!flow) return;
  if (type === "agent" && !workflow.agents.length) {
    showToast("Crie um agente antes de adicionar uma etapa de trabalho.");
    return;
  }
  const checkpoint = type === "checkpoint";
  const step = {
    id: uniqueId(checkpoint ? "revisao-humana" : "nova-etapa", flow.steps),
    name: checkpoint ? "Revisão humana" : "Nova etapa",
    type: checkpoint ? "checkpoint" : "agent",
    ...(checkpoint ? { role: "Sua decisão" } : { agentId: workflow.agents[0].id }),
    brief: checkpoint ? "Revise o que foi entregue, registre as decisões e encaminhe ajustes para o papel responsável." : "Defina o que este papel precisa entender e fazer nesta etapa.",
    deliverable: checkpoint ? "Aprovação para avançar ou ajustes objetivos com um responsável." : "Resultado revisável, decisões e próximos passos.",
    x: 80 + (flow.steps.length % 12) * 320,
    y: 180 + Math.floor(flow.steps.length / 12) * 230,
  };
  const previous = flow.steps.at(-1);
  flow.steps.push(step);
  selectedId = step.id;
  if (previous) flow.connections.push({ from: previous.id, to: step.id, label: "Handoff" });
  renderApp();
  saveLocal();
  showToast(checkpoint ? "Ponto de decisão adicionado." : "Etapa adicionada.");
}

function removeAgent(id) {
  const used = workflow.workflows.some((flow) => flow.steps.some((step) => step.type === "agent" && step.agentId === id));
  if (used) {
    showToast("Este agente está em um caminho. Reatribua as etapas antes de removê-lo.");
    return;
  }
  if (workflow.agents.length <= 1) return;
  workflow.agents = workflow.agents.filter((agent) => agent.id !== id);
  pendingNewAgent = false;
  agentDialog.close();
  renderApp();
  saveLocal();
  showToast("Agente removido.");
}

function removeFlow() {
  const flow = activeWorkflow();
  if (!flow || workflow.workflows.length <= 1) {
    showToast("Mantenha pelo menos um caminho na rotina.");
    return;
  }
  if (!window.confirm('Remover o caminho “' + flow.name + "”?")) return;
  workflow.workflows = workflow.workflows.filter((candidate) => candidate.id !== flow.id);
  workflow.activeWorkflowId = workflow.workflows[0].id;
  renderApp();
  saveLocal();
}

function addSkillToAgent(skillId, agentId, activation) {
  const agent = agentById(agentId);
  if (!agent || !skillById(skillId)) return;
  const current = assignmentFor(agent, skillId);
  if (current) current.activation = activation;
  else agent.skills.push({ skillId, activation });
  renderApp();
  saveLocal();
  showToast("Skill associada a " + agent.name + ".");
}

function removeSkillFromAgent(skillId, agentId) {
  const agent = agentById(agentId);
  if (!agent) return;
  agent.skills = agent.skills.filter((assignment) => assignment.skillId !== skillId);
  renderApp();
  saveLocal();
}

async function skillManifest() {
  if (!skillManifestPromise) {
    skillManifestPromise = fetch("/shared/skill-files.json", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error("Não foi possível ler o catálogo local de arquivos.");
      return response.json();
    });
  }
  return skillManifestPromise;
}

async function hydratePortableSkill(skill) {
  if (Array.isArray(skill.files) && skill.files.some((file) => file.path === "SKILL.md")) return skill;
  const manifest = await skillManifest();
  const entry = manifest.find((candidate) => candidate.id === skill.id);
  if (!entry) throw new Error("Os arquivos locais da skill “" + skill.name + "” não estão disponíveis.");
  const files = await Promise.all(entry.files.map(async (file) => {
    const encodedPath = file.path.split("/").map(encodeURIComponent).join("/");
    const response = await fetch("/skill-resources/" + encodeURIComponent(skill.id) + "/" + encodedPath, { cache: "no-store" });
    if (!response.ok) throw new Error("Falha ao carregar " + skill.name + "/" + file.path + ".");
    if (file.encoding === "utf8") return { path: file.path, encoding: "utf8", contents: await response.text() };
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = "";
    const size = 16_384;
    for (let offset = 0; offset < bytes.length; offset += size) binary += String.fromCharCode(...bytes.subarray(offset, offset + size));
    return { path: file.path, encoding: "base64", contents: btoa(binary) };
  }));
  return { ...skill, files };
}

async function exportWorkflow() {
  const button = document.querySelector("#exportWorkflow");
  if (button.disabled) return;
  button.disabled = true;
  const original = [...button.childNodes];
  button.textContent = "Preparando skills…";
  try {
    const bundle = structuredClone(workflow);
    const selectedIds = new Set(bundle.agents.flatMap((agent) => agent.skills.map((assignment) => assignment.skillId)));
    for (let index = 0; index < bundle.skills.length; index += 1) {
      const skill = bundle.skills[index];
      if (selectedIds.has(skill.id) && skill.distribution === "portable") {
        bundle.skills[index] = await hydratePortableSkill(skill);
      } else {
        delete bundle.skills[index].files;
      }
    }
    const errors = validateWorkflow(bundle, { requireSkillFiles: true });
    if (errors.length) throw new Error(errors[0]);
    const blob = new Blob([JSON.stringify(bundle, null, 2) + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "flow-agents.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Rotina exportada com " + selectedIds.size + " skills associadas.");
  } catch (error) {
    showToast("Não foi possível exportar: " + (error?.message ?? "erro local"));
  } finally {
    button.disabled = false;
    button.replaceChildren(...original);
  }
}

function updateInstallCommand() {
  const targets = [...installDialog.querySelectorAll(".target-option input:checked")].map((input) => input.value);
  const { projectRoot, executable, platform } = installDialog.dataset;
  const windows = platform === "win32";
  const quote = path => "'" + path.replaceAll("'", windows ? "''" : "'\\''") + "'";
  const command = projectRoot && targets.length
    ? (windows ? "& " : "") + quote(executable) + " " + quote(projectRoot + "/packages/cli/bin/flow-agents.mjs") +
      " install ./flow-agents.json --target=" + targets.join(",")
    : "Exporte o JSON e selecione uma ferramenta de destino.";
  const cliPackage = installDialog.dataset.cliPackage;
  document.querySelector("#installCommand").textContent = cliPackage && targets.length
    ? "npx --yes --package=" + quote(new URL(cliPackage, location.origin).href) + " flow-agents install ./flow-agents.json --target=" + targets.join(",")
    : command;
  document.querySelector("#copyCommand").disabled = !targets.length || !(projectRoot || cliPackage);
}

async function openInstallDialog() {
  installDialog.showModal();
  try {
    if (!installRootPromise) installRootPromise = fetch("/install-info", { cache: "no-store" }).then((response) => response.json());
    const info = await installRootPromise;
    if (info.distribution === "static") {
      installDialog.dataset.cliPackage = info.cliPackage;
      installDialog.querySelector(".command-lang").textContent = "Terminal · Node.js 22+";
      return;
    }
    const windows = info.platform === "win32" || /^[A-Za-z]:\\/.test(info.projectRoot);
    installDialog.dataset.platform = windows ? "win32" : "posix";
    installDialog.dataset.projectRoot = info.projectRoot.replaceAll("\\", "/");
    installDialog.dataset.executable = info.executable ?? (windows ? info.projectRoot + "\\.tools\\node\\node.exe" : "node");
    installDialog.querySelector(".command-lang").textContent = windows ? "PowerShell" : "Terminal";
  } catch {
    installRootPromise = undefined;
    showToast("O caminho do CLI local não pôde ser lido.");
  } finally {
    updateInstallCommand();
  }
}

document.addEventListener("click", (event) => {
  const viewLink = event.target.closest("[data-view]");
  if (viewLink) {
    event.preventDefault();
    if (viewLink.dataset.closeDialog) document.getElementById(viewLink.dataset.closeDialog)?.close();
    setView(viewLink.dataset.view, viewLink.dataset.flow);
    return;
  }
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const { action, id, skill, agent, type } = target.dataset;
  if (action === "inspect" || ["in","out","reset"].includes(action)) {
    if (action==="inspect") selectedId=id;
    else zoom=action==="reset"?100:Math.max(60,Math.min(160,zoom+(action==="in"?10:-10)));
    renderWorkflows();
    viewContent.querySelector(action==="inspect"?'.node[aria-pressed=true]':'[data-action="'+action+'"]')?.focus({preventScroll:true});
  } else if (action === "new-agent") openAgentEditor(null);
  else if (action === "new-persona") openAgentEditor(null, "persona");
  else if (action === "edit-agent") openAgentEditor(id);
  else if (action === "edit-step") openStepEditor(id);
  else if (action === "new-flow") createFlow();
  else if (action === "prepare-run") openRunDialog();
  else if (action === "blank-flow") {
    document.querySelector("#templateDialog").close();
    createBlankFlow();
  }
  else if (action === "use-template") {
    const preset = ROUTINE_TEMPLATES.find(item => item.id === id);
    if (!preset || !preset.steps.every(step => step.type !== "agent" || agentById(step.agentId))) return;
    if (workflow.workflows.length >= 40) return showToast("O limite é de 40 caminhos.");
    const flow = structuredClone(preset);
    flow.id = uniqueId(flow.id, workflow.workflows);
    workflow.workflows.push(flow);
    workflow.activeWorkflowId = flow.id;
    selectedId = flow.steps[0].id;
    document.querySelector("#templateDialog").close();
    setView("workflows", flow.id);
    showToast("Modelo adicionado. Revise as etapas e prepare o trabalho.");
  }
  else if (action === "select-flow") setView("workflows", id);
  else if (action === "add-step") addStep(type);
  else if (action === "remove-flow") { document.querySelector("#pathDialog").close(); removeFlow(); }
  else if (action === "add-skill") {
    const selectedAgent = document.querySelector('[data-assignment-agent="' + CSS.escape(skill) + '"]')?.value;
    const activation = document.querySelector('[data-assignment-mode="' + CSS.escape(skill) + '"]')?.value ?? "when-needed";
    addSkillToAgent(skill, selectedAgent, activation);
  } else if (action === "remove-skill") removeSkillFromAgent(skill, agent);
});

document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => document.getElementById(button.dataset.close)?.close()));
document.querySelector("#agentForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const agent = pendingNewAgent ? draftAgent : agentById(currentAgentId);
  if (!agent) return;
  const name = document.querySelector("#agentName").value.trim();
  if (name !== agent.name && workflow.agents.some((candidate) => candidate.id !== agent.id && candidate.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    showToast("Escolha um nome diferente dos outros agentes.");
    return;
  }
  if (pendingNewAgent) {
    agent.id = uniqueId(name, workflow.agents);
    workflow.agents.push(agent);
  }
  agent.name = name;
  agent.role = document.querySelector("#agentRole").value.trim();
  agent.kind = document.querySelector("#agentKind").value;
  agent.description = document.querySelector("#agentDescription").value.trim();
  agent.instructions = document.querySelector("#agentInstructions").value.trim();
  agent.skills = [...document.querySelectorAll("[data-agent-skill]")].filter((select) => select.value).map((select) => ({ skillId: select.dataset.agentSkill, activation: select.value }));
  pendingNewAgent = false;
  agentDialog.close();
  renderApp();
  saveLocal();
  showToast("Agente salvo.");
});
document.querySelector("#deleteAgent").addEventListener("click", () => removeAgent(currentAgentId));
agentDialog.addEventListener("close", () => {
  if (!pendingNewAgent) return;
  draftAgent = null;
  pendingNewAgent = false;
  renderApp();
  saveLocal();
});

document.querySelector("#stepForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const flow = activeWorkflow();
  const step = flow?.steps.find((candidate) => candidate.id === currentStepId);
  if (!step) return;
  step.name = document.querySelector("#stepName").value.trim();
  step.type = document.querySelector("#stepType").value;
  if (step.type === "checkpoint") {
    step.role = document.querySelector("#stepRole").value.trim() || "Sua decisão";
    delete step.agentId;
  } else {
    step.agentId = document.querySelector("#stepAgent").value;
    delete step.role;
  }
  step.brief = document.querySelector("#stepBrief").value.trim();
  step.deliverable = document.querySelector("#stepDeliverable").value.trim();
  const incomingIds = [...document.querySelectorAll("[data-incoming]:checked")].map((input) => input.dataset.incoming);
  const returnIds = [...document.querySelectorAll("[data-return]:checked")].map((input) => input.dataset.return);
  const previousLinks = flow.connections;
  flow.connections = flow.connections.filter((connection) =>
    !(connection.to === step.id && !connection.feedback) && !(connection.from === step.id && connection.feedback));
  for (const from of incomingIds) flow.connections.push(previousLinks.find(c=>c.from===from && c.to===step.id && !c.feedback) ?? { from, to: step.id, label: "Handoff" });
  for (const to of returnIds) flow.connections.push(previousLinks.find(c=>c.from===step.id && c.to===to && c.feedback) ?? { from: step.id, to, label: "Ajustes", feedback: true });
  stepDialog.close();
  renderApp();
  saveLocal();
  showToast("Etapa salva.");
});
document.querySelector("#stepType").addEventListener("change", updateStepTypeFields);

function updateStepTypeFields() {
  const isCheckpoint = document.querySelector("#stepType").value === "checkpoint";
  document.querySelector("#stepAgent").closest(".field-group").hidden = isCheckpoint;
  document.querySelector("#stepAgent").required = !isCheckpoint;
  document.querySelector("#stepRoleGroup").hidden = !isCheckpoint;
  document.querySelector("#stepRole").required = isCheckpoint;
}

document.querySelector("#settings").onclick = () => {
  const flow = activeWorkflow();
  if (!flow) return;
  document.querySelector("#flowName").value=flow.name;
  document.querySelector("#flowDescription").value=flow.description;
  document.querySelector("#pathDialog").showModal();
};
document.querySelector("#pathForm").onsubmit = event => {
  event.preventDefault();
  const flow = activeWorkflow();
  const name = document.querySelector("#flowName").value.trim();
  const description = document.querySelector("#flowDescription").value.trim();
  if(!name || !description) return;
  flow.name=name;
  flow.description=description;
  document.querySelector("#pathDialog").close();
  renderApp();
  saveLocal();
};

document.querySelector("#deleteStep").addEventListener("click", () => {
  const flow = activeWorkflow();
  if (!flow || flow.steps.length <= 1) return;
  flow.steps = flow.steps.filter((step) => step.id !== currentStepId);
  flow.connections = flow.connections.filter((connection) => connection.from !== currentStepId && connection.to !== currentStepId);
  stepDialog.close();
  renderApp();
  saveLocal();
  showToast("Etapa removida.");
});

document.querySelector("#importWorkflow").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  try {
    const candidate = JSON.parse(await file.text());
    const errors = validateWorkflow(candidate);
    if (errors.length) throw new Error(errors[0]);
    if (!window.confirm("Substituir os agentes, skills e caminhos atuais pelo arquivo importado?")) return;
    await importedResources(candidate.skills.filter(skill => Array.isArray(skill.files)).map(skill => ({
      identity: skillIdentity(skill), files: skill.files,
    })));
    workflow = candidate;
    currentView = "agents";
    renderApp();
    saveLocal();
    showToast("Rotina importada.");
  } catch (error) {
    showToast("Não foi possível importar: " + (error?.message ?? "arquivo inválido"));
  } finally {
    fileInput.value = "";
  }
});
document.querySelector("#exportWorkflow").addEventListener("click", exportWorkflow);
document.querySelector("#dialogExport").addEventListener("click", exportWorkflow);
document.querySelector("#openInstall").addEventListener("click", openInstallDialog);
document.querySelectorAll(".target-option input").forEach((input) => input.addEventListener("change", updateInstallCommand));
document.querySelector("#copyCommand").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(document.querySelector("#installCommand").textContent);
    showToast("Comando copiado.");
  } catch {
    showToast("Selecione o comando e copie manualmente.");
  }
});

let runFlowId;
const runForm = document.querySelector("#runForm");
function runOptions() {
  return {
    brief: document.querySelector("#runBrief").value,
    references: document.querySelector("#runReferences").value,
    mode: document.querySelector("#runMode").value,
    target: document.querySelector("#runTarget").value,
    newProject: document.querySelector("#runNew").checked,
  };
}
function openRunDialog() {
  const flow = activeWorkflow();
  if (!flow) return;
  runFlowId = flow.id;
  runForm.reset();
  document.querySelector("#runResult").hidden = true;
  document.querySelector("#runFlowName").textContent = flow.name;
  try {
    const draft = JSON.parse(localStorage.getItem("flow-agents.run." + flow.id) || "null");
    if (draft) {
      document.querySelector("#runBrief").value = draft.brief ?? "";
      document.querySelector("#runReferences").value = draft.references ?? "";
      document.querySelector("#runMode").value = draft.mode ?? "analysis";
      document.querySelector("#runTarget").value = draft.target ?? "codex";
      document.querySelector("#runNew").checked = draft.newProject === true;
    } else if (flow.id.startsWith("design-in-figma")) {
      document.querySelector("#runMode").value = "figma";
    }
  } catch { /* Um rascunho inválido não impede um novo pedido. */ }
  document.querySelector("#runDialog").showModal();
  document.querySelector("#runBrief").focus();
}
runForm.addEventListener("input", () => {
  document.querySelector("#runResult").hidden = true;
  try {
    localStorage.setItem("flow-agents.run." + runFlowId, JSON.stringify(runOptions()));
    document.querySelector("#runDraftState").textContent = "Briefing salvo neste navegador. Ele fica separado da equipe exportada.";
  } catch {
    document.querySelector("#runDraftState").textContent = "Não foi possível salvar o briefing. Copie as instruções antes de fechar.";
  }
});
runForm.addEventListener("submit", event => {
  event.preventDefault();
  try {
    document.querySelector("#runOutput").value = renderRunPrompt(workflow, runFlowId, runOptions());
    document.querySelector("#runResult").hidden = false;
    document.querySelector("#runOutput").focus();
  } catch (error) { showToast(error.message); }
});
document.querySelector("#copyRun").onclick = async () => {
  const output = document.querySelector("#runOutput");
  try {
    await navigator.clipboard.writeText(output.value);
    showToast("Instruções copiadas. Cole na conversa do projeto.");
  } catch {
    output.focus();
    output.select();
    showToast("Use Ctrl+C para copiar as instruções selecionadas.");
  }
};

// Os arquivos importados ficam em IndexedDB para evitar o limite de tamanho do localStorage.
function importedResources(writeValue) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("flow-agents.resources", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("imports");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction("imports", writeValue ? "readwrite" : "readonly");
      const store = transaction.objectStore("imports");
      const operation = writeValue ? store.put(writeValue, "skills") : store.get("skills");
      transaction.oncomplete = () => { db.close(); resolve(operation.result); };
      transaction.onabort = () => { db.close(); reject(transaction.error); };
      transaction.onerror = () => { /* onabort devolve o erro. */ };
    };
  });
}
function skillIdentity(skill) {
  const { files, ...metadata } = skill;
  return JSON.stringify(metadata);
}
try {
  const imported = await importedResources();
  for (const skill of workflow.skills) {
    const saved = imported?.find(item => item.identity === skillIdentity(skill));
    if (saved) skill.files = saved.files;
  }
} catch { showToast("Não foi possível restaurar os arquivos de skills importadas. Reimporte o JSON antes de exportar."); }
renderApp();
saveLocal();
