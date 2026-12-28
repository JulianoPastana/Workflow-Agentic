export const SCHEMA_VERSION = 2;

const allTargets = ["codex", "claude", "antigravity", "generic"];

export const SKILL_CATALOG = [
  {
    id: "hm-designer",
    name: "hm-designer",
    description: "Avalia qualidade visual, diferenciação, usabilidade e maturidade de interfaces de produto.",
    category: "Design de produto",
    distribution: "portable",
    targets: allTargets,
    requirements: [],
  },
  {
    id: "hm-engineer",
    name: "hm-engineer",
    description: "Audita segurança, arquitetura, resiliência, desempenho, custo, integridade de dados e capacidade de escala do código.",
    category: "Engenharia",
    distribution: "portable",
    targets: allTargets,
    requirements: [],
  },
  {
    id: "hm-init",
    name: "hm-init",
    description: "Inicia projetos com decisões sobre arquitetura, segurança, ferramentas, infraestrutura e custos.",
    category: "Engenharia",
    distribution: "portable",
    targets: allTargets,
    requirements: [],
  },
  {
    id: "hm-ux-flow",
    name: "hm-ux-flow",
    description: "Revisa jornadas, hierarquia, pontos de decisão, atritos, recuperação de erros e clareza de comportamento.",
    category: "Design de produto",
    distribution: "portable",
    targets: allTargets,
    requirements: [],
  },
  {
    id: "emil-design-eng",
    name: "emil-design-eng",
    description: "Orienta acabamento de interface, desenho de componentes e movimento com propósito.",
    category: "Design de produto",
    distribution: "portable",
    targets: allTargets,
    requirements: [],
  },
  {
    id: "senior-eye",
    name: "senior-eye",
    description: "Identifica padrões visuais genéricos em landing pages e dashboards renderizados e relata correções sem editar o código.",
    category: "Revisão",
    distribution: "portable",
    targets: allTargets,
    requirements: ["Chrome sem interface para medições renderizadas"],
  },
  {
    id: "artifact-template-analytics-dashboard",
    name: "Analytics Dashboard template",
    description: "Cria planilhas a partir do modelo Analytics Dashboard mantido na integração.",
    category: "Artefatos",
    distribution: "extension",
    targets: [],
    requirements: ["Recurso de planilhas", "Modelo reference.xlsx mantido na integração"],
  },
  {
    id: "anatomy",
    name: "anatomy",
    description: "Cria ilustrações SVG isométricas e interativas de objetos que explicam conceitos técnicos.",
    category: "Ilustração técnica",
    distribution: "portable",
    targets: allTargets,
    requirements: ["Node.js 20.10 ou mais recente", "Chrome ou Chromium para verificações"],
  },
  {
    id: "product-design-audit",
    name: "Product Design audit",
    description: "Captura uma jornada de produto e relata achados de UX, design e acessibilidade com evidências visuais.",
    category: "Revisão",
    distribution: "extension",
    targets: ["codex"],
    requirements: ["Plugin Product Design", "Ferramentas compatíveis para capturar o navegador"],
  },
  {
    id: "blender-product-fidelity",
    name: "blender-product-fidelity",
    description: "Cria ou revisa peças 3D de produto usando referências de geometria, materiais, câmera e render.",
    category: "3D",
    distribution: "portable",
    targets: allTargets,
    requirements: ["Blender instalado"],
  },
  {
    id: "product-design-design-qa",
    name: "Product Design design QA",
    description: "Compara a referência visual de Product Design com a implementação renderizada antes do handoff.",
    category: "Revisão",
    distribution: "extension",
    targets: ["codex"],
    requirements: ["Plugin Product Design", "Referência visual e implementação renderizada"],
  },
  {
    id: "artifact-template-design-report",
    name: "Design report template",
    description: "Cria relatórios de design a partir do modelo de documento mantido na integração.",
    category: "Artefatos",
    distribution: "extension",
    targets: [],
    requirements: ["Recurso de documentos", "Modelo reference.docx mantido na integração"],
  },
  {
    id: "impeccable",
    name: "Impeccable",
    description: "Planeja, desenha, implementa e revisa interfaces frontend com uma direção visual definida.",
    category: "Design de produto",
    distribution: "extension",
    targets: ["codex"],
    requirements: ["Plugin Impeccable e mecanismo local instalado"],
  },
  {
    id: "hm-deploy",
    name: "hm-deploy",
    description: "Verifica se containers, funções serverless, apps, bibliotecas e CLIs estão prontos para publicação.",
    category: "Engenharia",
    distribution: "portable",
    targets: allTargets,
    requirements: [],
  },
  {
    id: "hm-qa",
    name: "hm-qa",
    description: "Verifica jornadas completas, casos extremos, infraestrutura, integridade de dados, acessibilidade e comportamento de agentes.",
    category: "Revisão",
    distribution: "portable",
    targets: allTargets,
    requirements: [],
  },
  {
    id: "hyperframes",
    name: "HyperFrames",
    description: "Cria composições de vídeo em HTML com cenas, legendas, narração, transições e elementos animados.",
    category: "Vídeo e motion",
    distribution: "portable",
    targets: allTargets,
    requirements: ["Node.js 22 ou mais recente", "FFmpeg", "HyperFrames CLI"],
  },
  {
    id: "gsap",
    name: "GSAP",
    description: "Consulta padrões de GSAP para animações, easing, sequências, timelines e desempenho em HyperFrames.",
    category: "Vídeo e motion",
    distribution: "portable",
    targets: allTargets,
    requirements: ["GSAP quando a composição usar essa biblioteca"],
  },
  {
    id: "apple-design",
    name: "apple-design",
    description: "Orienta movimento responsivo, manipulação direta, acessibilidade, tipografia e acabamento de interface.",
    category: "Design de produto",
    distribution: "portable",
    targets: allTargets,
    requirements: [],
  },
  {
    id: "hyperframes-cli",
    name: "HyperFrames CLI",
    description: "Usa o HyperFrames CLI para iniciar, verificar, inspecionar, pré-visualizar, renderizar e depurar composições.",
    category: "Vídeo e motion",
    distribution: "portable",
    targets: allTargets,
    requirements: ["Node.js 22 ou mais recente", "FFmpeg"],
  },
  {
    id: "product-design-index",
    name: "Product Design index",
    description: "Direciona tarefas de Product Design para pesquisa, ideação, auditoria, reprodução visual, QA ou compartilhamento.",
    category: "Design de produto",
    distribution: "extension",
    targets: ["codex"],
    requirements: ["Plugin Product Design e as skills vinculadas"],
  },
  {
    id: "break-ui",
    name: "break-ui",
    description: "Testa um componente com dados extremos realistas e relata o que quebra, sem levar a ferramenta temporária para produção.",
    category: "Revisão",
    distribution: "portable",
    targets: allTargets,
    requirements: [],
  },
];

