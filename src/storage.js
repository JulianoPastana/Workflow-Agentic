import {validProfile} from './personaFields.js'
import {validDeliverableType,validDeliverableNotes} from './deliverables.js'

export const STORAGE_KEY='oficina-v3'
const tables={agent:'agents',skill:'skills',persona:'personas'}
const legacy={agents:'Agentes',skills:'Skills',personas:'Personas Sintéticas'}
export const VALID_TONES=new Set(['','blue','purple','green','mint','violet','sand'])
const uuid=/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i
const validDate=value=>typeof value==='string' && Number.isFinite(Date.parse(value))
const iso=value=>new Date(value).toISOString()
function check(ok,message='Dados locais inválidos.'){
  if(!ok) throw new Error(message)
}

function newId(){
  if(crypto.randomUUID) return crypto.randomUUID()
  const bytes=crypto.getRandomValues(new Uint8Array(16))
  bytes[6]=(bytes[6]&15)|64
  bytes[8]=(bytes[8]&63)|128
  return Array.from(bytes,(b,i)=>([4,6,8,10].includes(i)?'-':'')+b.toString(16).padStart(2,'0')).join('')
}

export function entity(data={},now=iso(Date.now())){
  const created=validDate(data.created_at)?iso(data.created_at):now
  const updated=validDate(data.updated_at)?iso(data.updated_at):created
  return {...data,id:uuid.test(data.id)?data.id:newId(),created_at:created,updated_at:updated}
}

export function resourceFields([name,description,instructions,...extra]){
  check([name,description,instructions].every(v=>typeof v==='string'))
  return {name,description,instructions,...(extra.length?{legacy_extra:extra}:{})}
}
export const editorValues=row=>[row.name,row.description,row.instructions]
export const resourceTable=key=>tables[key]

export function migrate(data,now=iso(Date.now())){
  const library={}
  for(const [table,label] of Object.entries(legacy)){
    const rows=data.library[label]
    check(Array.isArray(rows),'Coleção ausente: '+label)
    library[table]=rows.map(values=>entity(resourceFields(values),now))
  }
  const flows=[data.current,...(data.others??[])].map(flow=>{
    check(Array.isArray(flow.steps) && typeof flow.name==='string')
    const workflow=entity({...flow,description:flow.description??''},now)
    const mapped=new Map()
    workflow.steps=flow.steps.map((source,index)=>{
      const step=entity({...source,workflow_id:workflow.id},now)
      if(source.id!=null){
        check(!mapped.has(source.id),'Identificador de etapa repetido em '+flow.name)
        mapped.set(source.id,step.id)
      }
      const refs=source.after??(index===flow.steps.length-1?flow.steps.slice(0,index).map(s=>s.id):[])
      step.after=refs.map(id=>{
        check(mapped.has(id) && id!==source.id,'Dependência inválida em '+flow.name)
        return mapped.get(id)
      })
      for(const [key,table] of Object.entries(tables)){
        const name=source[key]
        const matches=name?library[table].filter(row=>row.name===name):[]
        step[key+'_id']=matches.length===1?matches[0].id:null
        if(name && matches.length!==1) (step.unresolved??={})[key]=name
        delete step[key]
      }
      return step
    })
    return workflow
  })
  return {library,current:flows[0],others:flows.slice(1)}
}

export function validateSnapshot(snapshot){
  check(snapshot.version===3,'Versão de dados incompatível.')
  const ids=new Set()
  const indexes={}
  for(const table of [...Object.values(tables),'workflows','workflow_steps','workflow_step_dependencies','agent_skills']){
    if(table==='agent_skills' && snapshot[table]===undefined) continue
    check(Array.isArray(snapshot[table]))
    const index=indexes[table]=new Map()
    for(const row of snapshot[table]){
      check(uuid.test(row.id) && !ids.has(row.id) && validDate(row.created_at) && validDate(row.updated_at))
      ids.add(row.id)
      index.set(row.id,row)
      if(table in legacy) check(editorValues(row).every(v=>typeof v==='string'))
      if(table==='personas' && row.profile!=null) check(validProfile(row.profile),'Perfil de persona inválido.')
    }
  }
  check(indexes.workflows.has(snapshot.current_workflow_id))
  const pairs=new Set()
  for(const link of snapshot.agent_skills??[]){
    const pair=link.agent_id+':'+link.skill_id
    check(indexes.agents.has(link.agent_id) && indexes.skills.has(link.skill_id) && !pairs.has(pair),'Vínculo de agente inválido.')
    pairs.add(pair)
  }
  for(const step of snapshot.workflow_steps){
    check(indexes.workflows.has(step.workflow_id) && Number.isInteger(step.position))
    check(typeof step.title==='string' && step.title.length<=200,'Título de etapa inválido.')
    if(step.tone!=null) check(typeof step.tone==='string' && VALID_TONES.has(step.tone),'Tom inválido em '+step.title)
    if(step.deliverable_type!=null) check(validDeliverableType(step.deliverable_type),'Tipo de entrega inválido em '+step.title)
    if(step.deliverable_notes!=null) check(validDeliverableNotes(step.deliverable_notes),'Especificação de entrega inválida em '+step.title)
    for(const [key,table] of Object.entries(tables)){
      const ref=step[key+'_id']
      check(ref===null || indexes[table].has(ref),'Referência inválida em '+step.title)
    }
  }
  for(const edge of snapshot.workflow_step_dependencies){
    const target=indexes.workflow_steps.get(edge.step_id)
    const source=indexes.workflow_steps.get(edge.depends_on_id)
    check(target && source && source.workflow_id===target.workflow_id && source.position<target.position)
  }
}

