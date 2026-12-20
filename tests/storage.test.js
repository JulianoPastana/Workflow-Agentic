import test from 'node:test'
import assert from 'node:assert/strict'
import { openLibrary,STORAGE_KEY,entity,resourceFields } from '../src/storage.js'
import { projectRecord,projectRows,recordInstallation } from '../src/projectStorage.js'

const library={
  Skills:[['revisão','quando','# Passos\n\n- Teste','08']],
  Agentes:[['agente','papel','limites']],
  'Personas Sintéticas':[['perfil','contexto','objetivos']]
}
const current={name:'Atual',description:'descrição',steps:[
  {id:'s1',title:'A',agent:'agente',skill:'revisão',persona:'perfil',role:'simula',after:[],x:9,y:49},
  {id:'s2',title:'B',agent:'agente',persona:'',skill:'',after:['s1']}
]}
const legacy={library,current,others:[{...current,name:'Outro'}]}
function fixture(){
  const data=new Map([['oficina-v2',JSON.stringify(legacy)]])
  const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)}
  return {data,storage,read:()=>JSON.parse(data.get(STORAGE_KEY)),open:()=>openLibrary(storage,library,current)}
}
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4})-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const hm={
  skills:[{name:'hm-qa',description:'Testes',instructions:'Validar fluxos'}],
  agents:[{name:'qa-produto',description:'QA',instructions:'Verificar resultado',skills:['hm-qa']}]
}
const openHM=storage=>openLibrary(storage,library,current,hm)

test('HM inicializa por biblioteca e preserva IDs, renomeações e exclusão integral',()=>{
  const {storage,read}=fixture()
  const model=openHM(storage)
  const skill=model.library.skills.at(-1)
  const agent=model.library.agents.at(-1)
  assert.equal(read().hm_initialized,true)
  assert.deepEqual(agent.skill_ids,[skill.id])
  skill.name='meu-teste'
  agent.name='meu-agente'
  model.save(model)
  const renamed=read()
  const next=openHM(storage)
  assert.deepEqual(read(),renamed)
  assert.equal(next.library.skills.at(-1).id,skill.id)
  assert.equal(next.library.agents.at(-1).id,agent.id)
  next.library.agents.pop()
  next.library.skills.pop()
  next.save(next)
  const deleted=read()
  openHM(storage)
  assert.deepEqual(read(),deleted)
  assert.equal(openHM(fixture().storage).library.skills.at(-1).name,'hm-qa')
})

test('v3 sem marcador reconhece um modelo renomeado e não repõe o agente excluído',()=>{
  const {storage,open,read}=fixture()
  const old=open()
  old.library.skills.push(entity({...hm.skills[0],name:'qa-local'}))
  old.save(old)
  const before=read()
  openHM(storage)
  assert.deepEqual(read(),{...before,hm_initialized:true})
})

test('v3 preserva skill homônima personalizada e usa o UUID no novo agente',()=>{
  const {storage,open}=fixture()
  const old=open()
  const own=entity({...hm.skills[0],instructions:'Meu texto'})
  old.library.skills.push(own)
  old.save(old)
  const next=openHM(storage)
  assert.deepEqual(next.library.skills.filter(s=>s.name===own.name),[own])
  assert.deepEqual(next.library.agents.at(-1).skill_ids,[own.id])
})

test('falha de gravação não separa o marcador dos modelos e permite nova tentativa',()=>{
  const {storage,open,read}=fixture()
  open()
  const before=read()
  assert.throws(()=>openHM({...storage,setItem(){throw Error('quota')}}),/quota/)
  assert.deepEqual(read(),before)
  openHM(storage)
  assert.equal(read().hm_initialized,true)
  assert.equal(read().skills.length,before.skills.length+1)
  openHM({...storage,setItem(){throw Error('não deve regravar')}})
})

function verify(rows){
  const ids=new Set()
  for(const row of rows){
    assert.match(row.id,uuid)
    assert(!ids.has(row.id))
    ids.add(row.id)
    for(const field of ['created_at','updated_at']) assert.equal(new Date(row[field]).toISOString(),row[field])
  }
}

