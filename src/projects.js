import { buttonVariants } from './components/ui/button-variants.js'
import { metadata } from './readMarkdown.js'

import {entity,resourceFields} from './storage.js'
import {projectStore,projectRecord,recordInstallation} from './projectStorage.js'
import {scanSkills} from './scanSkills.js'

async function folder(root,name,create=false){
  for(const part of ['.agents','skills',name]){
    root=await root.getDirectoryHandle(part,{create})
  }
  return root
}

async function readSkill(root,name){
  try {
    const dir=await folder(root,name)
    const handle=await dir.getFileHandle('SKILL.md')
    return (await handle.getFile()).text()
  } catch(error){
    if(error.name==='NotFoundError') return null
    throw error
  }
}

async function digest(content){
  const bytes=new TextEncoder().encode(content.replaceAll('\r\n','\n'))
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('-')
}

let current
const selections=new Map()
export async function linkProject(flows,slug){
  const handle=await window.showDirectoryPicker({id:'project',mode:'readwrite'})
  const projects=await projectStore(flows,slug,'getAll')
  for(const project of projects){
    if(await project.handle?.isSameEntry(handle)) return project
  }
  const project=projectRecord({handle},flows,slug)
  await projectStore(flows,slug,'put',project)
  return project
}

export async function saveWorkflowImages(handle,images){
  if(!images.length) return []
  if(await handle.requestPermission({mode:'readwrite'})!=='granted'){
    throw Error('Permita a gravação na pasta para salvar as imagens.')
  }
  const name='flow-'+crypto.randomUUID()
  const root=await handle.getDirectoryHandle('referencias',{create:true})
  const directory=await root.getDirectoryHandle(name,{create:true})
  const paths=[]
  try {
    for(const [index,{file,extension}] of images.entries()){
      const filename=`${index+1}.${extension}`
      const entry=await directory.getFileHandle(filename,{create:true})
      const writer=await entry.createWritable()
      try{
        await writer.write(file)
        await writer.close()
      }catch(error){
        await writer.abort().catch(()=>{})
        throw error
      }
      paths.push(`referencias/${name}/${filename}`)
    }
  } catch(error){
    await root.removeEntry(name,{recursive:true}).catch(()=>{})
    throw error
  }
  return paths
}

export async function installWorkflow(project,flow,{flows,slug,compile,signal}){
  const {handle,installed}=project
  const recover='Vincule novamente a pasta do projeto e permita a gravação.'
  if(await handle.requestPermission({mode:'readwrite'})!=='granted') throw Error(recover)
  if(signal?.aborted) return ''
  const name=slug(flow)
  const linkedId=project.workflow_links[name]?.workflow_id
  if(linkedId && linkedId!==flow.id) throw Error('Outro workflow já usa esse acionador neste projeto. Renomeie o workflow antes de instalar.')
  const body=compile(flow)
  const previous=await readSkill(handle,name)
  if(previous!==null && previous!==body && await digest(previous)!==installed[name]){
    throw Error('O arquivo existente foi preservado. Revise as diferenças ou renomeie o workflow.')
  }
  if(previous!==body){
    const dir=await folder(handle,name,true)
    const file=await dir.getFileHandle('SKILL.md',{create:true})
    const writer=await file.createWritable()
    try{
      await writer.write(body)
      await writer.close()
    }catch(error){
      await writer.abort().catch(()=>{})
      throw error
    }
  }
  recordInstallation(project,flow,name,await digest(body))
  await projectStore(flows,slug,'put',project)
  return '$'+name+(previous===body?' já estava atualizado.':' instalado.')
}