function hydrate(snapshot){
  validateSnapshot(snapshot)
  const library=Object.fromEntries(Object.values(tables).map(key=>[key,snapshot[key]]))
  const agents=new Map(library.agents.map(agent=>[agent.id,agent]))
  for(const agent of library.agents) agent.skill_ids=[]
  for(const link of snapshot.agent_skills??[]) agents.get(link.agent_id).skill_ids.push(link.skill_id)
  const flows=new Map(snapshot.workflows.map(flow=>[flow.id,{...flow,steps:[]}]))
  const steps=new Map()
  for(const row of snapshot.workflow_steps){
    const step={...row,after:[]}
    steps.set(step.id,step)
    flows.get(row.workflow_id).steps.push(step)
  }
  for(const flow of flows.values()) flow.steps.sort((a,b)=>a.position-b.position)
  for(const edge of snapshot.workflow_step_dependencies) steps.get(edge.step_id).after.push(edge.depends_on_id)
  const current=flows.get(snapshot.current_workflow_id)
  flows.delete(current.id)
  return {library,current,others:[...flows.values()]}
}

function comparable(row){
  return JSON.stringify(Object.keys(row).filter(k=>k!=='updated_at').sort().map(k=>[k,row[k]]))
}
export function touch(row,previous,now,force=false){
  if(previous){
    const changed=force || comparable(row)!==comparable(previous)
    row.updated_at=changed?iso(Math.max(Date.parse(now),Date.parse(previous.updated_at)+1)):previous.updated_at
  }
  return row
}

// Build relational rows without exposing the live editor's nested structures.
export function snapshotOf({library,current,others},previous,now=iso(Date.now())){
  const result={version:3,current_workflow_id:current.id,workflows:[],workflow_steps:[],workflow_step_dependencies:[]}
  if(previous?.hm_initialized===true) result.hm_initialized=true
  if(previous?.agents_centralized===true) result.agents_centralized=true
  if(previous?.workflow_agents_upgraded===true) result.workflow_agents_upgraded=true
  const before=new Map()
  const edges=new Map()
  const dependencies=new Map()
  for(const rows of Object.values(previous??{})){
    if(Array.isArray(rows)) for(const row of rows) before.set(row.id,row)
  }
  for(const edge of previous?.workflow_step_dependencies??[]){
    edges.set(edge.step_id+':'+edge.depends_on_id,edge)
    if(!dependencies.has(edge.step_id)) dependencies.set(edge.step_id,[])
    dependencies.get(edge.step_id).push(edge.depends_on_id)
  }
  for(const table of ['skills','personas']){
    result[table]=library[table].map(row=>touch({...row},before.get(row.id),now))
  }
  const links=new Map((previous?.agent_skills??[]).map(link=>[link.agent_id+':'+link.skill_id,link]))
  result.agent_skills=[]
  result.agents=library.agents.map(({skill_ids=[],...row})=>{
    check(new Set(skill_ids).size===skill_ids.length,'Vínculo de agente repetido.')
    let changed=(previous?.agent_skills??[]).filter(link=>link.agent_id===row.id).length!==skill_ids.length
    for(const skill_id of skill_ids){
      const old=links.get(row.id+':'+skill_id)
      if(!old) changed=true
      result.agent_skills.push(old??entity({agent_id:row.id,skill_id},now))
    }
    return touch(row,before.get(row.id),now,changed)
  })
  for(const {steps,...flow} of [current,...others]){
    let changed=steps.length!==(previous?.workflow_steps??[]).filter(s=>s.workflow_id===flow.id).length
    steps.forEach(({after,...step},position)=>{
      const old=before.get(step.id)
      const refsChanged=JSON.stringify(after)!==JSON.stringify(dependencies.get(step.id)??[])
      const row=touch({...step,workflow_id:flow.id,position},old,now,refsChanged)
      if(!old || old.updated_at!==row.updated_at) changed=true
      result.workflow_steps.push(row)
      for(const parent of after){
        const edge=edges.get(step.id+':'+parent)??entity({step_id:step.id,depends_on_id:parent},now)
        result.workflow_step_dependencies.push(edge)
      }
    })
    result.workflows.push(touch(flow,before.get(flow.id),now,changed))
  }
  validateSnapshot(result)
  return result
}

