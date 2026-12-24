import { entity } from './storage.js'
import { hmDefaultInstructions } from './hmDefaultInstructions.js'

export const defaultAgents = {
  'product-designer': 'Relaciona objetivos, necessidades do público e decisões de produto. Registra critérios de aceite e dúvidas.',
  'pesquisador-ux': 'Explora hipóteses de uso e identifica o que precisa de pesquisa com pessoas reais.',
  'avaliador-ux': 'Percorre a jornada para identificar atritos e recomendar melhorias de usabilidade.',
  'designer-ui': 'Avalia a composição visual, a consistência dos componentes e os estados da interface.',
  'revisor-interface-codigo': 'Revisa uma interface renderizada a partir do briefing, das referências e dos padrões do projeto.',
  'especialista-acessibilidade': 'Identifica barreiras de acesso e registra quais verificações exigem uma implementação funcional.',
  'design-engineer': 'Cria e ajusta frames no Figma dentro do escopo autorizado e preserva componentes compartilhados.',
  'redator': 'Organiza os dados recebidos em uma entrega clara e identifica informações pendentes.',
  'engenheiro-software': 'Implementa o escopo aprovado seguindo a arquitetura e os padrões do projeto.',
  'qa-produto': 'Verifica os critérios de aceite e documenta evidências, falhas e limitações.'
}

export const defaultSkills = {
  'briefing-de-produto': [
    'Transforma texto, documentos e referências visuais em um escopo verificável.',
    'Identifique público, tarefa, objetivo, restrições e exemplos de sucesso e erro. Indique a origem das decisões e separe hipóteses. Pergunte sobre lacunas que mudem a entrega e aguarde as respostas necessárias antes de fechar critérios.'
  ],
  'handoff-de-design': [
    'Define e revisa entregas de design a partir dos padrões do projeto.',
    'Mapeie a jornada em telas, estados e transições. Reutilize os componentes e tokens do destino, documente exceções e indique o que ainda precisa de revisão.'
  ],
  'revisao-interface-em-codigo': [
    'Revisa a interface em execução ou por meio de capturas existentes.',
    'Compare a jornada, a hierarquia, os estados, a legibilidade e a adaptação de tela aos critérios e às referências disponíveis. Verifique teclado e foco quando houver acesso ao render. Identifique visual observado, inferência de código e verificação pendente. Registre o impacto e o ajuste sugerido. Se o pedido não envolver interface, indique que a etapa não se aplica.'
  ],
  'analise-heuristica': [
    'Avalie a experiência com critérios consistentes e severidade clara.',
    'Percorra cada tarefa e registre a heurística violada, evidência, gravidade de 0 a 4 e correção sugerida.'
  ],
  'sintese-de-pesquisa': [
    'Transforme evidências em achados, oportunidades e recomendações.',
    'Agrupe achados por tema. Separe evidências, simulações e lacunas. Priorize ações por impacto.'
  ],
  'roteiro-de-entrevista': [
    'Prepare conversas abertas a partir de hipóteses e objetivos.',
    'Formule perguntas abertas sobre situações recentes. Inclua perguntas de aprofundamento sem sugerir respostas.'
  ],
  'revisao-figma': [
    'Revisar um frame antes do handoff.',
    'Inspecione o frame ou peça uma captura. Compare hierarquia, estados, tokens e espaçamentos com o design system.'
  ],
  'revisao-acessibilidade': [
    'Identificar barreiras de acesso e verificações pendentes na interface.',
    'Verifique legibilidade, contraste mensurável, uso de cor, rótulos e áreas de toque. Liste testes de teclado, foco e leitor de tela que ainda exigem execução.'
  ],
  'hm-engineer': [
    'Audita arquitetura, segurança, resiliência, desempenho, custo e integridade do código.',
    hmDefaultInstructions['hm-engineer']
  ],
  'hm-qa': [
    'Valida fluxos reais, testes, acessibilidade, integridade dos dados e gaps de qualidade.',
    hmDefaultInstructions['hm-qa']
  ]
}