export async function projects(root,{signal,flows,library,slug,compile,esc,persist,valid}){
  root.innerHTML=`<header class="topbar"><div><h1>Projetos</h1><p>Escolha uma pasta do Codex e instale os workflows que quer usar nela.</p></div>
    <div class="top-actions"><button class="button soft ${buttonVariants({variant:'outline',size:'lg'})}" id="import">Importar arquivos</button>
    <button class="button soft ${buttonVariants({variant:'outline',size:'lg'})}" id="import-folder">Importar pasta de skills</button>
    <button class="button primary ${buttonVariants({size:'lg'})}" id="link">Vincular pasta</button></div></header>
    <section class="project"><p role="status"></p><div id="imports"></div><div id="folders"></div></section>`
  const $=selector=>root.querySelector(selector)
  const report=message=>{if(!signal.aborted) $('[role=status]').textContent=message}
  const action=fn=>async e=>{
    const button=e.currentTarget
    button.disabled=true
    try { await fn(e) }
    catch(error){
      if(error.name!=='AbortError') report(error.name==='NotAllowedError'?'Permita o acesso à pasta e tente novamente.':error.message)
    } finally {button.disabled=false}
  }
  const canPickDirectory=typeof window.showDirectoryPicker==='function'
  if(!canPickDirectory){
    report('Importe arquivos SKILL.md. A instalação direta de workflows exige suporte à seleção de diretórios.')
    $('#link').disabled=true
    $('#import-folder').style.display='none'
  }

  const importSkills=fn=>action(async()=>{
    const buttons=[$('#import'),$('#import-folder')]
    const panel=$('#imports')
    buttons.forEach(button=>button.disabled=true)
    panel.inert=true
    try {await fn()} finally {
      buttons.forEach(button=>button.disabled=false)
      panel.inert=false
    }
  })
  $('#import-folder').onclick=importSkills(async()=>{
    const dir=await window.showDirectoryPicker({id:'skills',mode:'read'})
    report('Procurando SKILL.md na pasta e até três níveis abaixo…')
    const {files,skipped}=await scanSkills(dir,signal)
    await preview(files,skipped,'#import-folder')
  })
  $('#import').onclick=importSkills(async()=>{
    const input=document.createElement('input')
    input.type='file'
    input.accept='.md,text/markdown,text/plain'
    input.multiple=true
    input.hidden=true
    document.body.append(input)
    const selection=new Promise(resolve=>{
      input.addEventListener('change',()=>resolve([...input.files]),{once:true})
      input.addEventListener('cancel',()=>resolve([]),{once:true})
    })
    input.click()
    const selectedFiles=await selection
    input.remove()
    if(!selectedFiles.length) return
    report('Lendo os arquivos selecionados…')
    await preview(selectedFiles.map(file=>({file,path:file.name})),[])
  })
  async function preview(files,skipped,trigger='#import'){
    if(signal.aborted)return
    const panel=$('#imports')
    const entries=[]
    const names=new Set(library.skills.map(row=>row.name.toLowerCase()))
    for(const {file,path} of files){
      if(signal.aborted)return
      if(file.name.toLowerCase()!=='skill.md'){skipped.push(path+' — selecione apenas arquivos SKILL.md');continue}
      try{
        if(file.size>1024*1024){skipped.push(path+' — ultrapassa 1 MB');continue}
        const item=metadata(await file.text())
        if(names.has(item[0].toLowerCase())) skipped.push(path+' — nome já existente')
        else {names.add(item[0].toLowerCase());entries.push(item)}
      }catch{skipped.push(path+' — arquivo inválido ou inacessível')}
    }
    if(signal.aborted)return
    if(!files.length&&!skipped.length){
      panel.innerHTML=''
      report('Nenhum SKILL.md encontrado. Escolha a pasta da skill ou da biblioteca.')
      return
    }
    report(entries.length===1?'Uma skill disponível para importar.':entries.length+' skills disponíveis para importar.')
    panel.innerHTML=`<h2>Importar para Skills</h2><p>Somente instruções e metadados. Scripts e referências externas permanecem na pasta de origem.</p>
      ${entries.map(([name,desc],i)=>`<label><input type="checkbox" value="${i}"> <strong>${esc(name)}</strong> — ${esc(desc)}</label>`).join('')}
      ${skipped.length?`<details ${entries.length?'':'open'}><summary>Itens ignorados (${skipped.length})</summary><div class="whitespace-pre-wrap">${esc(skipped.join('\n'))}</div></details>`:''}
      <div class="flex flex-wrap items-center gap-2 mt-4"><button class="button primary ${buttonVariants({size:'lg'})}" disabled>Importar selecionadas</button><button class="button ${buttonVariants({variant:'outline'})}">Cancelar</button></div>`
    const save=panel.querySelector('.primary')
    panel.onchange=()=>save.disabled=!panel.querySelector(':checked')
    const close=()=>{
      panel.innerHTML=''
      report('')
      $(trigger).focus()
    }
    panel.querySelector('button:last-child').onclick=close
    panel.inert=false
    panel.querySelector('input,summary,button:enabled')?.focus()
    save.onclick=()=>{
      const items=[...panel.querySelectorAll(':checked')].map(el=>entries[el.value])
      library.skills.push(...items.map(values=>entity(resourceFields(values))))
      if(!persist()){library.skills.splice(-items.length);report('Não foi possível salvar. Importe menos skills por vez.');return}
      close()
      report(items.length===1?'Skill adicionada. Você já pode usá-la no workflow.':items.length+' skills adicionadas. Escolha uma delas na etapa do workflow.')
    }
  }

  const store=(method,value)=>projectStore(flows,slug,method,value)
  const linked=await store('getAll')
  if(signal.aborted)return
  $('#link').onclick=action(async()=>{
    const item=await linkProject(flows,slug)
    if(!linked.some(project=>project.id===item.id)) linked.push(item)
    current=item.id
    report('Pasta vinculada. Escolha os workflows para instalar.')
    draw()
    $('#folders [aria-pressed=true]')?.focus()
  })
  function draw(){
    if(signal.aborted) return
    const panel=$('#folders')
    const project=linked.find(p=>p.id===current)||linked[0]
    if(!project){
      panel.innerHTML=canPickDirectory
        ? '<h2>Nenhuma pasta vinculada</h2><p>Vincule um projeto para instalar workflows. Para importar skills, escolha arquivos SKILL.md ou uma pasta como .agents/skills ou .codex/skills.</p>'
        : '<h2>Instalação manual</h2><p>Baixe o SKILL.md no resumo do workflow e salve na pasta .agents/skills do projeto, dentro de uma subpasta com o nome do workflow.</p>'
      return
    }
    const {handle,installed}=project
    current=project.id
    const selected=selections.get(project.id)??new Set()
    selections.set(project.id,selected)
    panel.innerHTML=`<nav class="project-folders" aria-label="Pastas vinculadas">
      <h2>Pastas vinculadas</h2>
      ${linked.map((item,index)=>{
        const count=Object.keys(item.workflow_links).length
        return `<button type="button" data-folder="${index}" aria-pressed="${item.id===project.id}" class="${buttonVariants({variant:item.id===project.id?'secondary':'ghost'})}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 6q0-2 2-2h5l3 3h6q2 0 2 2v9q0 2-2 2H5q-2 0-2-2Z"/></svg>
        <span>${esc(item.handle.name)}${linked.some(other=>other.id!==item.id&&other.handle.name===item.handle.name)?' · '+item.id.slice(0,5):''}</span>
        <small>${count===1?'1 instalação registrada':count+' instalações registradas'}</small>
      </button>`
      }).join('')}
      </nav><section class="project-workflows" aria-labelledby="project-workflows-title">
      <div class="project-workflows-heading"><h2 id="project-workflows-title">Workflows em ${esc(handle.name)}</h2>
      <button id="unlink-project" class="${buttonVariants({variant:'ghost',size:'sm'})}">Desvincular pasta</button></div>
      <p>Marque os fluxos para instalar ou atualizar. Desmarcar mantém os arquivos existentes.</p>
      ${flows.length?'':'<p>Salve um workflow no editor para instalá-lo nesta pasta.</p>'}
      ${flows.map((f,i)=>{
        const name=slug(f)
        const linkedId=project.workflow_links[name]?.workflow_id
        const issue=linkedId && linkedId!==f.id?'Destino vinculado a outro workflow. Renomeie o fluxo.':
          !valid(f)?'Complete as etapas no editor':flows.filter(g=>slug(g)===name).length>1?'Renomeie um dos fluxos com o mesmo destino':/^(con|prn|aux|nul|com\d|lpt\d)$/.test(name)?'Nome reservado no Windows':''
        return `<label><input type="checkbox" value="${i}" ${issue?'disabled':selected.has(f.id)?'checked':''}> <strong>${esc(f.name)}</strong>
          <small>${issue||(installed[name]?'Instalação registrada':'')}</small>
          <p>.agents/skills/${name}/SKILL.md</p></label>`
      }).join('')}
      <button class="button primary ${buttonVariants({size:'lg'})}" disabled>Instalar selecionados</button><output></output></section>`
    const folderButtons=[...panel.querySelectorAll('[data-folder]')]
    for(const button of folderButtons) button.onclick=()=>{
      current=linked[button.dataset.folder].id
      report('')
      draw()
      panel.querySelector('[aria-pressed=true]')?.focus()
    }
    const unlink=panel.querySelector('#unlink-project')
    unlink.onclick=action(async()=>{
      if(!confirm('Desvincular esta pasta? Os arquivos instalados serão mantidos.'))return
      await store('delete',project.id)
      selections.delete(project.id)
      linked.splice(linked.indexOf(project),1)
      report('Pasta desvinculada.')
      draw()
      ($('#folders [aria-pressed=true]')??$('#link')).focus()
    })
    const install=panel.querySelector('.primary')
    const checkboxes=[...panel.querySelectorAll('input[type=checkbox]')]
    panel.onchange=()=>{
      for(const checkbox of checkboxes){
        if(checkbox.checked) selected.add(flows[checkbox.value].id)
        else selected.delete(flows[checkbox.value].id)
      }
      install.disabled=!checkboxes.some(checkbox=>checkbox.checked)
    }
    panel.onchange()
    install.onclick=action(async()=>{
      const chosen=[...panel.querySelectorAll('input:checked')].map(el=>flows[el.value])
      const results=[]
      panel.querySelector('output').textContent=''
      report('')
      const recover='Use Vincular pasta, selecione a mesma pasta e permita a gravação. Depois tente instalar novamente.'
      folderButtons.forEach(button=>button.disabled=true)
      const enabled=checkboxes.filter(checkbox=>!checkbox.disabled)
      enabled.forEach(checkbox=>checkbox.disabled=true)
      unlink.disabled=$('#link').disabled=true
      for(const f of chosen){
        if(signal.aborted)return
        const name=slug(f)
        try{
          results.push(await installWorkflow(project,f,{flows,slug,compile,signal}))
          selected.delete(f.id)
        }catch(error){results.push(name+' — '+(error.name==='NotAllowedError'?recover:error.message))}
      }
      if(signal.aborted)return
      $('#link').disabled=!canPickDirectory
      draw()
      const output=$('#folders output')
      output.textContent=results.join('\n')
      output.tabIndex=-1
      output.focus()
    })
  }
  draw()
}
