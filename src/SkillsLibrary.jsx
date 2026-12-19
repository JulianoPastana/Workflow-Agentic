import { agentEntries } from './agentLibrary'
import { useState, useRef, useMemo, useLayoutEffect, lazy, Suspense } from 'react'
import { X, ChevronDown } from 'lucide-react'
import { stringify } from 'yaml'
import { Upload, Plus, Star, Search, Workflow, LayoutGrid, List, Ellipsis, Copy, Pencil, Download, Trash2 } from 'lucide-react'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { Choice } from './Choice'
import { Sheet, SheetContent, SheetTitle, SheetDescription } from './components/ui/sheet'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from './components/ui/dropdown-menu'
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction, AlertDialogFooter } from './components/ui/alert-dialog'
import { displayName, normalize } from './skillNames'

const Instructions=lazy(()=>import('./Instructions.jsx'))

function download({kind,name,description,body,skillNames,color}){
  const meta=kind==='agent'?{name,description,skills:skillNames,avatar_color:color}:{name,description}
  const text='---\n'+stringify(meta)+'---\n\n'+body+'\n'
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}))
  link.download=kind==='agent'?'AGENT.md':'SKILL.md'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

function Actions({item,act,inSheet=false}){
  const trigger=useRef(null)
  const [container,setContainer]=useState(null)
  const run=action=>act(action,item,trigger.current)
  return <DropdownMenu modal={false} onOpenChange={open=>{
    if(open) setContainer(trigger.current.closest('.skills-library,.skill-preview'))
  }}>
    <DropdownMenuTrigger asChild>
      <Button ref={trigger} variant={inSheet?'outline':'ghost'} size="icon" aria-label={'Ações de '+item.title}><Ellipsis/></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" container={container} collisionPadding={10}>
      {!inSheet && <DropdownMenuItem onSelect={()=>run('edit')}><Pencil/>Editar</DropdownMenuItem>}
      <DropdownMenuItem onSelect={()=>run('copy')}><Copy/>Duplicar</DropdownMenuItem>
      {!inSheet && <DropdownMenuItem onSelect={()=>download(item)}><Download/>Exportar .md</DropdownMenuItem>}
      <DropdownMenuSeparator/>
      <DropdownMenuItem variant="destructive" onSelect={()=>run('delete')}><Trash2/>Excluir</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
}

function Avatar({item}){
  return <span className="skill-mark agent-avatar" aria-hidden="true" data-color={item.color}>{item.initials}</span>
}

function Markdown({body}){
  return <Suspense fallback={<p>Lendo Markdown…</p>}><Instructions body={body}/></Suspense>
}

function SkillInUse({skill}){
  const [expanded,setExpanded]=useState(false)
  const id='agent-skill-'+skill.id
  return <div className="agent-skill">
    <Button variant="ghost" aria-expanded={expanded} aria-controls={id} onClick={()=>setExpanded(!expanded)}>
      <Star/><span>{displayName(skill.name)}</span><ChevronDown/>
    </Button>
    <div id={id} hidden={!expanded}>
      {expanded && <><p>{skill.description}</p><Markdown body={skill.instructions}/></>}
    </div>
  </div>
}

function AgentDetails({item,resource}){
  const extra=item.skillIds.filter(id=>!item.assigned.includes(id))
  return <>
    <section><h3>Papel e responsabilidades</h3><p>{item.description}</p></section>
    <section><h3>Skills do agente ({item.assigned.length})</h3>
      {item.assigned.length?item.assigned.map(id=><SkillInUse key={id} skill={resource('skill',id)}/>)
        :<p>Edite o agente para adicionar skills da biblioteca.</p>}
    </section>
    {extra.length>0 && <section><h3>Skills específicas das etapas ({extra.length})</h3>
      {extra.map(id=><SkillInUse key={id} skill={resource('skill',id)}/>)}
    </section>}
    <section><h3>Critérios e limites</h3><Markdown body={item.body}/></section>
    <section><h3>Workflows vinculados ({item.flows.length})</h3>
      {item.flows.length?item.flows.map(flow=><div className="agent-flow" key={flow.id}>
        <Workflow/><div><strong>{flow.name}</strong>
          {flow.steps.map((step,i)=>{
            if(step.agent_id!==item.id) return null
            const skill=step.skill_id && displayName(resource('skill',step.skill_id).name)
            return <p key={step.id}>
              Etapa {i+1} · {step.title || 'Sem título'}
              {skill && normalize(skill)!==normalize(step.title) && ' · '+skill}
            </p>
          })}
        </div>
      </div>):<p>Nenhum workflow usa este agente.</p>}
    </section>
  </>
}

