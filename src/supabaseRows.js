import {projectRows} from './projectStorage.js'
import {validateSnapshot} from './storage.js'

// Pure conversion for the future authenticated uploader. Never send the
// local snapshot directly: it can include legacy data and device state.
export function supabaseRows(snapshot,projects,ownerId){
  validateSnapshot(snapshot)
  if(!ownerId) throw Error('Informe o usuário autenticado.')
  if(snapshot.workflow_steps.some(step=>Object.keys(step.unresolved??{}).length)){
    throw Error('Revise os vínculos antigos das etapas antes de enviar.')
  }
  const ids=new Set(snapshot.workflows.map(f=>f.id))
  for(const project of projects){
    for(const path of Object.keys(project.installed)){
      if(!ids.has(project.workflow_links[path]?.workflow_id)){
        throw Error('Revise as instalações antigas do projeto '+project.name+'.')
      }
    }
  }
  const columns={
    skills:['name','description','instructions'],
    agents:['name','description','instructions','avatar_color'],
    personas:['name','description','instructions','profile'],
    workflows:['name','description'],
    projects:['name'],
    agent_skills:['agent_id','skill_id'],
    workflow_steps:['workflow_id','position','title','agent_id','skill_id','persona_id','role','deliverable_type','deliverable_notes','tone','x','y'],
    workflow_step_dependencies:['step_id','depends_on_id'],
    project_workflows:['project_id','workflow_id','path']
  }
  const data={agent_skills:[],...snapshot,...projectRows(projects)}
  const output={}
  for(const [table,keys] of Object.entries(columns)){
    output[table]=data[table].map(({id,created_at,updated_at,...record})=>{
      const row={id,owner_id:ownerId,created_at,updated_at}
      for(const key of keys) row[key]=record[key]??null
      return row
    })
  }
  return output
}
