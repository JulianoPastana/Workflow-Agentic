import { useLayoutEffect, useRef, useState } from 'react'
import { Check, Search, X, ChevronDown } from 'lucide-react'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from './components/ui/dropdown-menu'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { agentIdentity } from './agentLibrary'
import { displayName, normalize } from './skillNames'

const colors={mint:'Verde',blue:'Azul',violet:'Violeta',sand:'Âmbar'}

export function AgentIdentity({name,color,onChange,children}){
  const [,initials,auto]=agentIdentity(name.trim()||'AG')
  return <div className="agent-identity">
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" aria-label={'Cor do avatar: '+colors[color||auto]}>
          <span className="skill-mark agent-avatar" data-color={color||auto}>{initials}</span><ChevronDown/>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {Object.entries(colors).map(([key,label])=><DropdownMenuItem key={key} onSelect={()=>onChange(key)}>
          <span className="skill-mark agent-avatar" data-color={key}>{initials}</span>{label}
          {key===(color||auto) && <><Check/><span className="sr-only">Cor atual</span></>}
        </DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
    {children}
  </div>
}

export function AgentSkills({skills,ids,onChange,missing}){
  const [query,setQuery]=useState('')
  const [open,setOpen]=useState(false)
  const [active,setActive]=useState(0)
  const input=useRef(null)
  const choices=skills.filter(skill=>normalize([skill.name,displayName(skill.name),skill.description].join(' ')).includes(normalize(query)))
  const [notice,announce]=useState('')
  useLayoutEffect(()=>{
    if(open) document.getElementById('option-0')?.scrollIntoView({block:'nearest'})
  },[open,query])
  function toggle(id,button){
    const name=displayName(skills.find(skill=>skill.id===id).name)
    announce(name+(ids.includes(id)?' removida.':' adicionada.'))
    onChange(ids.includes(id)?ids.filter(value=>value!==id):[...ids,id])
    if(button){
      const target=button.nextElementSibling ?? button.previousElementSibling ?? input.current
      target.focus()
      setOpen(false)
    }else input.current.focus({preventScroll:true})
  }
  function keydown(e){
    if(e.nativeEvent.isComposing)return
    if(e.key==='Enter'){
      e.preventDefault()
      if(open && choices[active]) toggle(choices[active].id)
      else setOpen(true)
    }
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      setOpen(true)
      const up=e.key==='ArrowUp'
      const last=Math.max(0,choices.length-1)
      const next=open?Math.max(0,Math.min(last,active+(up?-1:1))):(up?last:0)
      setActive(next)
      requestAnimationFrame(()=>document.getElementById('option-'+next)?.scrollIntoView({block:'nearest'}))
    }
  }
  return <div className="skill-field agent-skills">
    <label htmlFor="agent-skills">Skills do agente <span>{ids.length || 'Opcional'}</span></label>
    <div className="skill-finder">
      <Search/>
      <Input ref={input} id="agent-skills" placeholder={skills.length?'Buscar e adicionar skills':'Nenhuma skill na biblioteca'} disabled={!skills.length}
        autoComplete="off" role="combobox" aria-autocomplete="list" aria-describedby="skill-key-help" aria-expanded={open} aria-controls="skill-options"
        aria-activedescendant={open&&choices[active]?'option-'+active:undefined}
        value={query} onChange={e=>{setQuery(e.target.value);setActive(0);setOpen(true)}}
        onFocus={()=>setOpen(true)} onClick={()=>setOpen(true)} onBlur={()=>{setOpen(false);setQuery('');setActive(0)}}
        onKeyDown={keydown} onKeyDownCapture={e=>{if(e.key==='Escape'&&open){e.preventDefault();setOpen(false);setQuery('');setActive(0)}}}/>
    </div>
    <span className="sr-only" id="skill-key-help">Use as setas para navegar, Enter para selecionar ou remover e Escape para fechar a lista.</span>
    <span className="sr-only" role="status" aria-atomic="true">{notice}</span>
    <div role="listbox" id="skill-options" aria-label="Skills disponíveis" aria-multiselectable="true" hidden={!open}>
      {open && choices.map(({name,id},i)=><div key={id} id={'option-'+i} role="option" aria-selected={ids.includes(id)}
        data-active={i===active} onMouseDown={e=>e.preventDefault()} onPointerMove={event=>{if(event.pointerType==='mouse')setActive(i)}} onClick={()=>toggle(id)}>
        {displayName(name)}{ids.includes(id)&&<Check/>}
      </div>)}
    </div>
    {open && !choices.length && <p role="status">Nenhuma skill encontrada.</p>}
    {ids.length>0 && <div className="agent-tags">{ids.map(id=>{
      const name=displayName(skills.find(s=>s.id===id).name)
      return <Button key={id} type="button" variant="secondary" size="sm" aria-label={'Remover '+name} onClick={event=>toggle(id,event.currentTarget)}>{name}<X/></Button>
    })}</div>}
    {missing.length>0 && <p role="alert">Skills ausentes na biblioteca, sem vínculo na importação: {missing.join(', ')}.</p>}
  </div>
}