const makeAssignment = (skillId, activation = "when-needed") => ({
  skillId,
  activation,
});

export const DEFAULT_WORKFLOW = {
  schemaVersion: SCHEMA_VERSION,
  activeWorkflowId: "idea-to-prototype",
  name: "Meu estúdio de agentes",
  description:
    "Agentes de rotina para transformar ideias e referências de interface em produtos implementados e revisados.",
  skills: SKILL_CATALOG.map((skill) => ({ ...skill })),
  agents: [
    {
      id: "product-designer",
      kind: "agent",
      name: "Designer de Produto",
      role: "Pesquisa, conteúdo, fluxo e direção de produto",
      description:
        "Ajuda a transformar o problema em conteúdo, experiência e uma direção visual que possa seguir para Figma ou código.",
      instructions: [
        "Comece entendendo o produto, a pessoa usuária, o resultado esperado e os materiais que já existem.",
        "Antes de desenhar, organize o conteúdo real por tarefa. Escreva títulos, ações e mensagens de erro e sinalize textos provisórios.",
        "Use hm-ux-flow para percorrer a jornada, incluindo decisões, cancelamento e recuperação de erros. Defina um critério de aceite por tarefa.",
        "Siga o ponto de partida escolhido. Com Figma, identifique frames, componentes e variantes. Ao explorar direto no código, proponha uma primeira tela funcional para validar a direção.",
        "Use hm-designer para avaliar hierarquia e identidade. Registre quais proporções, espaçamentos e interações vêm da referência e quais cores, tipografia e tokens vêm da marca. Separe evidências de hipóteses.",
        "Passe ao Design Engineer os textos, o fluxo, a referência e os critérios de aceite. Liste os componentes a reutilizar ou criar, suas variantes e os estados relevantes.",
        "Quando houver pesquisa, prepare perguntas abertas e sintetize somente evidências fornecidas. Identifique hipóteses, lacunas e o que precisa ser validado com pessoas reais. Personas sintéticas representam perspectivas simuladas.",
        "Ao preparar escopo ou proposta, explicite entregas, exclusões, revisões e premissas. Diferencie esforço de prazo e use apenas tarifas e condições fornecidas.",
      ].join("\n"),
      skills: [
        makeAssignment("hm-ux-flow", "core"),
        makeAssignment("hm-designer", "core"),
        makeAssignment("emil-design-eng"),
        makeAssignment("apple-design"),
        makeAssignment("impeccable"),
        makeAssignment("product-design-index"),
        makeAssignment("product-design-audit"),
      ],
    },
    {
      id: "design-engineer",
      kind: "agent",
      name: "Design Engineer",
      role: "Componentes, protótipos e implementação",
      description:
        "Constrói a partir de Figma ou direto no código, respeitando o produto, a stack e o sistema de componentes existente.",
      instructions: [
        "Inspecione o repositório e identifique stack, componentes, tokens, comandos de verificação e limites antes de editar.",
        "Mapeie componentes e variantes do Figma ou da referência para os componentes e tokens do projeto. Preserve a marca e registre lacunas antes de criar novas variantes.",
        "Em uma exploração code-first, transforme o handoff de produto em uma interface funcional e evolutiva. Não invente fatos, conteúdo de negócio ou requisitos.",
        "Respeite a stack definida, inclusive em projetos novos. Se a escolha estiver aberta, use hm-init para comparar opções por compatibilidade, manutenção e custo e recomendar uma delas.",
        "Use emil-design-eng para refinar componentes reutilizáveis. Confira foco, seleção, teclado e adaptação a telas menores. Verifique o comportamento existente antes e depois das mudanças.",
        "Reserve hm-engineer para auditorias técnicas ou mudanças de risco. Use anatomy apenas para ilustrações técnicas e HyperFrames, CLI e GSAP conforme a composição de vídeo exigir.",
        "Antes de passar o trabalho, informe arquivos alterados, decisões, comandos executados, resultado, riscos e o que deve ser revisado.",
        "Em trabalhos no Figma, componha ou ajuste apenas frames e componentes do escopo autorizado com a integração disponível. Se faltar acesso, entregue especificação e registre a pendência.",
        "Use hm-deploy quando a tarefa envolver preparar ou realizar uma publicação. Verifique ambiente, build e configuração e respeite a autorização de publicação recebida.",
      ].join("\n"),
      skills: [
        makeAssignment("hm-engineer"),
        makeAssignment("hm-init"),
        makeAssignment("hm-deploy"),
        makeAssignment("emil-design-eng", "core"),
        makeAssignment("hyperframes"),
        makeAssignment("gsap"),
        makeAssignment("hyperframes-cli"),
        makeAssignment("anatomy"),
        makeAssignment("impeccable"),
      ],
    },
    {
      id: "reviewer",
      kind: "agent",
      name: "Revisor",
      role: "Validação de produto, interface e engenharia",
      description:
        "Revisa a entrega contra o objetivo e as referências, apresenta achados reproduzíveis e deixa a decisão final com você.",
      instructions: [
        "Leia o handoff, o objetivo, a referência visual e as alterações antes de julgar o resultado.",
        "Use hm-qa para percorrer a tarefa principal por teclado e ponteiro, verificar recuperação de erros e procurar regressões nos fluxos existentes. Registre o que não conseguiu testar.",
        "Compare a interface renderizada em telas largas e estreitas com a referência, a marca e os critérios de aceite. Verifique hierarquia, textos, contraste, alinhamento e estados. Separe preferência pessoal de falha observada.",
        "Use break-ui para testar componentes com conteúdo extremo, senior-eye para investigar aparência genérica em páginas e dashboards e hm-engineer para aprofundar riscos técnicos. Evite repetir auditorias já documentadas sem mudança relevante.",
        "Use o relatório de cada skill conforme seu escopo. Skills de auditoria que só reportam não devem editar o código.",
        "Agrupe achados por causa, indique impacto, evidência, severidade e uma correção específica.",
        "Não refaça o trabalho do Design Engineer. Retorne o que bloqueia, o que deve ser corrigido e o que pode seguir para aprovação humana.",
      ].join("\n"),
      skills: [
        makeAssignment("hm-qa", "core"),
        makeAssignment("hm-engineer"),
        makeAssignment("hm-designer"),
        makeAssignment("hm-ux-flow"),
        makeAssignment("senior-eye"),
        makeAssignment("break-ui"),
        makeAssignment("product-design-audit"),
        makeAssignment("product-design-design-qa"),
      ],
    },
  ],
  workflows: [
    {
      id: "idea-to-prototype",
      name: "Da ideia ao protótipo",
      description:
        "Começa pelo problema e pelo conteúdo, passa por uma exploração em Figma ou código e termina com uma revisão objetiva.",
      steps: [
        {
          id: "shape-product",
          name: "Problema, conteúdo e experiência",
          type: "agent",
          agentId: "product-designer",
          brief:
            "Entenda a proposta, pesquise dúvidas relevantes, organize a copy e descreva a experiência e os critérios de sucesso.",
          deliverable:
            "Brief de produto, copy inicial, fluxo, estados, critérios de aceite e uma recomendação de início: Figma ou code-first.",
          x: 80,
          y: 185,
        },
        {
          id: "human-direction",
          name: "Escolher a direção",
          type: "checkpoint",
          role: "Sua decisão",
          brief:
            "Escolha a direção de produto e confirme se a exploração começa no Figma ou em um protótipo no código.",
          deliverable:
            "Direção aprovada, fonte visual definida e decisões ainda abertas registradas.",
          x: 455,
          y: 185,
        },
        {
          id: "build-prototype",
          name: "Protótipo e componentes",
          type: "agent",
          agentId: "design-engineer",
          brief:
            "Inspecione a stack ou os arquivos de design, construa a estrutura de componentes e implemente a primeira versão interativa.",
          deliverable:
            "Protótipo revisável, mapa de componentes, decisões de stack e comandos de verificação.",
          x: 830,
          y: 185,
        },
        {
          id: "review-prototype",
          name: "Revisar e orientar a próxima rodada",
          type: "agent",
          agentId: "reviewer",
          brief:
            "Compare o protótipo com o brief e a referência. Procure problemas de fluxo, visual, acessibilidade, dados extremos e engenharia.",
          deliverable:
            "Achados priorizados com evidência, correção recomendada e pontos para sua aprovação.",
          x: 1205,
          y: 185,
        },
      ],
      connections: [
        { from: "shape-product", to: "human-direction", label: "Brief e opções" },
        { from: "human-direction", to: "build-prototype", label: "Direção aprovada" },
        { from: "build-prototype", to: "review-prototype", label: "Protótipo e evidências" },
        {
          from: "review-prototype",
          to: "build-prototype",
          label: "Ajustes de implementação",
          feedback: true,
        },
        {
          from: "review-prototype",
          to: "shape-product",
          label: "Ajustes de produto",
          feedback: true,
        },
      ],
    },
    {
      id: "figma-to-code",
      name: "Do Figma ao código",
      description:
        "Usa o design existente como fonte visual, implementa componentes na stack do projeto e compara o resultado antes da entrega.",
      steps: [
        {
          id: "read-design",
          name: "Mapear Figma e critérios",
          type: "agent",
          agentId: "product-designer",
          brief:
            "Registre as telas, estados, copy, componentes, comportamento responsivo e critérios que a implementação precisa preservar.",
          deliverable:
            "Handoff com telas de referência, inventário de componentes, estados, conteúdo e dúvidas objetivas.",
          x: 100,
          y: 185,
        },
        {
          id: "implement-design",
          name: "Implementar no projeto",
          type: "agent",
          agentId: "design-engineer",
          brief:
            "Inspecione a stack e os componentes do projeto e implemente o Figma sem introduzir substituições visuais ou dependências sem justificativa.",
          deliverable:
            "Interface funcional, componentes reutilizáveis, arquivos alterados e evidências da verificação.",
          x: 570,
          y: 185,
        },
        {
          id: "compare-design",
          name: "Comparar e revisar",
          type: "agent",
          agentId: "reviewer",
          brief:
            "Compare a fonte e a implementação no mesmo viewport e estado. Revise fluxo, acessibilidade, responsividade e mudanças no código.",
          deliverable:
            "Lista de diferenças priorizada e indicação do que está pronto para sua validação.",
          x: 1040,
          y: 185,
        },
        {
          id: "approve-design",
          name: "Aprovação final",
          type: "checkpoint",
          role: "Sua decisão",
          brief:
            "Revise as diferenças, aceite desvios intencionais ou envie ajustes para o agente responsável.",
          deliverable: "Aprovação ou ajustes atribuídos ao Designer de Produto ou Design Engineer.",
          x: 1510,
          y: 185,
        },
      ],
      connections: [
        { from: "read-design", to: "implement-design", label: "Fonte visual e handoff" },
        { from: "implement-design", to: "compare-design", label: "Implementação" },
        { from: "compare-design", to: "approve-design", label: "Achados e comparação" },
        {
          from: "approve-design",
          to: "implement-design",
          label: "Ajustes de fidelidade",
          feedback: true,
        },
        {
          from: "approve-design",
          to: "read-design",
          label: "Ajustes de conteúdo ou fluxo",
          feedback: true,
        },
      ],
    },
  ],
};

