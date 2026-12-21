import { entity, touch } from './storage.js'

// Never serialize directory handles. IndexedDB preserves their native type.
export function projectRecord(source,flows,slug,now=new Date().toISOString()){
  const installed=source.installed??{}
  const links={...source.workflow_links}
  for(const path of Object.keys(installed)){
    if(links[path]) continue
    const matches=flows.filter(flow=>slug(flow)===path)
    if(matches.length===1) links[path]=entity({workflow_id:matches[0].id,path},now)
  }
  const project=entity({...source,name:source.name??source.handle.name,installed,workflow_links:links},now)
  if(source.id && project.id!==source.id) project.legacy_id=source.id
  return project
}

export function openProjects(flows,slug){
  return new Promise((resolve,reject)=>{
    let blocked=false
    const request=indexedDB.open('oficina-projects',2)
    request.onupgradeneeded=()=>{
      const db=request.result
      const target=db.createObjectStore('projects',{keyPath:'id'})
      if(!db.objectStoreNames.contains('folders')) return
      // Both the new store and its contents are rolled back on any failure.
      const read=request.transaction.objectStore('folders').getAll()
      read.onsuccess=()=>{
        const now=new Date().toISOString()
        for(const row of read.result) target.add(projectRecord(row,flows,slug,now))
      }
    }
    request.onerror=()=>reject(request.error)
    request.onblocked=()=>{
      blocked=true
      reject(Error("Feche as outras abas do That's Flow Agents e recarregue para atualizar os projetos."))
    }
    request.onsuccess=()=>{
      const db=request.result
      if(blocked) return db.close()
      db.onversionchange=()=>db.close()
      resolve(db)
    }
  })
}

export async function migrateProjects(flows,slug){
  const db=await openProjects(flows,slug)
  db.close()
}

export async function projectStore(flows,slug,method,value){
  const db=await openProjects(flows,slug)
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('projects',method==='getAll'?'readonly':'readwrite')
    const store=tx.objectStore('projects')
    const request=store[method](value)
    tx.oncomplete=()=>resolve(request.result)
    tx.onabort=()=>reject(tx.error)
    db.close()
  })
}

export async function forgetWorkflowInstallations(flows,slug,workflowId){
  const db=await openProjects(flows,slug)
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('projects','readwrite')
    const store=tx.objectStore('projects')
    const request=store.getAll()
    request.onsuccess=()=>{
      for(const project of request.result){
        let changed=false
        for(const [path,link] of Object.entries(project.workflow_links??{})){
          if(link.workflow_id!==workflowId) continue
          delete project.workflow_links[path]
          delete project.installed?.[path]
          changed=true
        }
        if(changed) store.put(project)
      }
    }
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(tx.error)
    tx.onerror=()=>reject(tx.error)
    db.close()
  })
}

export function recordInstallation(project,flow,path,digest){
  const now=new Date().toISOString()
  const previous=project.workflow_links[path]
  if(previous?.workflow_id===flow.id && project.installed[path]===digest) return
  project.workflow_links[path]=previous?.workflow_id===flow.id
    ? touch({...previous},previous,now,true)
    : entity({workflow_id:flow.id,path},now)
  project.installed[path]=digest
  touch(project,project,now,true)
}

// Explicit allowlist keeps handles, local file hashes and permissions off the wire.
export function projectRows(projects){
  return {
    projects:projects.map(({id,name,created_at,updated_at})=>({id,name,created_at,updated_at})),
    project_workflows:projects.flatMap(project=>Object.values(project.workflow_links).map(link=>({
      id:link.id,workflow_id:link.workflow_id,project_id:project.id,path:link.path,
      created_at:link.created_at,updated_at:link.updated_at
    })))
  }
}
