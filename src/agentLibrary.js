import { normalize } from './skillNames.js'

const defaults=new Map([
  ['pesquisador-ux',['Pesquisador UX','UX','mint']],
  ['avaliador-ux',['Avaliador UX','AU','blue']],
  ['designer-ui',['Designer UI','UI','violet']],
  ['revisor-interface-codigo',['Revisor de Interface','RI','violet']],
  ['especialista-acessibilidade',['Especialista em Acessibilidade','EA','mint']],
  ['design-engineer',['Design Engineer','DE','blue']],
  ['product-designer',['Product Designer','PD','violet']],
  ['redator',['Redator','RE','sand']],
  ['engenheiro-software',['Engenheiro de Software','ES','blue']],
  ['auditor-seguranca',['Auditor de Segurança','AS','violet']],
  ['qa-produto',['QA de Produto','QA','mint']],
  ['engenheiro-deploy',['Engenheiro de Deploy','ED','sand']]
])

export function agentIdentity(name){
  const preset=defaults.get(name)
  if(preset) return preset
  const title=/^[\p{Ll}\d]+(?:[-_][\p{Ll}\d]+)+$/u.test(name)
    ? name.split(/[-_]/).map((word,i)=>/^(ux|ui|ia|qa|seo)$/.test(word)
      ? word.toUpperCase() : i===0?word[0].toUpperCase()+word.slice(1):word).join(' ')
    : name
  const words=title.match(/[\p{L}\p{N}]+/gu) ?? [title]
  const initials=words.length>1?words[0][0]+words.at(-1)[0]:Array.from(words[0]).slice(0,2).join('')
  const color=['blue','mint','sand','violet'][name.codePointAt(0)%4]
  return [title,initials.toLocaleUpperCase('pt-BR'),color]
}

export function agentEntries(agents,usage){
  return agents.map(({id,name,description,instructions:body,created_at,skill_ids=[],avatar_color},index)=>{
    const [title,initials,defaultColor]=agentIdentity(name)
    const flows=usage('agent',id)
    const skills=new Set()
    for(const flow of flows) for(const step of flow.steps){
      if(step.agent_id===id && step.skill_id) skills.add(step.skill_id)
    }
    return {kind:'agent',id,name,description,body,created_at,index,title,initials,color:avatar_color||defaultColor,flows,skillIds:[...skills],assigned:skill_ids,
      keywords:normalize([name,title,description].join(' '))}
  })
}