test('v2 preserva originais, dados, posições, vínculos e etapas com IDs repetidos em fluxos diferentes',()=>{
  const {data,open,read}=fixture()
  open()
  const v3=read()
  verify(Object.values(v3).filter(Array.isArray).flat())
  assert.deepEqual(v3.skills[0].legacy_extra,['08'])
  assert.equal(v3.skills[0].instructions,library.Skills[0][2])
  assert.equal(v3.workflow_steps.length,4)
  for(const flow of v3.workflows){
    const [a,b]=v3.workflow_steps.filter(s=>s.workflow_id===flow.id)
    assert.deepEqual([a.agent_id,a.persona_id,a.skill_id,a.x,a.y,a.role],[v3.agents[0].id,v3.personas[0].id,v3.skills[0].id,9,49,'simula'])
    assert.equal(v3.workflow_step_dependencies.find(d=>d.step_id===b.id).depends_on_id,a.id)
  }
  const reopened=open()
  reopened.save(reopened)
  assert.deepEqual(read(),v3)
  assert.equal(data.get('oficina-v2'),JSON.stringify(legacy))
})

test('v1 recupera dependências implícitas e não descarta referências não encontradas',()=>{
  const {data,open}=fixture()
  data.clear()
  const v1=structuredClone(current)
  delete v1.steps[1].after
  v1.steps[1].agent='ausente'
  data.set('oficina-workflow',JSON.stringify(v1))
  const model=open()
  const [a,b]=model.current.steps
  assert.deepEqual(b.after,[a.id])
  assert.equal(b.agent_id,null)
  assert.equal(b.unresolved.agent,'ausente')
  assert.equal(data.get('oficina-workflow'),JSON.stringify(v1))
})

test('renomear mantém ID e criação, atualiza somente o necessário e duplicar gera outro ID',()=>{
  const {open,read}=fixture()
  const m=open(), prev=read()
  const skill=m.library.skills[0]
  skill.name='outro nome'
  m.library.skills.push(entity(resourceFields(['cópia','quando','teste'])))
  m.save(m)
  const next=read()
  assert.equal(skill.id,prev.skills[0].id)
  assert.equal(skill.created_at,prev.skills[0].created_at)
  assert(skill.updated_at>prev.skills[0].updated_at)
  assert.notEqual(skill.id,next.skills[1].id)
  assert.deepEqual(next.workflow_steps,prev.workflow_steps)
  assert.deepEqual(next.workflows,prev.workflows)
  assert.equal(open().current.steps[0].skill_id,skill.id)
})

test('mudar dependência atualiza etapa e fluxo, trocar fluxo não altera datas',()=>{
  const {open,read}=fixture()
  const m=open(),prev=read()
  m.current.steps[1].after=[]
  m.save(m)
  const next=read()
  assert(next.workflow_steps[1].updated_at>prev.workflow_steps[1].updated_at)
  assert(next.workflows[0].updated_at>prev.workflows[0].updated_at)
  assert.equal(next.workflow_step_dependencies.length,1)
  ;[m.current,m.others[0]]=[m.others[0],m.current]
  m.save(m)
  assert.deepEqual(read().workflows,next.workflows.slice().reverse())
})

test('falha de armazenamento, JSON corrompido e outra aba não substituem registros válidos',()=>{
  const {data,storage,open,read}=fixture()
  const write=storage.setItem
  storage.setItem=()=>{throw Error('quota')}
  assert.throws(open,/quota/)
  assert.equal(data.get('oficina-v2'),JSON.stringify(legacy))
  assert(!data.has(STORAGE_KEY))
  storage.setItem=write
  const a=open(),b=open()
  a.current.name='mudou'
  a.save(a)
  assert.throws(()=>b.save(b),/Outra aba/)
  assert.equal(read().workflows[0].name,'mudou')
  data.set(STORAGE_KEY,'{')
  assert.throws(open)
  assert.equal(data.get(STORAGE_KEY),'{')
  data.delete(STORAGE_KEY)
  data.set('oficina-v2','{')
  assert.throws(open)
  assert(!data.has(STORAGE_KEY))
})

