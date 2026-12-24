import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Copy, Download, FolderOpen, ImagePlus } from 'lucide-react'
import { Choice } from './Choice'
import { Button } from './components/ui/button'
import { Textarea } from './components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './components/ui/dialog'
import { deliverableMeta } from './deliverables'
import { agentIdentity } from './agentLibrary'

const imageTypes={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','image/avif':'avif'}

const continuations={
  produto:[['orcamento','Montar orçamento'],['criar','Criar layout'],['codigo-briefing','Implementar pelo briefing']],
  validar:[['ajustar','Ajustar no Figma']],
  criar:[['codigo','Implementar em código']],
  ajustar:[['codigo','Implementar em código']]
}

function WorkflowReview({flow,projectOptions,issues,command,agents,skillNames,onInstall,onDownload,close,
  template,compiled,onLink,initialContext,onContinue,onSaveImages}){
  const [open,setOpen]=useState(true)
  const [options,setOptions]=useState(projectOptions)
  const [project,setProject]=useState(()=>{
    try {
      const last=localStorage.getItem('oficina-last-folder')
      return projectOptions.some(([id])=>id===last)?last:''
    } catch {return ''}
  })
  const [brief,setBrief]=useState(initialContext.brief ?? '')
  const [references,setReferences]=useState(initialContext.references ?? '')
  const [projectMode,setProjectMode]=useState(initialContext.projectMode ?? '')
  const [images,setImages]=useState(initialContext.images ?? [])
  const [imageFeedback,setImageFeedback]=useState('')
  const imageInput=useRef(null)
  const savedImages=useRef(null)
  const next=useRef(null)
  const [pending,setPending]=useState(false)
  const [feedback,setFeedback]=useState('')
  const heading=useRef(null)
  const blocked=issues.length>0
  const canLink=typeof window.showDirectoryPicker==='function'
  const firstWriteIndex=flow.steps.findIndex(step=>step.deliverable_type==='implementacao-codigo')
  const writesCode=firstWriteIndex>=0
  const usesFigma=flow.steps.some(step=>step.deliverable_type==='figma')
  const requiresFolder=writesCode||flow.steps.some(step=>step.deliverable_type==='auditoria-codigo')
  function requestFor(paths=[]){
    const imageContext=paths.length
      ? 'Imagens na pasta do projeto\n'+paths.map((path,index)=>`- ${path} · ${images[index].file.name}`).join('\n')
      : images.length?'Imagens a anexar no Codex\n'+images.map(({file})=>'- '+file.name).join('\n'):''
    const context=[brief.trim(),references.trim() && 'Referências\n'+references.trim(),imageContext].filter(Boolean).join('\n\n')
    return [writesCode && projectMode,context && 'Briefing desta execução\n'+context].filter(Boolean).join('\n\n')
  }
  const request=requestFor()
  const commandFor=paths=>[command.trim(),requestFor(paths)].filter(Boolean).join('\n\n')
  const fullCommand=commandFor(savedImages.current?.project===project && savedImages.current.images===images
    ? savedImages.current.paths : undefined)
  const followups=continuations[template?.id]

  function addImages(files){
    const accepted=[]
    const rejected=[]
    for(const file of files){
      if(!Object.hasOwn(imageTypes,file.type)||file.size===0||file.size>10*1024*1024) rejected.push(file.name)
      else accepted.push({file,extension:imageTypes[file.type],id:crypto.randomUUID()})
    }
    if(accepted.length) setImages(previous=>[...previous,...accepted])
    setImageFeedback(rejected.length?'Confira o formato e o limite de 10 MB por imagem: '+rejected.join(', '):'')
  }

  async function act(action,fallback){
    setPending(true)
    setFeedback('')
    try {
      const result=await action()
      setFeedback(typeof result==='string'?result:result===false?'Não foi possível concluir a ação.':fallback)
    } catch(error) {
      setFeedback(error.name==='AbortError'?'Seleção cancelada.':error.message || 'Não foi possível concluir a ação.')
    } finally {
      setPending(false)
    }
  }

  async function link(){
    const item=await onLink()
    setOptions(previous=>previous.some(([id])=>id===item.id)?previous:[...previous,[item.id,item.name]])
    setProject(item.id)
    return 'Pasta vinculada.'
  }

  async function install(){
    const result=await onInstall(project)
    if(!result) return false
    try {localStorage.setItem('oficina-last-folder',project)} catch { /* A preferência é opcional. */ }
    let savedCommand=fullCommand
    if(images.length){
      if(savedImages.current?.project!==project||savedImages.current.images!==images){
        try{
          savedImages.current={project,images,paths:await onSaveImages(project,images)}
        }catch(error){
          throw Error(result+' Não foi possível gravar as imagens. '+error.message)
        }
      }
      savedCommand=commandFor(savedImages.current.paths)
    }
    try {
      await navigator.clipboard.writeText(savedCommand)
      return result+' Comando copiado. Cole no Codex aberto nessa pasta.'
    } catch {
      return result+' Use Copiar comando ou copie o texto manualmente.'
    }
  }

  return <Dialog open={open} onOpenChange={value=>{if(!pending)setOpen(value)}}>
    <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl"
      onOpenAutoFocus={event=>{event.preventDefault();heading.current?.focus()}}
      onCloseAutoFocus={event=>{event.preventDefault();close();if(next.current)queueMicrotask(()=>onContinue(next.current,{brief,references,images,projectMode}))}}>
      <DialogHeader className="border-b px-5 py-4 pr-12 text-left sm:px-6 sm:pr-12">
        <DialogTitle ref={heading} tabIndex={-1} className="m-0 outline-none break-words">{flow.name}</DialogTitle>
        <DialogDescription className="break-words">{flow.description || 'Prepare o comando para executar este workflow no Codex.'}</DialogDescription>
      </DialogHeader>
      <div className="grid min-w-0 grid-cols-1 gap-3 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 [&_details]:m-0 [&_details]:whitespace-normal">
        {blocked && <section className="rounded-md border border-destructive/40 p-3 text-sm" aria-label="Ajustes pendentes">
          <h3 className="m-0 text-sm font-semibold">Ajustes pendentes no canvas</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">{issues.map((issue,index)=><li key={index}>{issue}</li>)}</ul>
        </section>}
        <div className="grid gap-2 text-sm">
          <label className="font-semibold" htmlFor="workflow-brief">Briefing</label>
          <Textarea id="workflow-brief" className="min-h-28" value={brief} disabled={pending}
            placeholder={template?.placeholder || 'Descreva o que precisa e o que já decidiu.'}
            onChange={event=>{setBrief(event.target.value);setFeedback('')}}/>
          <label className="mt-2 font-semibold" htmlFor="workflow-refs">Referências (opcional)</label>
          <Textarea id="workflow-refs" value={references} disabled={pending} placeholder={template?.referencesPlaceholder || 'Links, documentos ou caminhos de arquivos'}
            onPaste={event=>{
              const files=[...event.clipboardData.files]
              if(files.length){event.preventDefault();addImages(files)}
            }}
            onChange={event=>{setReferences(event.target.value);setFeedback('')}}/>
          <p className="text-muted-foreground">Links do Pinterest são referências de página. Para enviar a imagem, cole uma captura neste campo ou anexe o arquivo.</p>
          <div>
            <input ref={imageInput} type="file" accept={Object.keys(imageTypes).join(',')} multiple hidden
              onChange={event=>{addImages(event.target.files);event.target.value=''}}/>
            <Button variant="outline" disabled={pending} onClick={()=>imageInput.current?.click()}><ImagePlus/>Anexar imagens</Button>
          </div>
          <p className="text-muted-foreground">PNG, JPEG, WebP, GIF ou AVIF de até 10 MB por imagem.</p>
          <p role="status" className="empty:hidden">{imageFeedback}</p>
          {images.length>0 && <>
            <ul className="m-0 grid list-none gap-2 p-0" aria-label="Imagens anexadas">
              {images.map(image=><li key={image.id} className="flex min-w-0 flex-wrap items-center gap-3 rounded-md border border-solid border-border p-2">
                <ImagePreview file={image.file}/>
                <span className="min-w-0 flex-1 break-all">{image.file.name}</span>
                <Button variant="ghost" size="sm" disabled={pending} aria-label={'Remover '+image.file.name}
                  onClick={()=>setImages(previous=>previous.filter(item=>item.id!==image.id))}>Remover</Button>
              </li>)}
            </ul>
            <p className="text-muted-foreground">{project?'Ao instalar, as imagens serão salvas em referencias/ na pasta escolhida.':'Se copiar o comando manualmente, anexe estas imagens também na conversa do Codex.'}</p>
          </>}
        </div>
        <section>
          <h3 className="m-0 mb-2 text-sm font-semibold">Pasta do projeto{!requiresFolder && ' (opcional)'}</h3>
          <div className="flex flex-wrap gap-2">
          {options.length>0 &&
            <Choice id="workflow-review-project" label="Pasta do projeto" value={project} options={[[ '', requiresFolder?'Selecione uma pasta':'Sem instalação'],...options.map(([id,name])=>[id,name+' · '+id.slice(0,5)])]}
              onChange={value=>{setProject(value);setFeedback('')}} disabled={pending}/>
          }
          {canLink?<Button variant="outline" disabled={pending} onClick={()=>act(link)}><FolderOpen/>Vincular pasta</Button>
            :<p className="text-sm text-muted-foreground">Para instalar diretamente, use Chrome ou Edge. Você também pode baixar a skill.</p>}
          </div>
          {writesCode && <div className="mt-3 grid gap-1 text-sm">
            <label className="font-semibold" htmlFor="workflow-project-mode">Tipo de projeto</label>
            <Choice id="workflow-project-mode" label="Tipo de projeto" value={projectMode} disabled={pending}
              options={[[ '', 'Identificar pela pasta'],['Projeto novo.','Novo · definir com hm-init'],['Projeto existente.','Existente · manter a stack']]}
              onChange={value=>{setProjectMode(value);setFeedback('')}}/>
          </div>}
          <p className="mt-1 text-sm text-muted-foreground">{writesCode
            ? 'O Codex poderá editar o código na pasta escolhida.'
            : project || requiresFolder ? 'Os registros ficam em resultados/ na pasta do projeto.' : 'Os registros ficam na conversa do Codex.'}
            {usesFigma && ' A edição no Figma requer acesso autorizado.'}</p>
        </section>
        <details>
          <summary className="text-sm font-semibold">Etapas e entregas ({flow.steps.length})</summary>
          <ol className="m-0 list-none rounded-md border border-solid border-border p-0">{flow.steps.map((step,index)=>{
            const meta=deliverableMeta(step.deliverable_type)
            const agent=agents[step.agent_id]
            const primary=skillNames[step.skill_id]
            const additional=(agent?.skill_ids ?? []).filter(id=>id!==step.skill_id).map(id=>skillNames[id]).filter(name=>
              name && (name!=='hm-init'||index===firstWriteIndex) && (name!=='revisao-figma'||flow.template_id!=='codigo-briefing')
            )
            const inputs=flow.steps.filter(item=>step.after?.includes(item.id)).map(item=>item.title)
            return <li className="grid grid-cols-[1.3rem_minmax(0,1fr)] gap-1 border-0 border-b border-solid border-border px-3 py-3 text-sm last:border-b-0" key={step.id}>
              <span aria-hidden="true" className="pt-0.5 tabular-nums text-muted-foreground">{index+1}.</span>
              <div className="min-w-0 break-words">
                <p className="font-semibold text-foreground">{step.title || 'Etapa sem nome'}</p>
                <p>{agent?.name && agentIdentity(agent.name)[0]+' · '}{meta.chip}</p>
                {primary && <p>Skill prioritária · {primary}</p>}
                {additional.length>0 && <p>{primary?'Skills de apoio do agente':'Skills do agente'} · {additional.join(', ')}</p>}
                <details>
                  <summary className="text-sm" aria-label={'Instruções da etapa '+(index+1)+' · '+step.title}>Instruções da etapa</summary>
                  {(project || requiresFolder) && <p>{meta.hint}</p>}
                  {inputs.length>0 && <p className="mt-1">Recebe de {inputs.join(', ')}.</p>}
                  {step.deliverable_notes && <p className="mt-1 whitespace-pre-wrap">{step.deliverable_notes}</p>}
                </details>
              </div>
            </li>
          })}</ol>
        </details>
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold">Comando e instalação manual</summary>
          <code className="mt-2 block whitespace-pre-wrap break-words rounded-md bg-muted p-3">{fullCommand}</code>
          <p className="my-2 break-words text-muted-foreground">Salve a skill em .agents/skills/{command.trim().slice(1)}/SKILL.md e cole o comando no Codex nessa pasta. Os registros ficam em resultados/.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={blocked||pending} onClick={()=>act(onDownload,'Arquivo preparado para download.')}><Download/>Baixar SKILL.md</Button>
            <Button variant="outline" disabled={blocked||pending} onClick={()=>act(()=>navigator.clipboard.writeText(fullCommand),'Comando copiado.')}><Copy/>Copiar comando</Button>
          </div>
        </details>
        {followups && onContinue && <details className="text-sm">
          <summary className="cursor-pointer font-semibold">Continuar em outro modelo</summary>
          <p className="my-2 text-muted-foreground">O próximo modelo recebe este briefing e as referências. Cole o resultado do Codex no novo formulário.</p>
          <div className="flex flex-wrap gap-2">{followups.map(([id,label])=>
            <Button key={id} variant="outline" disabled={pending} onClick={()=>{next.current=id;setOpen(false)}}>{label}</Button>
          )}</div>
        </details>}
      </div>
      <div className="grid gap-2 border-0 border-t border-solid border-border px-5 py-4 sm:px-6">
        <p role="status" className="empty:hidden text-sm">{feedback}</p>
        {requiresFolder && !project && !feedback && <p className="text-sm">Escolha uma pasta para instalar ou use a instalação manual.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {project || requiresFolder
            ? <Button disabled={pending||blocked||!project} onClick={()=>act(install)}><FolderOpen/>Instalar e copiar comando</Button>
            : <Button disabled={pending||blocked||!compiled} onClick={()=>act(()=>navigator.clipboard.writeText([compiled,request].filter(Boolean).join('\n\n')),'Instruções copiadas. Cole no Codex para começar.')}><Copy/>Copiar instruções</Button>}
        </div>
      </div>
    </DialogContent>
  </Dialog>
}

function ImagePreview({file}){
  const [url,setUrl]=useState('')
  useEffect(()=>{
    const preview=URL.createObjectURL(file)
    setUrl(preview)
    return ()=>URL.revokeObjectURL(preview)
  },[file])
  return url && <img src={url} alt="" className="size-12 rounded-md object-contain"/>
}

export function openWorkflowReview(props){
  const host=document.createElement('div')
  const origin=props.origin || document.activeElement
  document.body.append(host)
  const root=createRoot(host)
  root.render(<WorkflowReview {...props} close={()=>{
    origin?.focus({preventScroll:true})
    queueMicrotask(()=>{root.unmount();host.remove()})
  }}/>)
}
