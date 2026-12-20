import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AlignLeft, PencilLine, Upload } from 'lucide-react'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { Textarea } from './components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs'
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction, AlertDialogFooter } from './components/ui/alert-dialog'
import { AgentIdentity } from './AgentFields'
import { Choice } from './Choice'
import { readPersona } from './persona.js'
import './skills.css'
import './skillEditor.css'
import './personaEditor.css'

const modes=[['manual','Manual',PencilLine],['text','Texto livre',AlignLeft],['file','Importar arquivo',Upload]]
const required=['name','description','instructions']
const empty={name:'',description:'',instructions:'',profile:{color:'mint'}}

function Editor({initial,old,duplicate,source,names,importFile,save,finish}){
  const editing=!!old||duplicate
  const [open,setOpen]=useState(true)
  const [mode,setMode]=useState(importFile?'file':'manual')
  const [drafts,setDrafts]=useState(()=>({
    manual:{name:initial[0],description:initial[1],instructions:initial[2],profile:{color:'mint',...source?.profile}},
    text:empty,file:empty
  }))
  const start=useRef(drafts)
  const [review,setReview]=useState(false)
  const [filename,setFilename]=useState('')
  const [problem,setProblem]=useState('')
  const [busy,setBusy]=useState(false)
  const [drag,setDrag]=useState(false)
  const [attempted,setAttempted]=useState(false)
  const [confirm,setConfirm]=useState(false)
  const [failed,setFailed]=useState(false)
  const picker=useRef(null)
  const saved=useRef(false)
  const writing=mode==='text'&&!review
  const picking=mode==='file'&&!filename
  const draft=drafts[mode]
  const {profile}=draft
  function change(key,value){
    const next=required.includes(key)?{...draft,[key]:value}:{...draft,profile:{...profile,[key]:value}}
    setDrafts({...drafts,[mode]:next})
    setFailed(false)
  }
  function focus(key){
    requestAnimationFrame(()=>document.getElementById('persona-'+key)?.focus())
  }
  function close(){
    if(JSON.stringify(start.current)!==JSON.stringify(drafts)) setConfirm(true)
    else setOpen(false)
  }
  async function load(file){
    if(!file||busy)return
    setBusy(true)
    setProblem('')
    try{
      const data=await readPersona(file)
      setDrafts(previous=>({...previous,file:{...data,profile:{color:'mint',...data.profile}}}))
      setFilename(file.name)
      setAttempted(false)
      focus('name')
    }catch(error){
      setProblem(error.name==='Error'?error.message:'Não foi possível ler o arquivo.')
    }finally{setBusy(false)}
  }
  const errors={}
  for(const key of required) if(!draft[key].trim()) errors[key]='Preencha este campo.'
  if(draft.name.length>60) errors.name='Use até 60 caracteres.'
  else if(names.some(name=>name.toLowerCase()===draft.name.trim().toLowerCase())) errors.name='Já existe uma persona com esse nome.'
  if(profile.age&&!/^\d{1,3}$/.test(profile.age)) errors.age='Informe a idade em anos inteiros.'
  function submit(event){
    event.preventDefault()
    if(busy||picking||saved.current)return
    const invalid=(writing?['description']:['name','age','description','instructions']).find(key=>errors[key])
    if(invalid){setAttempted(true);focus(invalid);return}
    if(writing){setReview(true);setAttempted(false);focus('name');return}
    const clean=Object.fromEntries(Object.entries(profile).map(([key,value])=>[key,value.trim()]))
    if(save(required.map(key=>draft[key].trim()),{profile:clean})===false){setFailed(true);return}
    saved.current=true
    setOpen(false)
  }
  function field(key,title,placeholder,rows){
    const id='persona-'+key
    const mandatory=required.includes(key)
    const Control=rows?Textarea:Input
    const error=attempted&&errors[key]
    return <div className="skill-field">
      <label htmlFor={id}>{title}{mandatory&&!writing?' *':''}</label>
      <Control id={id} placeholder={placeholder} rows={rows} aria-required={mandatory}
        value={mandatory?draft[key]:profile[key]??''} onChange={event=>change(key,event.target.value)}
        maxLength={key==='name'?60:undefined} inputMode={key==='age'?'numeric':undefined}
        aria-invalid={!!error} aria-describedby={error?id+'-error':undefined}/>
      {error&&<p id={id+'-error'} role="alert">{error}</p>}
    </div>
  }
  function choice(key,label,items){
    const value=profile[key]||''
    const options=[['','Não informado'],...[...new Set([...items,...(value?[value]:[])])].map(item=>[item,item])]
    return <div className="skill-field"><label htmlFor={'persona-'+key}>{label}</label>
      <Choice id={'persona-'+key} label={label} value={value} options={options} onChange={v=>change(key,v)}/>
    </div>
  }
  function fields(){
    return <div className="agent-form persona-fields">
      <h3>Identidade</h3>
      <AgentIdentity name={draft.name} color={profile.color} onChange={color=>change('color',color)}>
        {field('name','Nome','Mariana Costa')}
      </AgentIdentity>
      <div className="persona-demographics">
        {field('age','Idade','38')}
        {field('occupation','Ocupação','Gerente de operações')}
        {field('location','Localização','São Paulo, SP')}
      </div>
      {field('description','Perfil e contexto','Descreva a rotina e a situação de uso.',3)}
      <h3>Comportamento</h3>
      {field('instructions','Objetivos','O que essa pessoa quer alcançar?',3)}
      {source&&!source.profile&&<p>Este perfil antigo reúne objetivos, dores e jeito de falar no mesmo campo. Você pode separá-los abaixo.</p>}
      <details>
        <summary>Necessidades, frustrações e hábitos</summary>
        {field('needs','Necessidades','De que apoio precisa?',2)}
        {field('frustrations','Dores e frustrações','O que dificulta a tarefa?',2)}
        {field('behaviors','Comportamentos','Como costuma tomar decisões?',2)}
        {choice('digital','Familiaridade digital',['Baixa','Intermediária','Alta'])}
      </details>
      <details>
        <summary>Simulação e origem do perfil</summary>
        {field('voice','Tom de voz','Como se expressa?',2)}
        {choice('basis','Base do perfil',['Hipóteses','Pesquisa com usuários','Dados de uso','Fontes combinadas'])}
        {field('notes','Fontes e limites da simulação','O que ainda precisa ser validado? Evite dados pessoais.',3)}
        <p>Estas notas aparecem no arquivo PERSONA.md e ficam fora do workflow.</p>
      </details>
    </div>
  }
  return <Dialog open={open} onOpenChange={value=>{if(!value)close()}}>
    <DialogContent className="skill-dialog persona-dialog"
      onCloseAutoFocus={event=>{event.preventDefault();finish(saved.current)}}
      onOpenAutoFocus={event=>{if(editing){event.preventDefault();focus('name')}}}>
      <header>
        <DialogTitle>{duplicate?'Duplicar':old?'Editar':'Criar'} persona sintética</DialogTitle>
        <DialogDescription>Use perfis fictícios para explorar hipóteses. Os campos com * são obrigatórios.</DialogDescription>
      </header>
      <form onSubmit={submit}>
        <Tabs value={mode} onValueChange={value=>{setMode(value);setAttempted(false);setFailed(false)}}>
          {!editing&&<TabsList aria-label="Como criar a persona">
            {modes.map(([key,title,Icon])=><TabsTrigger key={key} value={key} disabled={busy}><Icon/>{title}</TabsTrigger>)}
          </TabsList>}
          <TabsContent value="manual" tabIndex={-1} {...(editing?{role:'group','aria-label':'Campos da persona','aria-labelledby':undefined}:{})}>{fields()}</TabsContent>
          <TabsContent value="text" tabIndex={-1}>{writing?<div className="skill-writing">
            {field('description','Quem é essa pessoa?','Mariana gerencia uma equipe e precisa acompanhar as entregas entre reuniões.',8)}
            <p>Seu texto será usado em Perfil e contexto. Na próxima etapa, complete o nome e os objetivos.</p>
          </div>:fields()}</TabsContent>
          <TabsContent value="file" tabIndex={-1}>
            <input type="file" ref={picker} hidden accept=".md" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/>
            {picking?<div className="skill-drop" data-drag={drag}
              onDragOver={event=>{event.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)}
              onDrop={event=>{event.preventDefault();setDrag(false);if(event.dataTransfer.files.length===1)load(event.dataTransfer.files[0]);else setProblem('Escolha um arquivo por vez.')}}>
              <span className="skill-mark"><Upload/></span>
              <strong role="status">{busy?'Lendo arquivo…':'Arraste o arquivo PERSONA.md para cá'}</strong>
              <p>Markdown de até 1 MB</p>
              <Button type="button" variant="outline" disabled={busy} onClick={()=>picker.current.click()}>Selecionar arquivo</Button>
            </div>:<>
              <div className="skill-file"><span role="status">{filename}</span>
                <Button type="button" variant="link" disabled={busy} onClick={()=>setConfirm('file')}>Trocar arquivo</Button></div>
              {fields()}
            </>}
            {problem&&<p role="alert">{problem}</p>}
          </TabsContent>
        </Tabs>
        {failed&&<p className="persona-error" role="alert">Não foi possível salvar. Copie suas alterações antes de recarregar.</p>}
        <footer>
          {review&&mode==='text'&&<Button type="button" variant="ghost" onClick={()=>{setReview(false);setAttempted(false);focus('description')}}>Voltar</Button>}
          <Button type="button" variant="outline" onClick={close}>Cancelar</Button>
          {!picking&&<Button type="submit" disabled={busy}>{writing?'Continuar':duplicate?'Criar cópia':old?'Salvar alterações':'Criar persona'}</Button>}
        </footer>
      </form>
      <AlertDialog open={!!confirm} onOpenChange={value=>{if(!value)setConfirm(false)}}>
        <AlertDialogContent>
          <AlertDialogTitle>{confirm==='file'?'Trocar arquivo?':'Descartar alterações?'}</AlertDialogTitle>
          <AlertDialogDescription>{confirm==='file'?'Um novo arquivo válido substituirá o perfil importado.':'Os rascunhos desta janela ainda não foram salvos.'}</AlertDialogDescription>
          <AlertDialogFooter><AlertDialogCancel>Continuar editando</AlertDialogCancel>
            <AlertDialogAction variant={confirm==='file'?'default':'destructive'} onClick={()=>confirm==='file'?picker.current.click():setOpen(false)}>
              {confirm==='file'?'Escolher arquivo':'Descartar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DialogContent>
  </Dialog>
}

export function openPersonaEditor(props){
  const origin=props.origin??document.activeElement
  const host=document.createElement('div')
  document.body.append(host)
  const root=createRoot(host)
  root.render(<Editor {...props} finish={saved=>{
    if(!saved) origin?.focus({preventScroll:true})
    queueMicrotask(()=>{root.unmount();host.remove()})
  }}/>)
}
