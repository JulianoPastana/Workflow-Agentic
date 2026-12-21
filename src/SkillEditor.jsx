import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FileText, Upload, PencilLine, AlignLeft, ArrowRight, Check } from 'lucide-react'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { Textarea } from './components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs'
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction, AlertDialogFooter } from './components/ui/alert-dialog'
import { readFile,agentOptions } from './readMarkdown'
import { AgentIdentity, AgentSkills } from './AgentFields'
import { suggestedAgentSkills } from './templates'
import './skillEditor.css'

const modes=[['manual','Manual',PencilLine],['text','Texto livre',AlignLeft],['file','Importar arquivo',Upload]]
const examples=[
  ['Revisar uma interface','Quando eu enviar uma tela, avalie a hierarquia visual, o contraste e a navegação. Organize os problemas por gravidade e sugira uma melhoria para cada um.'],
  ['Analisar entrevistas','Quando eu enviar transcrições de entrevistas, agrupe os relatos por tema. Entregue uma tabela com cada dificuldade, uma fala que a ilustre e uma oportunidade de melhoria.']
]
const blank=['','','']
const agentExamples=[
  ['Pesquisador UX','Planeje entrevistas com usuários e sintetize os relatos por tema. Diferencie evidências de hipóteses e não invente falas.'],
  ['Designer de produto','Revise as interfaces com foco na experiência de uso. Justifique as recomendações e sinalize decisões que dependem de pesquisa.']
]
const emptyOptions={ids:[],color:null,missing:[]}