const validTargets = new Set(allTargets);
const validStepTypes = new Set(["agent", "checkpoint"]);
const validDistributions = new Set(["portable", "extension"]);
const validActivations = new Set(["core", "when-needed"]);
const validAgentKinds = new Set(["agent", "persona"]);
const maxTextLength = 50_000;
const maxResourceSize = 20_000_000;

export function slugify(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "agent";
}

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validateId(value, label, errors) {
  if (typeof value !== "string" || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(value)) {
    errors.push(label + " precisa ser um identificador simples em minúsculas.");
    return false;
  }
  return true;
}

function validateText(value, label, limit, errors, required = true) {
  if (typeof value !== "string" || (required && !value.trim())) {
    if (required) errors.push(label + " é obrigatório.");
    else if (value !== undefined && typeof value !== "string") errors.push(label + " precisa ser texto.");
    return false;
  }
  if (value.length > limit) {
    errors.push(label + " excede " + limit + " caracteres.");
    return false;
  }
  return true;
}

export function safeResourcePath(value) {
  if (typeof value !== "string" || !value || value.length > 240) return false;
  if (/[\\:*?"<>|\x00-\x1f]/.test(value)) return false;
  return value.split("/").every((part) => part && !/[. ]$/.test(part) &&
    !/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³]) *(?:\.|$)/i.test(part));
}