export const defaultAgentSkills = {
  'pesquisador-ux': ['roteiro-de-entrevista', 'sintese-de-pesquisa'],
  'avaliador-ux': ['analise-heuristica'],
  'designer-ui': ['revisao-figma'],
  'especialista-acessibilidade': ['revisao-acessibilidade'],
  'revisor-interface-codigo': ['revisao-interface-em-codigo'],
  'design-engineer': ['handoff-de-design'],
  'redator': ['sintese-de-pesquisa'],
  'engenheiro-software': ['hm-engineer'],
  'qa-produto': ['hm-qa']
}

export const optionalAgentSkills = {
  'product-designer': ['hm-designer','hm-ux-flow','briefing-de-produto','impeccable'],
  'avaliador-ux': ['hm-ux-flow'],
  'designer-ui': ['emil-design-eng','senior-eye','apple-design','design-taste-frontend','revisao-interface-em-codigo'],
  'revisor-interface-codigo': ['emil-design-eng','senior-eye','apple-design'],
  'design-engineer': ['emil-design-eng'],
  'engenheiro-software': ['hm-performance','hm-data-integrity','hm-init'],
  'auditor-seguranca': ['hm-security'],
  'qa-produto': ['break-ui'],
  'engenheiro-deploy': ['hm-deploy','hm-security','hm-qa']
}

export function suggestedAgentSkills(agent, skills) {
  const names = [...(defaultAgentSkills[agent.name] ?? []), ...(optionalAgentSkills[agent.name] ?? [])]
  return names.flatMap(name => {
    const matches = skills.filter(skill => skill.name === name)
    return matches.length === 1 && !(agent.skill_ids ?? []).includes(matches[0].id) ? [matches[0]] : []
  })
}

const deliveries = {
  'engenheiro-software': 'implementacao-codigo',
  'qa-produto': 'auditoria-codigo',
  'auditor-seguranca': 'auditoria-codigo',
  'engenheiro-deploy': 'auditoria-codigo',
  'design-engineer': 'figma'
}

export function defaultDelivery(agentName = '') {
  return Object.hasOwn(deliveries, agentName) ? deliveries[agentName] : ''
}

function stage(title, agent, notes, { after, type = defaultDelivery(agent) } = {}) {
  return { title, agent, notes, after, type }
}

const reviewFrames = stage('Revisar frames', 'designer-ui',
  'Compare os frames produzidos com o escopo. Confira estados, responsividade e acessibilidade. Entregue links e pendências para aprovação no Codex.')

const correctionsAndReview = [
  stage('Corrigir falhas confirmadas', 'engenheiro-software',
    'Corrija somente falhas confirmadas pelo QA dentro do escopo. Se não houver falhas, registre isso e prossiga sem editar. Não publique.',
    { after: [0, 1, 2] }),
  stage('Concluir a verificação', 'qa-produto',
    'Reverifique correções autorizadas e relate critérios atendidos, bloqueios e verificações pendentes. Apresente a entrega no Codex para decisão humana. Não faça deploy.',
    { after: [0, 2, 3] })
]