test('projetos mantêm ID e instalações, sem expor handles e hashes nas linhas de nuvem',()=>{
  const {current}=fixture().open()
  const handle={name:'local'}
  const id=crypto.randomUUID()
  const project=projectRecord({handle,id,installed:{atual:'hash',antigo:'preservar'}},[current],f=>f.name.toLowerCase())
  assert.equal(project.id,id)
  assert.equal(project.handle,handle)
  assert.equal(project.installed.antigo,'preservar')
  const before=projectRows([project])
  assert.equal(before.project_workflows[0].workflow_id,current.id)
  assert(!JSON.stringify(before).includes('hash'))
  assert(!('handle' in before.projects[0]))
  recordInstallation(project,current,'atual','novo')
  const next=projectRows([project])
  verify([...next.projects,...next.project_workflows])
  assert.equal(next.project_workflows[0].id,before.project_workflows[0].id)
  assert(next.projects[0].updated_at>before.projects[0].updated_at)
})

test('prepara as nove tabelas com dono e referências UUID sem dados do dispositivo',async()=>{
  const {supabaseRows}=await import('../src/supabaseRows.js')
  const {read,open}=fixture()
  const model=open()
  const project=projectRecord({handle:{name:'demo'},installed:{atual:'local-secret'}},[model.current],f=>f.name.toLowerCase())
  const owner=crypto.randomUUID()
  const rows=supabaseRows(read(),[project],owner)
  assert.equal(Object.keys(rows).length,9)
  verify(Object.values(rows).flat())
  assert(Object.values(rows).flat().every(row=>row.owner_id===owner))
  assert.equal(rows.workflow_steps[0].skill_id,rows.skills[0].id)
  assert.equal(rows.project_workflows[0].project_id,project.id)
  assert(!JSON.stringify(rows).includes('local-secret'))
  assert(!('legacy_extra' in rows.skills[0]))
  assert.throws(()=>supabaseRows(read(),[project],null))
  const unresolved=read()
  unresolved.workflow_steps[0].unresolved={agent:'ausente'}
  assert.throws(()=>supabaseRows(unresolved,[],owner))
})

test('dependência inválida impede a gravação sem eliminar dados de origem',()=>{
  const {open,data}=fixture()
  const broken=structuredClone(legacy)
  broken.current.steps[0].after=['ausente']
  const raw=JSON.stringify(broken)
  data.set('oficina-v2',raw)
  assert.throws(open,/Dependência inválida/)
  assert.equal(data.get('oficina-v2'),raw)
  assert(!data.has(STORAGE_KEY))
})

test('v3 anterior não converte uso em vínculo direto; vínculos persistem e mantêm UUID na edição',async()=>{
  const {open,read,data}=fixture()
  open()
  const old=read()
  delete old.agent_skills
  data.set(STORAGE_KEY,JSON.stringify(old))
  const model=open()
  const agent=model.library.agents[0]
  assert.deepEqual(agent.skill_ids,[])
  const second=entity(resourceFields(['Segunda','Descrição','Instruções']))
  model.library.skills.push(second)
  agent.skill_ids=[second.id,model.library.skills[0].id]
  model.save(model)
  const first=read()
  verify(first.agent_skills)
  assert.equal(first.agent_skills.length,2)
  assert(first.agents[0].updated_at>old.agents[0].updated_at)
  assert.deepEqual(first.workflow_steps,old.workflow_steps)
  const reopened=open()
  assert.deepEqual(reopened.library.agents[0].skill_ids,agent.skill_ids)
  reopened.library.skills[1].name='Renomeada'
  reopened.library.agents[0].skill_ids=[second.id]
  reopened.save(reopened)
  assert.deepEqual(read().agent_skills,[first.agent_skills[0]])
  const {supabaseRows}=await import('../src/supabaseRows.js')
  const rows=supabaseRows(read(),[],crypto.randomUUID())
  assert.equal(rows.agent_skills[0].agent_id,agent.id)
  assert.equal(rows.agent_skills[0].skill_id,second.id)
  reopened.library.agents[0].skill_ids.push(second.id)
  assert.throws(()=>reopened.save(reopened),/Vínculo/)
  reopened.library.agents[0].skill_ids=[second.id]
  reopened.library.skills.pop()
  assert.throws(()=>reopened.save(reopened),/Vínculo/)
  assert.deepEqual(read().agent_skills,[first.agent_skills[0]])
  const clean=open()
  clean.library.agents=[]
  for(const f of [clean.current,...clean.others]) for(const s of f.steps) s.agent_id=null
  clean.save(clean)
  assert.deepEqual(read().agent_skills,[])
})