function validateSkillFiles(skill, label, errors, requireFiles) {
  if (skill.files === undefined) {
    if (requireFiles && skill.distribution === "portable") {
      errors.push(label + " não inclui os arquivos da skill.");
    }
    return;
  }
  if (!Array.isArray(skill.files) || skill.files.length > 500) {
    errors.push(label + " precisa conter uma lista válida de arquivos.");
    return;
  }
  const paths = new Set();
  let totalBytes = 0;
  for (const [index, file] of skill.files.entries()) {
    const fileLabel = label + ", arquivo " + (index + 1);
    if (!isRecord(file) || !safeResourcePath(file.path)) {
      errors.push(fileLabel + " tem um caminho inválido.");
      continue;
    }
    const key = file.path.toLowerCase();
    if (paths.has(key)) errors.push(fileLabel + " duplica " + file.path + ".");
    paths.add(key);
    if (!["utf8", "base64"].includes(file.encoding)) {
      errors.push(fileLabel + " precisa usar utf8 ou base64.");
      continue;
    }
    if (typeof file.contents !== "string") {
      errors.push(fileLabel + " não contém conteúdo.");
      continue;
    }
    const bytes = file.encoding === "base64"
      ? Math.ceil(file.contents.length * 3 / 4)
      : new TextEncoder().encode(file.contents).byteLength;
    totalBytes += bytes;
    if (bytes > maxResourceSize) errors.push(fileLabel + " excede o limite por arquivo.");
  }
  if (totalBytes > 30_000_000) errors.push(label + " excede 30 MB de recursos.");
  if (requireFiles && skill.distribution === "portable" && !skill.files.some(file => file?.path === "SKILL.md")) {
    errors.push(label + " precisa incluir SKILL.md.");
  }
}

