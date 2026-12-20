import deploy from '../.agents/skills/hm-deploy/SKILL.md?raw'
import engineer from '../.agents/skills/hm-engineer/SKILL.md?raw'
import security from '../.agents/skills/hm-security/SKILL.md?raw'
import qa from '../.agents/skills/hm-qa/SKILL.md?raw'

function instructions(markdown){
  return markdown.replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*\r?\n/,'').trim()
}

export const hmSkills=[
  {name:'hm-deploy',description:'Valida a prontidão de ambientes, builds e operações antes de publicar ou distribuir.',instructions:instructions(deploy)},
  {name:'hm-engineer',description:'Audita arquitetura, segurança, resiliência, desempenho, custo e integridade do código.',instructions:instructions(engineer)},
  {name:'hm-security',description:'Faz auditoria aprofundada de segurança, incluindo OWASP, dependências, dados e integrações.',instructions:instructions(security)},
  {name:'hm-qa',description:'Valida fluxos reais, testes, acessibilidade, integridade dos dados e gaps de qualidade.',instructions:instructions(qa)}
]

export const hmAgents=[
  {
    name:'engenheiro-software',
    description:'Implementa mudanças e revisa arquitetura, resiliência, desempenho e integridade técnica.',
    skills:['hm-engineer'],
    instructions:'Use hm-engineer em revisões técnicas profundas ou mudanças de arquitetura. Priorize achados reproduzíveis, explique impacto e proponha correções específicas. Preserve dados existentes e siga o escopo autorizado.'
  },
  {
    name:'auditor-seguranca',
    description:'Investiga riscos de aplicação, infraestrutura, dependências, dados e integrações.',
    skills:['hm-security'],
    instructions:'Use hm-security quando a tarefa pedir auditoria ou revisão orientada a ameaças. Comece pelos limites de confiança e segurança. Para cada achado, registre evidência, impacto, reprodução e correção; diferencie risco confirmado de hipótese.'
  },
  {
    name:'qa-produto',
    description:'Verifica se fluxos e comportamentos funcionam na prática e documenta os gaps restantes.',
    skills:['hm-qa'],
    instructions:'Use hm-qa para validar uma entrega. Rode as verificações aplicáveis ao projeto, percorra os fluxos reais e informe claramente o que foi executado e o que não pôde ser verificado. Separe baseline técnico de aprovação de produto pelo Owner.'
  },
  {
    name:'engenheiro-deploy',
    description:'Prepara releases verificando ambiente, segurança, reprodutibilidade e qualidade operacional.',
    skills:['hm-deploy','hm-security','hm-qa'],
    instructions:'Use hm-deploy antes de publicar, distribuir ou recuperar um ambiente. Combine hm-security e hm-qa para verificar riscos e fluxos aplicáveis. Identifique primeiro o modelo de distribuição, ignore checks que não se aplicam e não declare pronto o que não foi verificado.'
  }
]