function ResourceEditor({old,initial,names,importFile,save,finish,agent,skills,source,duplicate}){
  const noun=agent?'agente':'skill'
  const labels=agent?['Nome do agente','Papel e responsabilidades','Critérios e limites']:['Nome da skill','Quando usar','Instruções']
  const placeholders=agent?['Ex. Pesquisador UX','Ex. Planejar entrevistas e sintetizar evidências para a equipe de produto.','Ex. Cite as fontes, separe fatos de hipóteses e sinalize informações ausentes.']:['Ex. Revisão de entrevistas','Ex. Ao receber uma transcrição de entrevista com usuários.','Descreva os passos, os critérios e o formato da entrega.']
  const [options,setOptions]=useState(()=>({
    manual:{...emptyOptions,ids:source?.skill_ids??[],color:source?.avatar_color??null},
    text:emptyOptions,file:emptyOptions
  }))
  const [open,setOpen]=useState(true)
  const [mode,setMode]=useState(importFile?'file':'manual')
  const [drafts,setDrafts]=useState({manual:initial,text:blank,file:blank})
  const [review,setReview]=useState(false)
  const [attempted,setAttempted]=useState(false)
  const [fileName,setFileName]=useState('')
  const [problem,setProblem]=useState('')
  const [drag,setDrag]=useState(false)
  const [busy,setBusy]=useState(false)
  const [confirm,setConfirm]=useState(null)
  const fileInput=useRef(null)
  const fieldsRef=useRef([])
  function focusField(index){
    requestAnimationFrame(()=>{
      const field=fieldsRef.current[index]
      if(!field?.isConnected) return
      field.focus({preventScroll:true})
      field.parentElement.scrollIntoView({block:'nearest'})
    })
  }
  const result=useRef(null)
  const fields=drafts[mode]
  const writing=mode==='text' && !review
  const picking=mode==='file' && !fileName
  const settings=options[mode]
  const dirty=Object.entries(drafts).some(([key,values])=>{
    const base=key==='manual'?source:null
    return values.some((value,j)=>value!==(key==='manual'?initial[j]:'')) ||
      options[key].color!==(base?.avatar_color??null) ||
      options[key].ids.join()!==(base?.skill_ids??[]).join()
  })
  const errors=fields.map((value,i)=>{
    if(!value.trim()) return attempted?'Preencha este campo.':''
    if(i!==0) return ''
    if(value.length>60) return 'Use até 60 caracteres.'
    if(names.some(name=>name.toLowerCase()===value.trim().toLowerCase())) return 'Já existe '+(agent?'um agente':'uma skill')+' com esse nome. Escolha outro.'
    return ''
  })
  function update(i,value){
    const next=[...fields]
    next[i]=value
    setDrafts({...drafts,[mode]:next})
  }
  function requestClose(){
    if(dirty) setConfirm('close')
    else setOpen(false)
  }
  async function load(file){
    if(!file || busy) return
    setProblem('')
    setBusy(true)
    try {
      const [name,description,body,meta]=await readFile(file,agent)
      const values=[name,description,body]
      if(agent){
        const {ids,missing,color}=agentOptions(meta,skills)
        setOptions(prev=>({...prev,file:{ids,missing,color}}))
      }
      setDrafts(prev=>({...prev,file:values}))
      setFileName(file.name)
      setAttempted(false)
      focusField(!values[1] && values[0].length<=60?1:0)
    }catch(error){ setProblem(error.name==='Error'?error.message:'Não foi possível ler o arquivo.') }
    finally { setBusy(false) }
  }
  function submit(event){
    event.preventDefault()
    if(picking || busy) return
    const invalid=writing?(fields[textIndex].trim()?-1:textIndex):fields.findIndex((value,i)=>!value.trim() || errors[i])
    if(invalid!==-1){
      setAttempted(true)
      focusField(invalid)
      return
    }
    if(writing){
      if(!agent && !fields[1]) update(1,fields[2].trim().match(/^quando\s+[^,\n.!?]+/i)?.[0] || '')
      setReview(true)
      setAttempted(false)
      focusField(0)
      return
    }
    result.current=fields.map(value=>value.trim())
    setOpen(false)
  }
  const textIndex=agent?1:2
  function field(i){
    const Control=i===0?Input:Textarea
    const id='skill-field-'+i
    return <div key={id} className="skill-field">
      <label htmlFor={id}>{writing?(agent?'Qual é o papel do agente na sua equipe?':'O que você gostaria que seu agente soubesse fazer?'):labels[i]}</label>
      <Control ref={node=>{fieldsRef.current[i]=node}} id={id} value={fields[i]} maxLength={i===0?60:undefined} rows={writing?8:i===1?2:agent?4:8}
        aria-required="true" aria-invalid={!!errors[i]} aria-describedby={errors[i]?id+'-error':writing||i===2?'instructions-tip':undefined}
        placeholder={writing?(agent?'Ex. Quero um pesquisador que conduza entrevistas e destaque os principais problemas dos usuários.':'Ex. Quero que meu agente leia uma entrevista, identifique dificuldades e cite uma fala para cada uma.'):placeholders[i]}
        onChange={e=>update(i,e.target.value)}/>
      {errors[i] && <p role="alert" id={id+'-error'}>{errors[i]}</p>}
      {i===2 && !writing && <p id="instructions-tip">Markdown aceito para títulos, listas e blocos de código.</p>}
    </div>
  }
  const configure=patch=>setOptions(prev=>({...prev,[mode]:{...prev[mode],...patch}}))
  const suggestions=agent?suggestedAgentSkills({name:fields[0].trim(),skill_ids:settings.ids},skills):[]
  const formFields=()=>agent?<div className="agent-form">
    <AgentIdentity name={fields[0]} color={settings.color} onChange={color=>configure({color})}>{field(0)}</AgentIdentity>
    {field(1)}
    <AgentSkills skills={skills} ids={settings.ids} missing={settings.missing} onChange={ids=>configure({ids})}/>
    {suggestions.length>0 && <div className="skill-field">
      <p>Skills sugeridas para este agente · {suggestions.map(skill=>skill.name).join(', ')}</p>
      <Button type="button" variant="outline" size="sm" onClick={()=>{
        configure({ids:[...settings.ids,...suggestions.map(skill=>skill.id)]})
        requestAnimationFrame(()=>document.getElementById('agent-skills')?.focus())
      }}>Adicionar skills sugeridas</Button>
    </div>}
    {field(2)}
  </div>:labels.map((_,i)=>field(i))
  return <Dialog open={open} onOpenChange={value=>{if(!value) requestClose()}}>
    <DialogContent className="skill-dialog" onEscapeKeyDown={event=>{
      if(document.activeElement?.matches('#agent-skills[aria-expanded=true]'))event.preventDefault()
    }} onOpenAutoFocus={event=>{
      if(old){event.preventDefault();focusField(0)}
    }} onCloseAutoFocus={event=>{
      event.preventDefault()
      finish()
      if(result.current) save(result.current,agent?{skill_ids:settings.ids,avatar_color:settings.color}:undefined)
    }}>
      <header>
        <DialogTitle>{duplicate?'Duplicar':old?'Editar':'Criar'} {noun}</DialogTitle>
        <DialogDescription>{agent?'Defina as responsabilidades, as skills e os limites do agente.':old?'Atualize as instruções usadas pelos agentes.':'Defina um método que seus agentes poderão usar.'}</DialogDescription>
      </header>
      <form onSubmit={submit}>
        <Tabs value={mode} onValueChange={value=>{setMode(value);setAttempted(false)}}>
          {!old && !duplicate && <TabsList aria-label={agent?'Como criar o agente':'Como criar a skill'}>
            {modes.map(([key,title,Icon])=><TabsTrigger value={key} key={key}><Icon/>{title}</TabsTrigger>)}
          </TabsList>}
          <TabsContent value="manual" tabIndex={-1} {...(old||duplicate?{role:'group','aria-labelledby':undefined,'aria-label':agent?'Campos do agente':'Campos da skill'}:{})}>{formFields()}</TabsContent>
          <TabsContent value="text" tabIndex={-1}>{writing?<div className="skill-writing">
            {field(textIndex)}
            <p id="instructions-tip">{agent?'Na próxima etapa, revise o papel, escolha as skills e defina os limites.':'Na próxima etapa, você poderá revisar o texto e preencher o nome e o contexto de uso.'}</p>
            {!fields[textIndex] && <div className="skill-examples"><span>Comece com um exemplo</span>
              {(agent?agentExamples:examples).map(([label,text])=><Button key={label} type="button" variant="outline" size="sm" onClick={()=>{update(textIndex,text);focusField(textIndex)}}>{label}</Button>)}
            </div>}
          </div>:formFields()}</TabsContent>
          <TabsContent value="file" tabIndex={-1}>
            <input ref={fileInput} type="file" hidden accept=".md" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/>
            {picking?<div className="skill-drop" data-drag={drag}
              onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)}
              onDrop={e=>{e.preventDefault();setDrag(false);if(e.dataTransfer.files.length!==1)setProblem('Selecione um arquivo por vez.');else load(e.dataTransfer.files[0])}}>
              <span className="skill-mark"><Upload/></span>
              <strong>{busy?'Lendo arquivo…':'Arraste seu arquivo Markdown para cá'}</strong>
              <p>{agent?'AGENT.md':'SKILL.md'} ou outro arquivo .md de até 1 MB</p>
              <Button type="button" variant="outline" disabled={busy} onClick={()=>fileInput.current.click()}>Selecionar arquivo</Button>
              <p>Revise os campos antes de salvar na biblioteca.</p>
            </div>:<>
              <div className="skill-file"><FileText/><span role="status"><span className="sr-only">Arquivo carregado </span>{fileName}</span><Check/>
                <Button type="button" variant="link" onClick={()=>setConfirm('replace')}>Trocar arquivo</Button></div>
              {formFields()}
            </>}
            {problem && <p role="alert">{problem}</p>}
          </TabsContent>
        </Tabs>
        <footer>
          {mode==='text' && review && <Button type="button" variant="ghost" onClick={()=>{setReview(false);setAttempted(false);focusField(textIndex)}}>Voltar</Button>}
          <Button type="button" variant="outline" onClick={requestClose}>Cancelar</Button>
          {!picking && <Button type="submit" disabled={busy}>{writing?<>Continuar <ArrowRight/></>:duplicate?'Criar cópia':old?'Salvar alterações':'Criar '+noun}</Button>}
        </footer>
      </form>
      <AlertDialog open={!!confirm} onOpenChange={value=>{if(!value)setConfirm(null)}}>
        <AlertDialogContent>
          <AlertDialogTitle>{confirm==='replace'?'Trocar arquivo?':'Descartar alterações?'}</AlertDialogTitle>
          <AlertDialogDescription>{confirm==='replace'?'Ao escolher outro arquivo válido, você substituirá os campos importados.':'Os dados que você alterou nesta janela ainda não foram salvos.'}</AlertDialogDescription>
          <AlertDialogFooter><AlertDialogCancel>Continuar editando</AlertDialogCancel>
            <AlertDialogAction variant={confirm==='replace'?'default':'destructive'} onClick={()=>confirm==='replace'?fileInput.current.click():setOpen(false)}>
              {confirm==='replace'?'Escolher arquivo':'Descartar'}
            </AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DialogContent>
  </Dialog>
}

export function openResourceEditor(props){
  const origin=props.origin ?? document.activeElement
  const host=document.createElement('div')
  document.body.append(host)
  const root=createRoot(host)
  root.render(<ResourceEditor {...props} finish={()=>{
    origin?.focus({preventScroll:true})
    queueMicrotask(()=>{root.unmount();host.remove()})
  }}/>)
}
