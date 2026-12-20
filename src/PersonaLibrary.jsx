import { personaMarkdown, personaSections } from './persona.js'
import './personaLibrary.css'
import { useState, useRef, useMemo, useLayoutEffect } from 'react'
import { X, Upload, Plus, Search, Workflow, LayoutGrid, List, Ellipsis, Copy, Pencil, Download, Trash2 } from 'lucide-react'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { Choice } from './Choice'
import { Sheet, SheetContent, SheetTitle, SheetDescription } from './components/ui/sheet'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from './components/ui/dropdown-menu'
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction, AlertDialogFooter } from './components/ui/alert-dialog'
import { displayName, normalize } from './skillNames'


function download(item){
  const text=personaMarkdown(item)
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}))
  link.download='PERSONA.md'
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


function PersonaDetails({item}){
  return <>
    <p className="persona-note">Esta persona é uma simulação. Valide as hipóteses com pessoas reais.</p>
    {personaSections(item).map(([label,value])=><section key={label}><h3>{label}</h3><p>{value}</p></section>)}
    <section><h3>Workflows vinculados ({item.flows.length})</h3>
      {item.flows.length?item.flows.map(flow=><div className="agent-flow" key={flow.id}>
        <Workflow/><div><strong>{flow.name}</strong>
          {flow.steps.map((step,i)=>step.persona_id===item.id && <p key={step.id}>
            Etapa {i+1} · {step.title || 'Sem título'} · {step.role==='simula'?'Simular comportamento':'Usar como referência'}
          </p>)}
        </div>
      </div>):<p>Nenhum workflow usa esta persona.</p>}
    </section>
  </>
}

function Preview({item,act,origin,close}){
  const [open,setOpen]=useState(true)
  return <Sheet open={open} onOpenChange={setOpen}>
    <SheetContent className="skill-preview persona-preview w-full sm:max-w-[600px] gap-0"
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
          <Avatar item={item}/>
          <div>
            <SheetTitle className="text-2xl tracking-tight">{item.title}</SheetTitle>
            <SheetDescription>{item.summary || 'Persona sintética'}</SheetDescription>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <Button onClick={()=>act('edit',item)}><Pencil/>Editar</Button>
          <Button variant="outline" onClick={()=>download(item)}><Download/>Exportar .md</Button>
          <Actions inSheet item={item} act={act}/>
        </div>
      </header>
      <div className="skill-reading" tabIndex={0} aria-label="Perfil da persona" role="region">
        <PersonaDetails item={item}/>
      </div>
    </SheetContent>
  </Sheet>
}