export function validateWorkflow(workflow, options = {}) {
  const errors = [];
  const requireSkillFiles = options.requireSkillFiles === true;
  if (!isRecord(workflow)) return ["A configuração precisa ser um objeto JSON."];
  if (workflow.schemaVersion !== SCHEMA_VERSION) {
    errors.push("schemaVersion precisa ser " + SCHEMA_VERSION + ".");
  }
  validateText(workflow.name, "O nome", 120, errors);
  validateText(workflow.description, "A descrição", 2000, errors);
  if (!Array.isArray(workflow.skills) || workflow.skills.length > 100) {
    errors.push("skills precisa ser uma lista com até 100 itens.");
    return errors;
  }
  if (!Array.isArray(workflow.agents) || workflow.agents.length < 1 || workflow.agents.length > 40) {
    errors.push("agents precisa ter entre 1 e 40 itens.");
    return errors;
  }
  if (!Array.isArray(workflow.workflows) || workflow.workflows.length > 40) {
    errors.push("workflows precisa ser uma lista com até 40 itens.");
    return errors;
  }

  const skillIds = new Set();
  for (const [index, skill] of workflow.skills.entries()) {
    const label = "Skill " + (index + 1);
    if (!isRecord(skill)) {
      errors.push(label + " precisa ser um objeto.");
      continue;
    }
    if (validateId(skill.id, label + " id", errors)) {
      if (skillIds.has(skill.id)) errors.push(label + " tem id duplicado (" + skill.id + ").");
      skillIds.add(skill.id);
    }
    validateText(skill.name, label + " name", 160, errors);
    validateText(skill.description, label + " description", 2000, errors);
    validateText(skill.category, label + " category", 80, errors);
    if (!validDistributions.has(skill.distribution)) {
      errors.push(label + " tem um tipo de distribuição inválido.");
    }
    if (!Array.isArray(skill.targets) || skill.targets.some((target) => !validTargets.has(target))) {
      errors.push(label + " tem destinos inválidos.");
    }
    if (!Array.isArray(skill.requirements) || skill.requirements.some((item) => typeof item !== "string")) {
      errors.push(label + " tem requisitos inválidos.");
    }
    const assigned = workflow.agents.some(agent => Array.isArray(agent?.skills) &&
      agent.skills.some(item => item?.skillId === skill.id));
    validateSkillFiles(skill, label, errors, requireSkillFiles && assigned);
  }

  const agentIds = new Set();
  for (const [index, agent] of workflow.agents.entries()) {
    const label = "Agente " + (index + 1);
    if (!isRecord(agent)) {
      errors.push(label + " precisa ser um objeto.");
      continue;
    }
    if (validateId(agent.id, label + " id", errors)) {
      if (agentIds.has(agent.id)) errors.push(label + " tem id duplicado (" + agent.id + ").");
      agentIds.add(agent.id);
    }
    if (agent.kind !== undefined && !validAgentKinds.has(agent.kind)) {
      errors.push(label + " tem um tipo inválido.");
    }
    for (const field of ["name", "role", "description", "instructions"]) {
      validateText(agent[field], label + " " + field, field === "instructions" ? maxTextLength : 2000, errors);
    }
    if (!Array.isArray(agent.skills) || agent.skills.length > 100) {
      errors.push(label + " precisa ter uma lista válida de skills.");
      continue;
    }
    const assignments = new Set();
    for (const assignment of agent.skills) {
      if (!isRecord(assignment) || !skillIds.has(assignment.skillId)) {
        errors.push(label + " referencia uma skill inexistente.");
        continue;
      }
      if (!validActivations.has(assignment.activation)) {
        errors.push(label + " tem uma ativação de skill inválida.");
      }
      if (assignments.has(assignment.skillId)) {
        errors.push(label + " referencia a mesma skill mais de uma vez.");
      }
      assignments.add(assignment.skillId);
    }
  }

  const workflowIds = new Set();
  for (const [index, flow] of workflow.workflows.entries()) {
    const label = "Workflow " + (index + 1);
    if (!isRecord(flow)) {
      errors.push(label + " precisa ser um objeto.");
      continue;
    }
    if (validateId(flow.id, label + " id", errors)) {
      if (workflowIds.has(flow.id)) errors.push(label + " tem id duplicado (" + flow.id + ").");
      workflowIds.add(flow.id);
    }
    validateText(flow.name, label + " name", 120, errors);
    validateText(flow.description, label + " description", 2000, errors);
    if (!Array.isArray(flow.steps) || flow.steps.length < 1 || flow.steps.length > 40) {
      errors.push(label + " precisa ter entre 1 e 40 etapas.");
      continue;
    }
    if (!Array.isArray(flow.connections) || flow.connections.length > 400) {
      errors.push(label + " tem uma lista de conexões inválida.");
      continue;
    }
    const stepIds = new Set();
    for (const [stepIndex, step] of flow.steps.entries()) {
      const stepLabel = label + ", etapa " + (stepIndex + 1);
      if (!isRecord(step)) {
        errors.push(stepLabel + " precisa ser um objeto.");
        continue;
      }
      if (validateId(step.id, stepLabel + " id", errors)) {
        if (stepIds.has(step.id)) errors.push(stepLabel + " tem id duplicado (" + step.id + ").");
        stepIds.add(step.id);
      }
      validateText(step.name, stepLabel + " name", 120, errors);
      validateText(step.brief, stepLabel + " brief", maxTextLength, errors);
      validateText(step.deliverable, stepLabel + " deliverable", maxTextLength, errors);
      if (!validStepTypes.has(step.type)) errors.push(stepLabel + " tem um tipo inválido.");
      if (step.type === "agent" && !agentIds.has(step.agentId)) {
        errors.push(stepLabel + " referencia um agente inexistente.");
      }
      if (step.type === "checkpoint") validateText(step.role, stepLabel + " role", 120, errors);
      if (!Number.isFinite(step.x) || !Number.isFinite(step.y) || step.x < 0 || step.y < 0 || step.x > 5000 || step.y > 5000) {
        errors.push(stepLabel + " tem uma posição inválida.");
      }
    }
    const connections = new Set();
    for (const [connectionIndex, connection] of flow.connections.entries()) {
      const connectionLabel = label + ", conexão " + (connectionIndex + 1);
      if (!isRecord(connection) || !stepIds.has(connection.from) || !stepIds.has(connection.to)) {
        errors.push(connectionLabel + " aponta para uma etapa inexistente.");
        continue;
      }
      if (connection.from === connection.to) errors.push(connectionLabel + " não pode apontar para si mesma.");
      if (connection.label !== undefined && (typeof connection.label !== "string" || connection.label.length > 200)) {
        errors.push(connectionLabel + " tem um rótulo inválido.");
      }
      if (connection.feedback !== undefined && typeof connection.feedback !== "boolean") {
        errors.push(connectionLabel + " tem um tipo de retorno inválido.");
      }
      const key = connection.from + "->" + connection.to;
      if (connections.has(key)) errors.push(label + " tem uma conexão duplicada: " + key + ".");
      connections.add(key);
    }
  }
  if (workflow.activeWorkflowId !== undefined && !workflowIds.has(workflow.activeWorkflowId)) {
    errors.push("activeWorkflowId precisa apontar para um workflow existente.");
  }
  return errors;
}

