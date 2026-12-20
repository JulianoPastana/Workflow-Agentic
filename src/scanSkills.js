export async function scanSkills(root,signal){
  const files=[],skipped=[]
  async function walk(directory,path,depth){
    try {
      for await(const entry of directory.values()){
        if(signal.aborted)return
        const location=path+'/'+entry.name
        if(entry.kind==='directory'){
          if(depth<3)await walk(entry,location,depth+1)
        }else if(entry.name.toLowerCase()==='skill.md'){
          try {files.push({file:await entry.getFile(),path:location})}
          catch {skipped.push(location+' — arquivo inacessível')}
        }
      }
    }catch(error){
      if(directory===root)throw error
      skipped.push(path+' — pasta inacessível')
    }
  }
  await walk(root,root.name,0)
  files.sort((a,b)=>a.path.localeCompare(b.path,'pt-BR'))
  return {files,skipped}
}