export const templates = [
  {
    id: 'produto', group: 'Planejar', name: 'Estruturar um produto',
    summary: 'Briefing com público, escopo inicial e decisões em aberto.',
    placeholder: 'Cole sua ideia ou indique o documento que descreve o produto.',
    steps: [
      stage('Entender o problema', 'product-designer',
        'Leia o material. Pergunte no Codex apenas o que falta sobre público, problema, objetivo, restrições e como medir sucesso. Aguarde as respostas necessárias.'),
      stage('Explorar perfis de uso', 'pesquisador-ux',
        'Use as personas fornecidas quando houver. Se o público estiver definido, explore cenários de uso, obstáculos e hipóteses a validar. Identifique simulações como hipóteses. Se faltar contexto, registre a lacuna.'),
      stage('Fechar o briefing', 'product-designer',
        'Consolide problema, público, jornada, prioridades, limites da primeira versão, critérios de aceite e dúvidas. Apresente o briefing para revisão no Codex.',
        { after: [0, 1], type: 'briefing' })
    ]
  },
  {
    id: 'orcamento', group: 'Planejar', name: 'Montar orçamento',
    summary: 'Proposta editável com escopo, esforço, prazo e valores disponíveis.',
    placeholder: 'Cole o pedido do cliente. Inclua prazos, valores ou sua tarifa, se já souber.',
    steps: [
      stage('Delimitar o trabalho', 'product-designer',
        'Identifique entregas, quantidade de telas, plataformas, revisões, dependências e exclusões. Pergunte no Codex sobre lacunas que mudam o orçamento e aguarde as respostas.'),
      stage('Estimar por fase', 'product-designer',
        'Estime faixas de esforço por fase e explicite premissas. Diferencie horas de trabalho de prazo corrido. Consulte a tarifa ou preço informado e apresente o cálculo. Deixe valores sem base a definir.'),
      stage('Redigir a proposta', 'redator',
        'Organize escopo, fases, esforço, prazo, valores, moeda, condições fornecidas e pendências. Confira totais e apresente para aprovação no Codex. Não envie ao cliente.',
        { after: [0, 1], type: 'briefing' })
    ]
  },
  {
    id: 'validar', group: 'Design', name: 'Validar layout',
    summary: 'Relatório priorizado de UX, UI e acessibilidade.',
    placeholder: 'Qual tarefa a pessoa precisa concluir? Indique o frame ou as capturas.',
    steps: [
      stage('Avaliar a jornada', 'avaliador-ux',
        'Examine a tarefa principal, prevenção e recuperação de erros e feedback das ações. Peça o material visual se faltar. Mantenha o Figma em leitura.'),
      stage('Revisar a interface', 'designer-ui',
        'Avalie hierarquia, legibilidade, consistência e adaptação a telas menores. Registre evidências por frame sem editar o Figma.',
        { after: [] }),
      stage('Identificar barreiras', 'especialista-acessibilidade',
        'Registre barreiras observáveis e limitações do material sem editar o Figma. Separe verificações pendentes de falhas confirmadas.',
        { after: [] }),
      stage('Priorizar melhorias', 'product-designer',
        'Agrupe duplicatas e apresente itens numerados com evidência, impacto e ajuste sugerido. Peça a seleção dos itens aprovados no Codex e registre a lista para Ajustar no Figma. Encerre sem editar o arquivo.',
        { after: [0, 1, 2] })
    ]
  },
  {
    id: 'criar', group: 'Design', name: 'Criar layout no Figma',
    summary: 'Frames com as telas e os estados definidos no briefing.',
    placeholder: 'Descreva a jornada, as telas desejadas e o arquivo de destino.',
    steps: [
      stage('Definir telas e estados', 'product-designer',
        'Extraia a jornada do briefing, liste telas e estados principais e confirme no Codex dúvidas sobre escopo e destino antes de criar os frames.'),
      stage('Criar frames', 'design-engineer',
        'Com acesso de edição autorizado, crie os frames no destino combinado usando componentes e tokens existentes. Inclua estados relevantes e versões responsivas. Se faltar acesso, pause e solicite permissão.'),
      reviewFrames
    ]
  },
  {
    id: 'ajustar', group: 'Design', name: 'Ajustar no Figma',
    summary: 'Frames atualizados com os ajustes aprovados e um resumo das mudanças.',
    placeholder: 'Indique o frame e descreva os ajustes ou cole os itens aprovados na revisão.',
    steps: [
      stage('Conferir alterações', 'product-designer',
        'Identifique o frame e liste os pedidos diretos ou itens já aprovados. Em caso de dúvida sobre itens ou destino, aguarde a decisão no Codex antes de editar.'),
      stage('Aplicar ajustes', 'design-engineer',
        'Com acesso autorizado, aplique apenas os itens confirmados no frame indicado. Preserve os demais estados e componentes compartilhados. Se faltar acesso, pause e solicite permissão. Registre links e mudanças.'),
      reviewFrames
    ]
  },
  {
    id: 'codigo', group: 'Código', name: 'Implementar a partir do Figma',
    summary: 'Tela implementada com registro de QA, correções e pendências.',
    placeholder: 'Indique o frame de referência e a tela a implementar.',
    steps: [
      stage('Definir critérios de aceite', 'product-designer',
        'Analise o design ou briefing com foco em UX e UI. Liste comportamentos, estados, variações responsivas e critérios verificáveis. Confirme dúvidas de escopo no Codex.'),
      stage('Implementar a tela', 'engenheiro-software',
        'Em projeto novo confirmado, use a skill hm-init antes da implementação. Se ela estiver indisponível, peça orientação. Em projeto existente, siga a estrutura atual. Implemente os critérios definidos na pasta indicada. Não publique.'),
      stage('Verificar a implementação', 'qa-produto',
        'Com autorização, verifique a jornada, fidelidade visual, responsividade e acessibilidade. Registre falhas reproduzíveis e critérios pendentes.',
        { after: [0, 1] }),
      ...correctionsAndReview
    ]
  },
  {
    id: 'codigo-briefing', group: 'Código', name: 'Implementar a partir de um briefing',
    summary: 'Código a partir de um briefing ou referências, com descoberta, implementação e QA.',
    placeholder: 'O que deve acontecer? Ex.: permitir salvar rascunhos e retomar a edição depois.',
    referencesPlaceholder: 'Links, documentos, imagens ou caminhos de arquivos do projeto',
    steps: [
      stage('Definir o comportamento esperado', 'product-designer',
        'Use o briefing, documentos, imagens, referências e arquivos do projeto que estiverem acessíveis. Identifique o comportamento pedido e registre critérios verificáveis de sucesso e erro. Se a referência não abrir, peça uma captura ou arquivo; se puder avançar com o briefing, registre o que ficou de fora. Para projeto novo, descubra o que a pessoa quer criar antes de decidir a stack.'),
      stage('Implementar a funcionalidade', 'engenheiro-software',
        'Em projeto novo confirmado, use hm-init antes de implementar. Aplique a stack acordada. Em projeto existente, reutilize seus padrões e componentes. Implemente os critérios definidos, incluindo estados de interface quando aplicável. Não publique.'),
      stage('Validar o resultado contra o briefing', 'qa-produto',
        'Compare cada critério com a implementação. Com autorização, verifique o fluxo principal, entradas inválidas, recuperação de erros e regressões. Se houver interface, inclua responsividade e acessibilidade. Registre evidências, falhas reproduzíveis e o que ficou sem verificação.',
        { after: [0, 1] }),
      ...correctionsAndReview,
      stage('Revisar a interface renderizada', 'revisor-interface-codigo',
        'Se houver interface no escopo, compare a implementação com os critérios, os padrões locais e as referências visuais disponíveis. Inspecione o render em tamanhos relevantes quando acessível e relate pendências sem editar. Se não houver interface no escopo, registre a etapa como não aplicável.',
        { after: [0, 4] })
    ]
  }
]

