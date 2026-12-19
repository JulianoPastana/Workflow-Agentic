import { mountChoice } from './Choice.jsx'
import { buttonVariants } from './components/ui/button-variants.js'
import { metadata } from './readMarkdown.js'

import {entity,resourceFields} from './storage.js'
import {projectStore,projectRecord,recordInstallation} from './projectStorage.js'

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
export async function projects(root,{signal,flows,library,slug,compile,esc,persist,valid}){
  root.innerHTML=`<header class="topbar"><div><h1>Projetos</h1><p>Vincule a raiz do projeto onde você usa o Codex.</p></div>
    <div class="top-actions"><button class="button soft ${buttonVariants({variant:'outline',size:'lg'})}" id="import">Importar skills</button>
    <button class="button primary ${buttonVariants({size:'lg'})}" id="link">Vincular pasta</button></div></header>
    <section class="project"><p role="status"></p><div id="imports"></div><div id="folders"></div></section>`
  const $=selector=>root.querySelector(selector)
  const report=message=>$('[role=status]').textContent=message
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
  }

  $('#import').onclick=action(async()=>{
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
    const panel=$('#imports')
    panel.innerHTML=''
    const entries=[]
    const names=new Set(library.skills.map(row=>row.name.toLowerCase()))
    const skipped=[]
    report('Procurando arquivos SKILL.md…')
    for(const file of selectedFiles){
      const path=file.webkitRelativePath||file.name
      if(file.name.toLowerCase()!=='skill.md'){skipped.push(path+' — selecione apenas arquivos SKILL.md');continue}
      try{
        const item=metadata(await file.text())
        if(names.has(item[0].toLowerCase())) skipped.push(path+' — nome já existente')
        else {names.add(item[0].toLowerCase());entries.push(item)}
      }catch{skipped.push(path+' — arquivo inválido ou inacessível')}
    }
    report(entries.length+' skill(s) encontrada(s).')
    panel.innerHTML=`<h2>Importar para Skills</h2><p>Somente instruções e metadados. Scripts e referências externas permanecem na pasta de origem.</p>
      ${entries.map(([name,desc],i)=>`<label><input type="checkbox" value="${i}"> <strong>${esc(name)}</strong> — ${esc(desc)}</label>`).join('')}
      ${skipped.length?`<details><summary>${skipped.length} ignoradas</summary>${esc(skipped.join('\n'))}</details>`:''}
      <button class="button primary ${buttonVariants({size:'lg'})}" disabled>Importar selecionadas</button><button class="button ${buttonVariants({variant:'outline'})}">Cancelar</button>`
    const save=panel.querySelector('.primary')
    panel.onchange=()=>save.disabled=!panel.querySelector(':checked')
    panel.querySelector('button:last-child').onclick=()=>panel.innerHTML=''
    save.onclick=()=>{
      const items=[...panel.querySelectorAll(':checked')].map(el=>entries[el.value])
      library.skills.push(...items.map(values=>entity(resourceFields(values))))
      if(!persist()){library.skills.splice(-items.length);report('Não foi possível salvar. Importe menos skills por vez.');return}
      panel.innerHTML=''
      report(items.length+' skill(s) adicionada(s). Escolha uma delas na etapa do workflow.')
    }
  })

  const store=(method,value)=>projectStore(flows,slug,method,value)
  const linked=await store('getAll')
  if(signal.aborted)return
  $('#link').onclick=action(async()=>{
    const handle=await window.showDirectoryPicker({id:'project',mode:'readwrite'})
    for(const item of linked){
      if(await item.handle.isSameEntry(handle)){current=item.id;return draw()}
    }
    const item=projectRecord({handle},flows,slug)
    await store('put',item)
    linked.push(item)
    current=item.id
    report('Pasta vinculada. Escolha os workflows para instalar.')
    draw()
  })
  let picker
  signal.addEventListener('abort',()=>picker?.unmount(),{once:true})
  function draw(){
    if(signal.aborted) return
    picker?.unmount()
    picker=null
    const panel=$('#folders')
    const project=linked.find(p=>p.id===current)||linked[0]
    if(!project){
      panel.innerHTML='<h2>Nenhuma pasta vinculada</h2><p>Use Vincular pasta para começar. Para importar métodos, escolha a pasta .agents/skills ou .codex/skills do seu usuário.</p>'
      return
    }
    const {handle,installed}=project
    current=project.id
    panel.innerHTML=`<div class="switch"><div id="project-picker"></div>
      <button id="unlink-project" class="${buttonVariants({variant:'link'})}">Desvincular</button></div>
      <h2>Workflows para ${esc(handle.name)}</h2>
      <p>Marque os fluxos para instalar ou atualizar. Desmarcar mantém os arquivos existentes.</p>
      ${flows.map((f,i)=>{
        const name=slug(f)
        const linkedId=project.workflow_links[name]?.workflow_id
        const issue=linkedId && linkedId!==f.id?'Destino vinculado a outro workflow. Renomeie o fluxo.':
          !valid(f)?'Complete as etapas no editor':flows.filter(g=>slug(g)===name).length>1?'Renomeie um dos fluxos com o mesmo destino':/^(con|prn|aux|nul|com\d|lpt\d)$/.test(name)?'Nome reservado no Windows':''
        return `<label><input type="checkbox" value="${i}" ${issue?'disabled':''}> <strong>${esc(f.name)}</strong>
          <small>${issue||(installed[name]?'Instalação registrada':'')}</small>
          <p>.agents/skills/${name}/SKILL.md</p></label>`
      }).join('')}
      <button class="button primary ${buttonVariants({size:'lg'})}" disabled>Instalar selecionados</button><output></output>`
    picker=mountChoice(panel.querySelector('#project-picker'),{
      label:'Projeto ativo',value:project.id,
      options:linked.map(p=>[p.id,p.handle.name+' · '+p.id.slice(0,5)]),
      onChange:id=>queueMicrotask(()=>{current=id;report('');draw()})
    })
    const unlink=panel.querySelector('#unlink-project')
    unlink.onclick=action(async()=>{
      if(!confirm('Desvincular esta pasta? Os arquivos instalados serão mantidos.'))return
      await store('delete',project.id)
      linked.splice(linked.indexOf(project),1)
      report('Pasta desvinculada.')
      draw()
    })
    const install=panel.querySelector('.primary')
    panel.onchange=()=>install.disabled=!panel.querySelector(':checked[type=checkbox]')
    install.onclick=action(async()=>{
      const chosen=[...panel.querySelectorAll('input:checked')].map(el=>flows[el.value])
      const results=[]
      if(await handle.requestPermission({mode:'readwrite'})!=='granted') throw Error('Permita a gravação na pasta do projeto.')
      picker.disable()
      unlink.disabled=$('#link').disabled=true
      for(const f of chosen){
        const name=slug(f)
        try{
          const body=compile(f)
          const previous=await readSkill(handle,name)
          if(previous!==null && previous!==body && await digest(previous)!==installed[name]){
            results.push(name+' — arquivo existente preservado. Revise as diferenças ou renomeie o fluxo.')
            continue
          }
          if(previous!==body){
            const dir=await folder(handle,name,true)
            const file=await dir.getFileHandle('SKILL.md',{create:true})
            const writer=await file.createWritable()
            await writer.write(body)
            await writer.close()
          }
          recordInstallation(project,f,name,await digest(body))
          await store('put',project)
          results.push('$'+name+(previous===body?' já estava atualizado.':' instalado.'))
        }catch(error){results.push(name+' — '+error.message)}
      }
      $('#link').disabled=false
      draw()
      $('#folders output').textContent=results.join('\n')
    })
  }
  draw()
}
