export const MAX_DELIVERABLE_NOTES = 2000

export const DELIVERABLE_OPTIONS = [
  ['', 'Relatório ou avaliação (.md)'],
  ['briefing', 'Briefing ou orçamento (.md)'],
  ['figma', 'Tela ou frame no Figma'],
  ['auditoria-codigo', 'Validar código (sem editar)'],
  ['implementacao-codigo', 'Construir ou alterar código']
]

const DELIVERABLE_META = {
  '': {
    chip: 'Relatório (.md)',
    hint: 'Grava a análise ou entrega textual na pasta de resultados sem alterar arquivos de código do projeto.',
    placeholder: 'Ex.: Avaliar hierarquia visual, estados vazios e priorizar até 5 melhorias.',
    rule: 'Relatório ou avaliação em Markdown — grave a entrega completa no arquivo desta etapa e não altere arquivos de código do projeto.'
  },
  briefing: {
    chip: 'Briefing / orçamento',
    hint: 'Estrutura escopo, premissas, entregáveis ou estimativa em Markdown sem alterar o código do projeto.',
    placeholder: 'Ex.: Separar escopo em Discovery, UI e Front-end com premissas, prazos e riscos.',
    rule: 'Briefing ou orçamento em Markdown — estruture objetivo, escopo, premissas, entregáveis, riscos ou estimativa no arquivo desta etapa, sem alterar arquivos de código do projeto.'
  },
  figma: {
    chip: 'Figma',
    hint: 'Usa o conector/MCP do Figma quando autorizado (ou pede link/captura) e registra decisões e links na etapa.',
    placeholder: 'Ex.: Criar variante mobile da home preservando os tokens atuais do arquivo.',
    rule: 'Tela ou revisão no Figma — com conector/MCP do Figma autorizado no ambiente, crie, ajuste ou inspecione o frame indicado e registre no arquivo desta etapa links, decisões e pendências. Sem acesso autorizado ao Figma, não afirme acesso e solicite link ou captura.'
  },
  'auditoria-codigo': {
    chip: 'Validar código',
    hint: 'Inspeciona o repositório em modo somente leitura: proíbe editar código e gera diagnóstico com evidências.',
    placeholder: 'Ex.: Revisar acessibilidade, foco por teclado, estados de erro e segurança.',
    rule: 'Validação de código (somente leitura) — inspecione os arquivos relevantes do repositório, mas NÃO crie, edite nem exclua arquivos de código do projeto nesta etapa. Registre achados, arquivos/linhas, severidade e correções recomendadas no arquivo desta etapa.'
  },
  'implementacao-codigo': {
    chip: 'Alterar código',
    hint: 'Autoriza criar ou editar arquivos do projeto seguindo as regras locais e registrar o resumo na etapa.',
    placeholder: 'Ex.: Implementar o ajuste proposto nos componentes preservando os tokens de theme.css.',
    rule: 'Construção ou alteração no código — você está autorizado a criar ou editar arquivos de código do escopo desta etapa, respeitando os padrões do repositório, sem sobrescrever entregas anteriores em resultados/ e NUNCA alterando .env*, .git/, .agents/, .codex/ ou configurações de credenciais/CI sem confirmação explícita do usuário. Registre no arquivo desta etapa os arquivos alterados, decisões e o que foi possível verificar.'
  }
}

export function validDeliverableType(value) {
  return typeof value === 'string' && Object.hasOwn(DELIVERABLE_META, value)
}

export function validDeliverableNotes(value) {
  return (
    typeof value === 'string' &&
    value.length <= MAX_DELIVERABLE_NOTES &&
    [...value].length <= MAX_DELIVERABLE_NOTES
  )
}

export function deliverableMeta(type = '') {
  return DELIVERABLE_META[validDeliverableType(type) ? type : '']
}

export function deliverableChip(step) {
  const type = validDeliverableType(step?.deliverable_type) ? step.deliverable_type : ''
  const hasNotes = Boolean(step?.deliverable_notes?.trim())
  if (!type && !hasNotes) return null
  return {
    label: 'Entrega · ' + DELIVERABLE_META[type].chip,
    writesCode: type === 'implementacao-codigo'
  }
}

export function deliverableBrief(step,inChat=false) {
  const type = validDeliverableType(step?.deliverable_type) ? step.deliverable_type : ''
  const notes = (step?.deliverable_notes ?? '').trim()
  const rule = DELIVERABLE_META[type].rule
  const lines = ['Modo e entrega da etapa (inviolável): ' + (inChat
    ? rule.replace('no arquivo desta etapa','na conversa').replace('grave a entrega','apresente a entrega')
    : rule)]
  if (notes) {
    lines.push(
      'Especificação complementar da entrega (não revoga os limites do modo acima):',
      '> ' + notes.replace(/\r\n?|\n/g, '\n> ')
    )
  }
  return lines.join('\n')
}