function ensureSkillId(skills, name) {
  const existing = skills.find(row => row.name === name)
  if (existing) return existing.id
  const [description, instructions] = defaultSkills[name]
  const row = entity({ name, description, instructions })
  skills.push(row)
  return row.id
}

function ensureAgentId(library, name) {
  const existing = library.agents.find(row => row.name === name)
  if (existing) {
    existing.skill_ids ??= []
    return existing.id
  }
  const required = (defaultAgentSkills[name] ?? []).map(skill => ensureSkillId(library.skills, skill))
  const optional = suggestedAgentSkills({name,skill_ids:required}, library.skills).map(skill=>skill.id)
  const skill_ids = [...required,...optional]
  const row = entity({
    name,
    description: defaultAgents[name],
    instructions: 'Siga o escopo autorizado e registre evidências, decisões e dúvidas.',
    skill_ids
  })
  library.agents.push(row)
  return row.id
}

export function createTemplate(template, library, name = template.name) {
  if (template.id === 'codigo-briefing') ensureSkillId(library.skills, 'briefing-de-produto')
  const flow = entity({ name, template_id: template.id, description: template.summary, steps: [] })
  for (const { title, agent, type, notes, after } of template.steps) {
    const inputs = after ?? (flow.steps.length ? [flow.steps.length - 1] : [])
    flow.steps.push(entity({
      workflow_id: flow.id, title,
      agent_id: ensureAgentId(library, agent),
      skill_id: null,
      persona_id: null, role: '', tone: 'blue',
      deliverable_type: type, deliverable_notes: notes,
      after: inputs.map(index => flow.steps[index].id)
    }))
  }
  return flow
}