export function selectedSkillIds(bundle) {
  return [...new Set(bundle.agents.flatMap((agent) => agent.skills.map((assignment) => assignment.skillId)))];
}

function availableSkillAssignments(bundle, agent, target) {
  return agent.skills
    .map((assignment) => ({
      assignment,
      skill: bundle.skills.find((candidate) => candidate.id === assignment.skillId),
    }))
    .filter(({ skill }) => skill && skill.distribution === "portable" && skill.targets.includes(target));
}

export function promptForAgent(bundle, agent, target = "generic") {
  const assignments = availableSkillAssignments(bundle, agent, target);
  const core = assignments.filter(({ assignment }) => assignment.activation === "core");
  const optional = assignments.filter(({ assignment }) => assignment.activation === "when-needed");
  const extension = agent.skills
    .map((assignment) => bundle.skills.find((candidate) => candidate.id === assignment.skillId))
    .filter((skill) => skill && (skill.distribution !== "portable" || !skill.targets.includes(target)));
  const skillFolder = target === "claude" ? ".claude/skills/" : target === "generic" ? ".flow-agents/skills/" : ".agents/skills/";
  const skillLines = [
    ...core.map(({ skill }) => "- " + skill.name + " (central): leia " + skillFolder + slugify(skill.id) + "/SKILL.md quando a solicitação corresponder ao escopo."),
    ...optional.map(({ skill }) => "- " + skill.name + " (quando necessário): leia " + skillFolder + slugify(skill.id) + "/SKILL.md somente para a tarefa específica."),
  ];
  const unavailableLines = extension.map((skill) =>
    "- " + skill.name + ": use when available; requires " + (skill.requirements.join("; ") || "an external capability") + ".",
  );

  return [
    "# " + agent.name,
    "",
    "## Papel",
    agent.description,
    ...(agent.kind === "persona"
      ? [
          "",
          "## Perspectiva de persona sintética",
          "Represente apenas o contexto, as necessidades e os comportamentos descritos neste perfil. Diferencie o que foi fornecido do que é hipótese, não trate a simulação como pesquisa com pessoas reais e explique quais evidências ajudariam a validar uma conclusão.",
        ]
      : []),
    "",
    "## Responsabilidade",
    agent.instructions,
    "",
    "## Skills",
    skillLines.length
      ? "Skills associadas a este agente. Carregue somente a instrução necessária para a tarefa; não injete todas no contexto."
      : "Nenhuma skill portável está associada a este agente para este destino.",
    ...skillLines,
    ...(unavailableLines.length
      ? ["", "### Integrações não incluídas neste destino", ...unavailableLines]
      : []),
    "",
    "## Contexto de projeto",
    "Inspecione artefatos e decisões existentes antes de propor mudanças. Separe fatos, hipóteses, decisões e lacunas. Preserve componentes e a stack quando não houver motivo comprovado para alterá-los.",
    "",
    "## Handoff",
    "Quando outro agente for continuar, entregue: objetivo, fontes consultadas, decisões com evidência, arquivos ou artefatos envolvidos, critérios de aceite, riscos e perguntas abertas. Não presuma que o próximo agente recebeu o histórico desta conversa.",
    "",
    "A pessoa responsável conduz a conversa e aprova decisões. Este arquivo organiza a atuação do agente; não inicia chamadas de modelo nem delega trabalho automaticamente.",
  ].join("\n");
}

