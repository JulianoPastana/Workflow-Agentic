import deploy from '../.agents/skills/hm-deploy/SKILL.md?raw'
import engineer from '../.agents/skills/hm-engineer/SKILL.md?raw'
import security from '../.agents/skills/hm-security/SKILL.md?raw'
import qa from '../.agents/skills/hm-qa/SKILL.md?raw'
import init from './presets/hm-init.md?raw'
import {defaultAgentSkills,defaultSkills,optionalAgentSkills} from './templates.js'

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
    instructions:'Use hm-engineer em revisões técnicas profundas e mudanças de arquitetura. Em projeto existente, descubra as convenções locais e preserve a stack. Em projeto novo confirmado, aplique hm-init antes de escrever código. Priorize mudanças rastreáveis ao pedido e achados sustentados por evidência.'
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
    instructions:'Use hm-qa para validar uma entrega. Com autorização, percorra os fluxos reais e verifique os critérios solicitados. Use break-ui para estados extremos de interface quando disponível. Registre ambiente, evidência, regressões e o que ficou sem verificação. Separe baseline técnico de aprovação de produto pelo Owner.'
  },
  {
    name:'engenheiro-deploy',
    description:'Prepara releases verificando ambiente, segurança, reprodutibilidade e qualidade operacional.',
    skills:['hm-deploy','hm-security','hm-qa'],
    instructions:'Use hm-deploy antes de publicar, distribuir ou recuperar um ambiente. Combine hm-security e hm-qa para verificar riscos e fluxos aplicáveis. Identifique primeiro o modelo de distribuição, ignore checks que não se aplicam e não declare pronto o que não foi verificado.'
  }
]

export const workflowAgentUpgrade={
  skills:[
    {name:'hm-init',description:'Descobre requisitos e define a base técnica de um projeto novo.',instructions:instructions(init)},
    ...['briefing-de-produto','handoff-de-design','revisao-interface-em-codigo'].map(name=>{
      const [description,instructions]=defaultSkills[name]
      return {name,description,instructions}
    })
  ],
  links:Object.fromEntries([...new Set([...Object.keys(defaultAgentSkills),...Object.keys(optionalAgentSkills)])]
    .map(name=>[name,[...(defaultAgentSkills[name]??[]),...(optionalAgentSkills[name]??[])]]))
}