function Preview({item,act,origin,close,resource}){
  const [open,setOpen]=useState(true)
  const agent=item.kind==='agent'
  return <Sheet open={open} onOpenChange={setOpen}>
    <SheetContent className="skill-preview w-full sm:max-w-[600px] gap-0"
      onOpenAutoFocus={e=>{
        e.preventDefault()
        e.currentTarget.querySelector('.skill-reading').focus({preventScroll:true})
      }}
      onCloseAutoFocus={e=>{
        e.preventDefault()
        if(!open){ origin.current?.focus({preventScroll:true}); close() }
      }}>
      <header>
        <div className="preview-identity">
          {agent && <Avatar item={item}/>}
          <div>
            <SheetTitle className="text-2xl tracking-tight">{item.title}</SheetTitle>
            <SheetDescription>{item.name}</SheetDescription>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <Button onClick={()=>act('edit',item)}><Pencil/>Editar</Button>
          <Button variant="outline" onClick={()=>download(item)}><Download/>Exportar .md</Button>
          <Actions inSheet item={item} act={act}/>
        </div>
      </header>
      <div className="skill-reading" tabIndex={0} aria-label={agent?'Conteúdo do agente':'Conteúdo da skill'} role="region">
        {agent?<AgentDetails item={item} resource={resource}/>:<>
        <section><h3>Quando usar</h3><p>{item.description}</p></section>
        {item.linkedAgents.length>0 && <section><h3>Agentes vinculados ({item.linkedAgents.length})</h3>
          {item.linkedAgents.map(row=><span className="flow-tag" key={row.id}>{row.name}</span>)}</section>}
        <section><h3>Workflows vinculados ({item.flows.length})</h3>
          {item.flows.length?item.flows.map(flow=><span className="flow-tag" key={flow.id}><Workflow/>{flow.name}</span>):<p>Nenhum workflow usa esta skill.</p>}
        </section>
        <section><h3>Instruções</h3><Markdown body={item.body}/></section>
        </>}
      </div>
    </SheetContent>
  </Sheet>
}