function tomlValue(value) {
  return JSON.stringify(value);
}

export function renderCodexAgent(bundle, agent) {
  return [
    "name = " + tomlValue(slugify(agent.id)),
    "description = " + tomlValue(agent.role + ": " + agent.description),
    "developer_instructions = " + tomlValue(promptForAgent(bundle, agent, "codex")),
    "",
  ].join("\n");
}

export function renderClaudeAgent(bundle, agent) {
  const coreSkills = availableSkillAssignments(bundle, agent, "claude")
    .filter(({ assignment }) => assignment.activation === "core")
    .map(({ skill }) => "  - " + slugify(skill.id));
  return [
    "---",
    "name: " + slugify(agent.id),
    "description: " + JSON.stringify(agent.role + ": " + agent.description),
    ...(coreSkills.length ? ["skills:", ...coreSkills] : []),
    "---",
    "",
    promptForAgent(bundle, agent, "claude"),
    "",
  ].join("\n");
}

export function renderAntigravityAgent(bundle, agent) {
  const coreSkills = availableSkillAssignments(bundle, agent, "antigravity")
    .filter(({ assignment }) => assignment.activation === "core")
    .map(({ skill }) => "  - " + JSON.stringify("//.agents/skills/" + slugify(skill.id)));
  return [
    "---",
    "name: " + slugify(agent.id),
    "description: " + JSON.stringify(agent.role + ": " + agent.description),
    "mainAgent: true",
    "subagent: true",
    ...(coreSkills.length ? ["skills:", ...coreSkills] : []),
    "---",
    "",
    promptForAgent(bundle, agent, "antigravity"),
    "",
  ].join("\n");
}