function initializeHM(library,presets){
  // Older v3 snapshots had no marker. Recognize shipped content even after a rename.
  const alreadyInstalled=['skills','agents'].some(table=>presets[table].some(template=>
    library[table].some(row=>row.instructions===template.instructions &&
      (row.description===template.description || row.name===template.name))))
  if(alreadyInstalled)return
  const now=iso(Date.now())
  const skills=new Map(library.skills.map(row=>[row.name,row.id]))
  for(const {name,description,instructions} of presets.skills){
    if(skills.has(name))continue
    const skill=entity({name,description,instructions},now)
    library.skills.push(skill)
    skills.set(name,skill.id)
  }
  for(const {name,description,instructions,skills:refs} of presets.agents){
    if(library.agents.some(row=>row.name===name))continue
    const skill_ids=refs.map(ref=>skills.get(ref))
    library.agents.push(entity({name,description,instructions,skill_ids},now))
  }
}

function initializeCentralizedAgents(library,centralize){
  const now=iso(Date.now())
  for(const [name,[description,instructions]] of Object.entries(centralize.skills)){
    if(library.skills.some(row=>row.name===name)) continue
    library.skills.push(entity({name,description,instructions},now))
  }
  for(const [name,description] of Object.entries(centralize.agents)){
    if(library.agents.some(row=>row.name===name)) continue
    library.agents.push(entity({
      name,description,
      instructions:'Siga o escopo autorizado e registre evidências, decisões e dúvidas.',
      skill_ids:[]
    },now))
  }
  for(const [agentName,skillNames] of Object.entries(centralize.links)){
    const matches=library.agents.filter(row=>row.name===agentName)
    if(matches.length!==1) continue
    const agent=matches[0]
    if(agent.skill_ids?.length) continue
    const ids=skillNames.flatMap(skillName=>{
      const found=library.skills.filter(row=>row.name===skillName)
      return found.length===1?[found[0].id]:[]
    })
    if(ids.length) agent.skill_ids=ids
  }
}

function upgradeWorkflowAgents(library,upgrade){
  for(const preset of upgrade.skills){
    if(!library.skills.some(row=>row.name===preset.name)) library.skills.push(entity(preset))
  }
  for(const [name,skillNames] of Object.entries(upgrade.links)){
    const agents=library.agents.filter(row=>row.name===name)
    if(agents.length!==1) continue
    const agent=agents[0]
    const ids=new Set(agent.skill_ids)
    for(const skillName of skillNames){
      const matches=library.skills.filter(row=>row.name===skillName)
      if(matches.length===1) ids.add(matches[0].id)
    }
    agent.skill_ids=[...ids]
  }
}

export function openLibrary(storage,collections,seed,hm){
  let raw=storage.getItem(STORAGE_KEY)
  if(raw===null){
    const v2=storage.getItem('oficina-v2')
    const v1=storage.getItem('oficina-workflow')
    const old=v2!==null?JSON.parse(v2):{library:collections,current:v1===null?seed:JSON.parse(v1)}
    const now=iso(Date.now())
    const next=JSON.stringify(snapshotOf(migrate(old,now),null,now))
    validateSnapshot(JSON.parse(next))
    // The legacy keys are immutable backups, even if the new write exceeds quota.
    if(storage.getItem(STORAGE_KEY)===null) storage.setItem(STORAGE_KEY,next)
    raw=storage.getItem(STORAGE_KEY)
    check(raw!==null)
  }
  let previous=JSON.parse(raw)
  const model=hydrate(structuredClone(previous))
  const needsHM=hm && previous.hm_initialized!==true
  const needsCentralize=Boolean(hm?.centralize) && previous.agents_centralized!==true
  const needsWorkflowUpgrade=Boolean(hm?.workflowUpgrade) && previous.workflow_agents_upgraded!==true
  function save(data){
    const next=snapshotOf(data,previous)
    if(needsHM) next.hm_initialized=true
    if(needsCentralize) next.agents_centralized=true
    if(needsWorkflowUpgrade) next.workflow_agents_upgraded=true
    const encoded=JSON.stringify(next)
    check(storage.getItem(STORAGE_KEY)===raw,'Outra aba alterou a biblioteca. Recarregue antes de salvar.')
    storage.setItem(STORAGE_KEY,encoded)
    raw=encoded
    previous=structuredClone(next)
    const dates=new Map()
    for(const rows of Object.values(next)) if(Array.isArray(rows)) for(const row of rows) dates.set(row.id,row.updated_at)
    for(const row of [...Object.values(data.library).flat(),data.current,...data.others]){
      row.updated_at=dates.get(row.id)
      for(const step of row.steps??[]) step.updated_at=dates.get(step.id)
    }
  }
  if(needsHM || needsCentralize || needsWorkflowUpgrade){
    if(needsHM) initializeHM(model.library,hm)
    if(needsCentralize) initializeCentralizedAgents(model.library,hm.centralize)
    if(needsWorkflowUpgrade) upgradeWorkflowAgents(model.library,hm.workflowUpgrade)
    save(model)
  }
  return {...model,save}
}