export function PersonaLibrary({records,usage,preferences,edit,remove,focusName}){
  const kind='persona'
  const placeholder='Buscar personas'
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
  const entries=useMemo(()=>records.map((row,index)=>{
    const {name,description,instructions,id}=row
    const profile=row.profile??{}
    const title=displayName(name)
    const words=title.trim().split(/\s+/)
    const initials=(Array.from(words[0])[0]??'')+(words.length>1?Array.from(words.at(-1))[0]:'')
    const summary=[profile.occupation,profile.age && profile.age+' anos',profile.location].filter(Boolean).join(' · ')
    const keywords=normalize([name,title,description,instructions,summary,...Object.values(profile)].join(' '))
    return {...row,index,title,initials:initials.toLocaleUpperCase('pt-BR'),summary,
      color:profile.color||'mint',flows:usage(kind,id),keywords}
  }),[records,usage])
  const blockers=pending?.flows??[]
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
      <div><h1>Personas Sintéticas <span>{entries.length}</span></h1>
        <p>Crie perfis fictícios para explorar hipóteses e simular comportamentos.</p></div>
      <div className="top-actions">
        <Button size="lg" variant="outline" id={'import-'+kind} onClick={e=>edit(kind,undefined,{importFile:true,origin:e.currentTarget})}><Upload/>Importar</Button>
        <Button size="lg" onClick={e=>edit(kind,undefined,{origin:e.currentTarget})}><Plus/>Criar persona</Button>
      </div>
    </header>
    <div className="skill-tools">
      <div className="skill-search">
        <Search/><Input ref={search} type="search" aria-keyshortcuts="ArrowDown" aria-label="Buscar personas por nome, ocupação ou características" placeholder={placeholder} value={query} onChange={e=>change({query:e.target.value})}
          onKeyDown={e=>{
            if(e.nativeEvent.isComposing)return
            if(e.key==='Escape' && query){e.preventDefault();clear()}
            if(matches.length && e.key==='ArrowDown'){
              e.preventDefault()
              const first=results.current.querySelector('.skill-open')
              first.focus({preventScroll:true})
              first.closest('article').scrollIntoView({block:'nearest'})
            }
          }}/>
        {query && <Button size="icon" variant="ghost" aria-label="Limpar pesquisa" onClick={clear}><X/></Button>}
      </div>
      <Choice label="Ordenar personas" value={order} onChange={order=>change({order})}
        options={[['recent','Mais recentes'],['name','Nome (A–Z)'],['usage','Mais usadas']]}/>
      <div role="group" aria-label="Visualização">
        {['grid','list'].map((mode,i)=><Button key={mode} variant="ghost" size="icon" data-view={mode}
          aria-label={i?'Lista':'Grade'} aria-pressed={view===mode} onClick={()=>change({view:mode})}>{i?<List/>:<LayoutGrid/>}</Button>)}
      </div>
    </div>
    <p className="skill-status" role="status" aria-atomic="true">{term && (matches.length?matches.length+' de '+entries.length+' personas':'Nenhuma persona encontrada')}</p>
    <section ref={results} className="skill-results persona-results" data-layout={view} onKeyDown={event=>{
      if(event.key==='Escape' && event.target.matches('.skill-open')) search.current.focus()
    }} aria-label="Biblioteca de personas">
      {matches.map(item=><article className="skill-card" key={item.id}>
        <Avatar item={item}/>
        <h2><button ref={focusName===item.name?savedCard:null} className="skill-open" aria-haspopup="dialog" aria-describedby={'persona-info-'+item.id}
          onClick={e=>{origin.current=e.currentTarget;select(item)}}>{item.title}</button></h2>
        <div id={'persona-info-'+item.id} className="persona-info">
          {item.summary && <p className="persona-summary">{item.summary}</p>}
          <p>{item.description}</p>
        </div>
        <div className="skill-usage">
          <span><Workflow/>{item.flows.length} workflow{item.flows.length!==1?'s':''}</span>
        </div>
        <Actions item={item} act={act}/>
      </article>)}
      {!matches.length && <div className="skill-empty">{entries.length?
        <><h2>Tente outro nome, ocupação ou característica</h2><Button variant="link" onClick={clear}>Limpar busca</Button></>:
        <><h2>Sua biblioteca está vazia</h2><p>Crie uma persona ou importe um arquivo .md para começar.</p></>}</div>}
    </section>
    {selected && <Preview item={selected} act={act} origin={origin} close={()=>select(null)}/>}
    <AlertDialog open={!!pending} onOpenChange={open=>{if(!open)confirm(null)}}>
      {pending && <AlertDialogContent onCloseAutoFocus={e=>{e.preventDefault();menuOrigin.current?.focus({preventScroll:true})}}>
        <AlertDialogTitle>{blockers.length?'Persona em uso':'Excluir persona?'}</AlertDialogTitle>
        <AlertDialogDescription className="break-words max-h-[50dvh] overflow-auto">{blockers.length?
          'Para excluir “'+pending.title+'”, remova primeiro o vínculo com '+blockers.map(f=>f.name).join(', ')+'.':
          '“'+pending.title+'” será removida da biblioteca. Essa ação não pode ser desfeita.'}</AlertDialogDescription>
        <AlertDialogFooter><AlertDialogCancel>{blockers.length?'Entendi':'Cancelar'}</AlertDialogCancel>
          {!blockers.length && <AlertDialogAction variant="destructive" onClick={removePending}>Excluir persona</AlertDialogAction>}
        </AlertDialogFooter>
      </AlertDialogContent>}
    </AlertDialog>
  </>
}