export function Library({kind,records,usage,preferences,edit,remove,resource,focusName,agentsUsing}){
  const agents=kind==='agent'
  const plural=agents?'agentes':'skills'
  const placeholder=agents?'Buscar agentes ou skills':'Buscar skills'
  const [filters,setFilters]=useState({...preferences})
  const [selected,select]=useState(null)
  const [pending,confirm]=useState(null)
  const origin=useRef(null)
  const search=useRef(null)
  const results=useRef(null)
  const savedCard=useRef(null)
  const menuOrigin=useRef(null)
  useLayoutEffect(()=>{
    if(focusName===undefined) return
    const target=savedCard.current || search.current
    target.focus({preventScroll:true})
    target.closest('article')?.scrollIntoView({block:'nearest'})
    if(!savedCard.current) target.scrollIntoView({block:'nearest'})
  },[focusName])
  const {order,query,view}=filters
  function change(patch){
    Object.assign(preferences,patch)
    setFilters({...preferences})
  }
  const entries=useMemo(()=>agents?agentEntries(records,usage).map(item=>{
    const skillNames=item.assigned.map(id=>resource('skill',id).name)
    const terms=skillNames.flatMap(name=>[name,displayName(name)])
    return {...item,skillNames,keywords:normalize([item.keywords,...terms].join(' '))}
  }):records.map(({id,name,description,instructions:body,created_at},index)=>{
    const title=displayName(name)
    return {index,id,created_at,name,title,description,body,flows:usage('skill',id),linkedAgents:agentsUsing(id),
      keywords:normalize([name,title,description].join(' '))}
  }),[agents,records,usage,agentsUsing,resource])
  const blockers=pending?[...pending.flows,...(pending.linkedAgents??[])]:[]
  const term=normalize(query)
  const matches=entries.filter(item=>item.keywords.includes(term))
  matches.sort((a,b)=>order==='name'?a.title.localeCompare(b.title,'pt-BR'):
    (order==='usage'?b.flows.length-a.flows.length:0)||b.created_at.localeCompare(a.created_at)||b.index-a.index)

  function act(action,item,trigger){
    if(action==='delete'){ menuOrigin.current=trigger; confirm(item); return }
    const returnTo=selected?origin.current:trigger
    select(null)
    requestAnimationFrame(()=>edit(kind,item.index,{duplicate:action==='copy',origin:returnTo}))
  }
  function clear(){
    change({query:''})
    search.current.focus()
  }
  function removePending(){
    const i=matches.indexOf(pending)
    const next=matches[i+1] ?? matches[i-1]
    requestAnimationFrame(()=>remove(kind,pending.id,next?.name))
  }
  return <>
    <header className="topbar">
      <div><h1>{agents?'Agentes':'Skills'} <span>{entries.length}</span></h1>
        <p>{agents?'Defina os especialistas que participam dos seus workflows.':'Organize as instruções e os métodos que seus agentes podem usar.'}</p></div>
      <div className="top-actions">
        <Button size="lg" variant="outline" id={'import-'+kind} onClick={()=>edit(kind,undefined,{importFile:true})}><Upload/>Importar</Button>
        <Button size="lg" data-create={kind} onClick={()=>edit(kind)}><Plus/>Criar {agents?'agente':'skill'}</Button>
      </div>
    </header>
    <div className="skill-tools">
      <div className="skill-search">
        <Search/><Input ref={search} type="search" aria-keyshortcuts={agents?'ArrowDown':undefined} aria-label={agents?'Buscar agentes por nome, responsabilidade ou skill vinculada':placeholder+' por nome ou descrição'} placeholder={placeholder} value={query} onChange={e=>change({query:e.target.value})}
          onKeyDown={e=>{
            if(e.nativeEvent.isComposing)return
            if(e.key==='Escape' && query){e.preventDefault();clear()}
            if(agents && matches.length && e.key==='ArrowDown'){
              e.preventDefault()
              const first=results.current.querySelector('.skill-open')
              first.focus({preventScroll:true})
              first.closest('article').scrollIntoView({block:'nearest'})
            }
          }}/>
        {query && <Button size="icon" variant="ghost" aria-label="Limpar pesquisa" onClick={clear}><X/></Button>}
      </div>
      <Choice label={'Ordenar '+plural} value={order} onChange={order=>change({order})}
        options={[['recent','Mais recentes'],['name','Nome (A–Z)'],['usage',agents?'Mais usados':'Mais usadas']]}/>
      <div role="group" aria-label="Visualização">
        {['grid','list'].map((mode,i)=><Button key={mode} variant="ghost" size="icon" data-view={mode}
          aria-label={i?'Lista':'Grade'} aria-pressed={view===mode} onClick={()=>change({view:mode})}>{i?<List/>:<LayoutGrid/>}</Button>)}
      </div>
    </div>
    <p className="skill-status" role="status" aria-atomic="true">{term && (matches.length?matches.length+' de '+entries.length+' '+plural:agents?'Nenhum agente encontrado':'Nenhuma skill encontrada')}</p>
    <section ref={results} className="skill-results" data-layout={view} onKeyDown={event=>{
      if(agents && event.key==='Escape' && event.target.matches('.skill-open')) search.current.focus()
    }} aria-label={'Biblioteca de '+plural}>
      {matches.map(item=><article className="skill-card" key={item.id}>
        {agents?<Avatar item={item}/>:<span className="skill-mark"><Star/></span>}
        <h2><button ref={focusName===item.name?savedCard:null} className="skill-open" title={item.name} aria-haspopup="dialog" aria-describedby={agents?`agent-info-${item.id}`:undefined}
          onClick={e=>{origin.current=e.currentTarget;select(item)}}>{item.title}</button></h2>
        <p>{item.description}</p>
        <div className="skill-usage" id={agents?`agent-info-${item.id}`:undefined}>
          {agents && <span title="Skills vinculadas diretamente ao agente"><Star/>{item.assigned.length} skill{item.assigned.length!==1?'s':''} do agente</span>}
          <span><Workflow/>{item.flows.length} workflow{item.flows.length!==1?'s':''}</span>
        </div>
        <Actions item={item} act={act}/>
      </article>)}
      {!matches.length && <div className="skill-empty">{entries.length?
        <><h2>{agents?'Tente outro nome, responsabilidade ou skill vinculada':'Tente outro nome ou descrição'}</h2><Button variant="link" onClick={clear}>Limpar busca</Button></>:
        <><h2>Sua biblioteca está vazia</h2><p>Crie {agents?'um agente':'uma skill'} ou importe um arquivo .md para começar.</p></>}</div>}
    </section>
    {selected && <Preview item={selected} act={act} origin={origin} resource={resource} close={()=>select(null)}/>}
    <AlertDialog open={!!pending} onOpenChange={open=>{if(!open)confirm(null)}}>
      {pending && <AlertDialogContent onCloseAutoFocus={e=>{e.preventDefault();menuOrigin.current?.focus({preventScroll:true})}}>
        <AlertDialogTitle>{blockers.length?(agents?'Agente em uso':'Skill em uso'):(agents?'Excluir agente?':'Excluir skill?')}</AlertDialogTitle>
        <AlertDialogDescription className="break-words">{blockers.length?
          'Para excluir “'+pending.title+'”, remova primeiro o vínculo com '+blockers.map(f=>f.name).join(', ')+'.':
          '“'+pending.title+'” será '+(agents?'removido':'removida')+' da biblioteca. Essa ação não pode ser desfeita.'}</AlertDialogDescription>
        <AlertDialogFooter><AlertDialogCancel>{blockers.length?'Entendi':'Cancelar'}</AlertDialogCancel>
          {!blockers.length && <AlertDialogAction variant="destructive" onClick={removePending}>Excluir {agents?'agente':'skill'}</AlertDialogAction>}
        </AlertDialogFooter>
      </AlertDialogContent>}
    </AlertDialog>
  </>
}
