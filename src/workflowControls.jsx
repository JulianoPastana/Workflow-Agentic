import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createPortal, flushSync } from 'react-dom'
import { Plus } from 'lucide-react'
import { Input } from './components/ui/input'
import { Textarea } from './components/ui/textarea'
import { Button } from './components/ui/button'
import { Choice } from './Choice'
import { personaDetails } from './personaFields.js'
import { DELIVERABLE_OPTIONS, deliverableMeta, MAX_DELIVERABLE_NOTES } from './deliverables.js'

function StageFields({step,types,list,resource,updateSelected,edit}){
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
  const persona=resource('persona',values.persona_id)
  function options(key){
    if(key!=='skill'||!assigned.length) return list(key).map(({id,name})=>[id,name])
    return [...assigned.map(id=>[id,resource('skill',id).name+' · do agente']),
      ...list(key).filter(row=>!assigned.includes(row.id)).map(({id,name})=>[id,name])]
  }
  return <>
    <label className="field-label">Nome da etapa
      <Input id="step-title" className="h-10" maxLength={200} defaultValue={step.title} onChange={event=>updateSelected('title',event.target.value)}/>
    </label>
    {Object.entries(types).map(([key,[,label]])=><div key={key}>
      <label className="field-label" htmlFor={'step-'+key}>{key==='skill'&&assigned.length?'Skill prioritária':label}</label>
      <Choice id={'step-'+key} label={label} value={values.unresolved[key]?'missing':values[key+'_id'] || ''}
        onChange={value=>{if(value!=='missing')change(key+'_id',value||null)}}
        options={[...(values.unresolved[key]?[['missing',values.unresolved[key]]]:[]),
          ['',key==='agent'?'Escolha um agente':'Nenhuma'],...options(key)]}/>
      <span className="hint">{values.unresolved[key]?'Vínculo antigo não identificado. Revise a seleção.':resource(key,values[key+'_id'])?.description}</span>
      {key==='persona' && persona && <details key={persona.id} className="stage-persona">
        <summary>Ver perfil sintético</summary>
        <dl>{personaDetails(persona).filter(([label])=>label!=='Perfil e contexto').map(([label,value])=>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </details>}
      <Button variant="link" size="sm" className="px-0" data-create={key} onClick={event=>edit(key,undefined,{origin:event.currentTarget})}>+ Criar {label.toLowerCase()}</Button>
    </div>)}
    <label className="field-label" htmlFor="role">Uso da persona</label>
    <Choice id="role" label="Uso da persona" disabled={!values.persona_id} value={values.role || 'contexto'}
      options={[['contexto','Usar como referência'],['simula','Simular comportamento']]} onChange={value=>change('role',value)}/>
    {persona && <span className="hint" role="status">{values.role==='simula'
      ? 'O agente responde como a persona. As respostas são hipóteses, não evidências de pesquisa.'
      : 'O agente considera o perfil na análise sem falar em nome da persona.'}</span>}
    <label className="field-label" htmlFor="step-deliverable-type">Entrega e modo de ação</label>
    <Choice id="step-deliverable-type" label="Entrega e modo de ação" value={values.deliverable_type || ''}
      options={DELIVERABLE_OPTIONS} onChange={value=>change('deliverable_type',value)}/>
    <span className="hint" role="status">{deliverableMeta(values.deliverable_type).hint}</span>
    <label className="field-label" htmlFor="step-deliverable-notes">Especificação da entrega (opcional)
      <Textarea id="step-deliverable-notes" className="min-h-20 resize-y" maxLength={MAX_DELIVERABLE_NOTES}
        placeholder={deliverableMeta(values.deliverable_type).placeholder}
        defaultValue={step.deliverable_notes || ''}
        onChange={event=>change('deliverable_notes',event.target.value)}/>
    </label>
  </>
}

export function mountWorkflowControls({flows,switchFlow,addStep,saveFlow,...props}){
  const root=createRoot(document.querySelector('#flow-picker'))
  flushSync(()=>root.render(<>
    <Choice label="Workflow atual" id="switch" value={flows[0].id}
      options={flows.map(f=>[f.id,f.name])} onChange={id=>queueMicrotask(()=>switchFlow(id))}/>
    <Button variant="link" data-edit="flow" data-index="0" onClick={event=>props.edit('flow',0,{origin:event.currentTarget})}>Editar fluxo</Button>
    <Button variant="link" data-create="flow" onClick={event=>props.edit('flow',undefined,{origin:event.currentTarget})}><Plus/>Novo fluxo</Button>
    {createPortal(<>
      <Button size="lg" variant="outline" id="add-step" onClick={addStep}><Plus/>Etapa</Button>
      <Button size="lg" id="save" onClick={saveFlow}>Salvar fluxo</Button>
    </>,document.querySelector('#flow-actions'))}
    {props.step && createPortal(<StageFields key={props.step.id} {...props}/>,document.querySelector('#stage-fields'))}
  </>))
  return ()=>root.unmount()
}
