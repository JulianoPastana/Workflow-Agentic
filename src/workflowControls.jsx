import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createPortal, flushSync } from 'react-dom'
import { Plus } from 'lucide-react'
import { Input } from './components/ui/input'
import { Button } from './components/ui/button'
import { Choice } from './Choice'

function StageFields({step,types,list,resource,updateSelected}){
  const [values,setValues]=useState({...step,unresolved:{...step.unresolved}})
  function change(key,value){
    setValues(prev=>{
      const unresolved={...prev.unresolved}
      if(key.endsWith('_id')) delete unresolved[key.slice(0,-3)]
      return {...prev,unresolved,[key]:value}
    })
    updateSelected(key,value)
  }
  const assigned=resource('agent',values.agent_id)?.skill_ids??[]
  function options(key){
    if(key!=='skill'||!assigned.length) return list(key).map(({id,name})=>[id,name])
    return [...assigned.map(id=>[id,resource('skill',id).name+' · do agente']),
      ...list(key).filter(row=>!assigned.includes(row.id)).map(({id,name})=>[id,name])]
  }
  return <>
    <label className="field-label">Nome da etapa
      <Input id="step-title" className="h-10" defaultValue={step.title}/>
    </label>
    {Object.entries(types).map(([key,[,label]])=><div key={key}>
      <label className="field-label" htmlFor={'step-'+key}>{key==='skill'&&assigned.length?'Skill prioritária':label}</label>
      <Choice id={'step-'+key} label={label} value={values.unresolved[key]?'missing':values[key+'_id'] || ''}
        onChange={value=>{if(value!=='missing')change(key+'_id',value||null)}}
        options={[...(values.unresolved[key]?[['missing',values.unresolved[key]]]:[]),
          ['',key==='agent'?'Escolha um agente':'Nenhuma'],...options(key)]}/>
      <span className="hint">{values.unresolved[key]?'Vínculo antigo não identificado. Revise a seleção.':resource(key,values[key+'_id'])?.description}</span>
      <Button variant="link" size="sm" className="px-0" data-create={key}>+ Criar {label.toLowerCase()}</Button>
    </div>)}
    <label className="field-label" htmlFor="role">Uso da persona</label>
    <Choice id="role" label="Uso da persona" disabled={!values.persona_id} value={values.role || 'contexto'}
      options={['contexto','simula'].map(role=>[role,role])} onChange={value=>change('role',value)}/>
  </>
}

export function mountWorkflowControls({flows,switchFlow,...props}){
  const root=createRoot(document.querySelector('#flow-picker'))
  flushSync(()=>root.render(<>
    <Choice label="Workflow atual" id="switch" value={flows[0].id}
      options={flows.map(f=>[f.id,f.name])} onChange={id=>queueMicrotask(()=>switchFlow(id))}/>
    <Button variant="link" data-edit="flow" data-index="0">Editar fluxo</Button>
    <Button variant="link" data-create="flow"><Plus/>Novo fluxo</Button>
    {createPortal(<>
      <Button size="lg" variant="outline" id="add-step"><Plus/>Etapa</Button>
      <Button size="lg" id="save">Salvar fluxo</Button>
    </>,document.querySelector('#flow-actions'))}
    {props.step && createPortal(<StageFields {...props}/>,document.querySelector('#stage-fields'))}
  </>))
  return ()=>root.unmount()
}