export function renderGenericAgent(bundle, agent) {
  return promptForAgent(bundle, agent, "generic") + "\n";
}

function stepAgentName(bundle, step) {
  if (step.type === "checkpoint") return step.role;
  const agent = bundle.agents.find((candidate) => candidate.id === step.agentId);
  if (!agent) return step.agentId;
  return (agent.kind === "persona" ? "Persona sintética — " : "") + agent.name;
}

export function renderWorkflowGuide(bundle) {
  const flows = bundle.workflows.map((flow) => {
    const lines = flow.steps.map((step, index) => {
      const destinations = flow.connections
        .filter((connection) => connection.from === step.id)
        .map((connection) => {
          const target = flow.steps.find((candidate) => candidate.id === connection.to);
          return stepAgentName(bundle, target) + " — " + target.name +
            (connection.feedback ? " (retorno)" : "") + (connection.label ? " · " + connection.label : "");
        });
      return [
        (index + 1) + ". **" + stepAgentName(bundle, step) + " — " + step.name + "**",
        "   - " + step.brief,
        "   - Entrega: " + step.deliverable,
        destinations.length ? "   - Passa para: " + destinations.join(", ") : "",
      ].filter(Boolean).join("\n");
    });
    return [
      "## " + flow.name + (flow.id === bundle.activeWorkflowId ? " (caminho ativo)" : ""),
      "",
      flow.description,
      "",
      ...lines,
    ].join("\n");
  });
  return [
    "# " + bundle.name,
    "",
    bundle.description,
    "",
    "Este documento descreve handoffs para a pessoa conduzir nos agentes do destino. Os agentes não são executados nem coordenados por este pacote.",
    "",
    ...flows,
    "",
    "## Decisões humanas",
    "",
    "A pessoa responsável escolhe a direção, revisa as entregas e decide quando avançar ou devolver ajustes.",
    "",
  ].join("\n");
}

function skillOutputPath(skill, target, file) {
  const directory = slugify(skill.id);
  if (target === "claude") return ".claude/skills/" + directory + "/" + file.path;
  if (target === "generic") return ".flow-agents/skills/" + directory + "/" + file.path;
  return ".agents/skills/" + directory + "/" + file.path;
}

function skillFileContents(file) {
  return { contents: file.contents, encoding: file.encoding };
}

export function filesForTargets(bundle, targets) {
  const files = new Map();
  const warnings = [];
  files.set(".flow-agents/workflow.json", JSON.stringify(bundle, null, 2) + "\n");
  files.set(".flow-agents/workflows.md", renderWorkflowGuide(bundle));

  for (const target of targets) {
    for (const agent of bundle.agents) {
      const base = slugify(agent.id);
      if (target === "codex") {
        files.set(".codex/agents/" + base + ".toml", renderCodexAgent(bundle, agent));
      } else if (target === "claude") {
        files.set(".claude/agents/" + base + ".md", renderClaudeAgent(bundle, agent));
      } else if (target === "antigravity") {
        files.set(".agents/agents/" + base + ".md", renderAntigravityAgent(bundle, agent));
      } else {
        files.set("agents/" + base + ".md", renderGenericAgent(bundle, agent));
      }
    }
    for (const skillId of selectedSkillIds(bundle)) {
      const skill = bundle.skills.find((candidate) => candidate.id === skillId);
      if (!skill || !skill.targets.includes(target)) {
        if (skill) warnings.push(skill.name + " não foi incluída para " + target + "; requisito: " + skill.requirements.join("; ") + ".");
        continue;
      }
      if (skill.distribution !== "portable") {
        warnings.push(skill.name + " depende de uma integração instalada fora do bundle.");
        continue;
      }
      if (!Array.isArray(skill.files) || !skill.files.some((file) => file.path === "SKILL.md")) {
        throw new Error("A skill " + skill.name + " não tem arquivos portáteis completos.");
      }
      for (const file of skill.files) {
        files.set(skillOutputPath(skill, target, file), skillFileContents(file));
      }
    }
  }
  return {
    files: [...files.entries()].map(([path, value]) =>
      typeof value === "string" ? { path, contents: value, encoding: "utf8" } : { path, ...value },
    ),
    warnings,
  };
}
