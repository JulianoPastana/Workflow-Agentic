import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createPortal, flushSync } from 'react-dom'
import { ChevronDown, Plus } from 'lucide-react'
import { Input } from './components/ui/input'
import { Textarea } from './components/ui/textarea'
import { Button } from './components/ui/button'
import { Choice } from './Choice'
import { personaDetails } from './personaFields.js'
import { displayName } from './skillNames.js'
import { defaultDelivery } from './templates.js'
import { DELIVERABLE_OPTIONS, deliverableMeta, MAX_DELIVERABLE_NOTES } from './deliverables.js'

const expandedSteps = new Set()

function StageFields({step,steps,types,list,resource,updateSelected,updateAfter,edit,focusTarget}){
  const [values,setValues]=useState({...step,unresolved:{...step.unresolved}})
  const stepIndex=steps.findIndex(item=>item.id===step.id)
  const previousSteps=stepIndex>0?steps.slice(0,stepIndex):[]
  const needsContextReview=Boolean(values.unresolved.skill || values.unresolved.persona)
  const focusInsideCustomize=Boolean(
    focusTarget && (values.skill_id===focusTarget || values.persona_id===focusTarget)
  )
  const [customizeOpen,setCustomizeOpen]=useState(()=>{
    if(needsContextReview || focusInsideCustomize){
      expandedSteps.add(step.id)
      return true
    }
    return expandedSteps.has(step.id)
  })

  function change(key,value){
    setValues(prev=>{
      const unresolved={...prev.unresolved}
      if(key.endsWith('_id')) delete unresolved[key.slice(0,-3)]
      return {...prev,unresolved,[key]:value}
    })
    updateSelected(key,value)
  }

  function changeAgent(nextAgentId){
    const prevAgent=resource('agent',values.agent_id)
    const nextAgent=resource('agent',nextAgentId)
    const prevSuggested=defaultDelivery(prevAgent?.name)
    const nextSuggested=defaultDelivery(nextAgent?.name)
    const currentDelivery=values.deliverable_type || ''
    const shouldSuggestDelivery=currentDelivery===prevSuggested && nextSuggested!==currentDelivery
    const patch={agent_id:nextAgentId || null}
    if(shouldSuggestDelivery) patch.deliverable_type=nextSuggested
    setValues(prev=>{
      const unresolved={...prev.unresolved}
      delete unresolved.agent
      return {...prev,unresolved,...patch}
    })
    updateSelected(patch)
  }

  function toggleAfter(targetId,checked){
    const current=values.after ?? []
    const next=previousSteps
      .map(item=>item.id)
      .filter(id=>id===targetId?checked:current.includes(id))
    setValues(prev=>({...prev,after:next}))
    updateAfter(next)
  }

  const selectedAgent=resource('agent',values.agent_id)
  const assigned=selectedAgent?.skill_ids??[]
  const selectedSkill=resource('skill',values.skill_id)
  const inheritedNames=assigned.map(id=>resource('skill',id)?.name).filter(Boolean).map(displayName)
  const supportNames=assigned
    .filter(id=>id!==values.skill_id)
    .map(id=>resource('skill',id)?.name)
    .filter(Boolean)
    .map(displayName)
  const persona=resource('persona',values.persona_id)
  const meta=deliverableMeta(values.deliverable_type)
  const currentDelivery=values.deliverable_type || ''
  const suggestedDelivery=defaultDelivery(selectedAgent?.name)
  const isSuggestedDelivery=Boolean(selectedAgent) && currentDelivery===suggestedDelivery
  const afterLabels=previousSteps
    .map((item,i)=>values.after?.includes(item.id)?`${i+1}. ${item.title || 'Sem título'}`:null)
    .filter(Boolean)
  const hasNotes=Boolean(values.deliverable_notes?.trim())
  const customCount=[
    selectedAgent && !isSuggestedDelivery,
    hasNotes,
    Boolean(values.skill_id),
    Boolean(persona)
  ].filter(Boolean).length

  function options(key){
    if(key!=='skill'||!assigned.length) return list(key).map(({id,name})=>[id,name])
    return [...assigned.flatMap(id=>{
      const skill=resource('skill',id)
      return skill?[[id,skill.name+' · do agente']]:[]
    }),
      ...list(key).filter(row=>!assigned.includes(row.id)).map(({id,name})=>[id,name])]
  }

  function resourceField(key){
    const [,label]=types[key]
    const selected=resource(key,values[key+'_id'])
    const hint=values.unresolved[key]
      ? 'Vínculo antigo não identificado. Revise a seleção.'
      : key==='agent' && !selected
        ? 'Escolha quem vai executar esta tarefa.'
        : key==='skill' && !selected && assigned.length
          ? 'A etapa já usa as skills vinculadas ao agente.'
          : selected?.description
    return <div>
      <label className="field-label" htmlFor={'step-'+key}>{key==='skill'?'Skill prioritária (opcional)':label}</label>
      <Choice id={'step-'+key} label={label} value={values.unresolved[key]?'missing':values[key+'_id'] || ''}
        onChange={value=>{
          if(value==='missing') return
          if(key==='agent') changeAgent(value||null)
          else change(key+'_id',value||null)
        }}
        options={[...(values.unresolved[key]?[['missing',values.unresolved[key]]]:[]),
          ['',key==='agent'?'Escolha um agente':key==='skill'?'Nenhuma (usar as do agente)':'Nenhuma'],...options(key)]}/>
      {hint && <span className="hint">{hint}</span>}
      {key==='persona' && persona && <details key={persona.id} className="stage-persona">
        <summary>Ver perfil sintético</summary>
        <dl>{personaDetails(persona).filter(([label])=>label!=='Perfil e contexto').map(([label,value])=>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </details>}
      <Button variant="link" size="sm" className="min-h-10 px-0" data-create={key} onClick={event=>{
        if(key!=='agent') expandedSteps.add(step.id)
        edit(key,undefined,{origin:event.currentTarget})
      }}>+ Criar {label.toLowerCase()}</Button>
    </div>
  }

  return <>
    <label className="field-label">Tarefa
      <Input id="step-title" className="h-10" maxLength={200} defaultValue={step.title} onChange={event=>updateSelected('title',event.target.value)}/>
    </label>
    {resourceField('agent')}
    <dl className="stage-summary" aria-label="Resumo da etapa">
      <div>
        <dt>Skills</dt>
        <dd>{values.unresolved.skill
          ? 'Vínculo pendente · '+values.unresolved.skill
          : selectedSkill
            ? 'Prioritária: '+displayName(selectedSkill.name)+(supportNames.length?' · Apoio: '+supportNames.join(', '):'')
            : inheritedNames.length
              ? inheritedNames.join(', ')
              : selectedAgent
                ? 'Apenas instruções do agente'
                : 'Escolha um agente'}</dd>
      </div>
      <div>
        <dt>Entrega</dt>
        <dd>{meta.chip}{isSuggestedDelivery?' · sugerida pelo papel':currentDelivery?' · personalizada':''}</dd>
      </div>
      {previousSteps.length>0 && <div>
        <dt>Entradas</dt>
        <dd>{afterLabels.length?'Briefing + '+afterLabels.join(', '):'Apenas o briefing'}</dd>
      </div>}
      {(persona || values.unresolved.persona) && <div>
        <dt>Persona</dt>
        <dd>{persona
          ? persona.name+' · '+(values.role==='simula'?'Simulação':'Referência')
          : 'Vínculo pendente · '+values.unresolved.persona}</dd>
      </div>}
      {hasNotes && <div>
        <dt>Instruções</dt>
        <dd className="stage-summary-notes">{values.deliverable_notes.trim()}</dd>
      </div>}
    </dl>
    <details className="stage-customize" open={customizeOpen} onToggle={event=>{
      const open=event.currentTarget.open
      if(open) expandedSteps.add(step.id)
      else expandedSteps.delete(step.id)
      setCustomizeOpen(open)
    }}>
      <summary>
        <span>
          Personalizar etapa
          {needsContextReview
            ? ' · Revise os vínculos'
            : !customizeOpen && customCount>0
              ? ` · ${customCount} ${customCount===1?'ajuste':'ajustes'}`
              : ''}
        </span>
        <ChevronDown aria-hidden="true"/>
      </summary>
      <div className="stage-customize-body">
        <div>
          <label className="field-label" htmlFor="step-deliverable-type">Entrega</label>
          <Choice id="step-deliverable-type" label="Entrega" value={currentDelivery}
            options={DELIVERABLE_OPTIONS} onChange={value=>change('deliverable_type',value)}/>
          <span className="hint" role="status">{meta.hint}</span>
        </div>
        <label className="field-label" htmlFor="step-deliverable-notes">Instruções da tarefa (opcional)
          <Textarea id="step-deliverable-notes" className="min-h-20 resize-y" maxLength={MAX_DELIVERABLE_NOTES}
            placeholder={meta.placeholder}
            defaultValue={step.deliverable_notes || ''}
            onChange={event=>change('deliverable_notes',event.target.value)}/>
        </label>
        {resourceField('skill')}
        {resourceField('persona')}
        {persona && <div>
          <label className="field-label" htmlFor="role">Uso da persona</label>
          <Choice id="role" label="Uso da persona" value={values.role || 'contexto'}
            options={[['contexto','Usar como referência'],['simula','Simular comportamento']]} onChange={value=>change('role',value)}/>
          <span className="hint" role="status">{values.role==='simula'
            ? 'As respostas simuladas são hipóteses. Valide estas hipóteses com pessoas reais.'
            : 'O agente usa o perfil como referência para a análise.'}</span>
        </div>}
        <fieldset className="stage-dependencies">
          <legend>Receber resultados de</legend>
          {previousSteps.length
            ? <>
                {previousSteps.map((item,i)=><label key={item.id}>
                  <input type="checkbox" data-after={item.id} checked={Boolean(values.after?.includes(item.id))}
                    onChange={event=>toggleAfter(item.id,event.target.checked)}/>
                  <span>{i+1}. {item.title || 'Sem título'}</span>
                </label>)}
                <p>Sem seleção, usa apenas o briefing.</p>
              </>
            : <p>Primeira etapa — usa apenas o briefing.</p>}
        </fieldset>
      </div>
    </details>
  </>
}

export function mountWorkflowControls({flows,switchFlow,addStep,saveFlow,...props}){
  const root=createRoot(document.querySelector('#flow-picker'))
  flushSync(()=>root.render(<>
    <Choice label="Workflow atual" id="switch" value={flows[0].id}
      options={flows.map(f=>[f.id,f.name])} onChange={id=>queueMicrotask(()=>switchFlow(id))}/>
    <Button variant="link" data-edit="flow" data-index="0" onClick={event=>props.edit('flow',0,{origin:event.currentTarget})}>Editar fluxo</Button>
    <Button variant="link" data-create="flow" onClick={event=>props.edit('flow',undefined,{origin:event.currentTarget})}>Voltar aos modelos</Button>
    {createPortal(<>
      <Button size="lg" variant="outline" id="add-step" onClick={addStep}><Plus/>Etapa</Button>
      <Button size="lg" id="save" onClick={saveFlow}>Salvar fluxo</Button>
    </>,document.querySelector('#flow-actions'))}
    {props.step && createPortal(<StageFields key={props.step.id} {...props}/>,document.querySelector('#stage-fields'))}
  </>))
  return ()=>root.unmount()
}
