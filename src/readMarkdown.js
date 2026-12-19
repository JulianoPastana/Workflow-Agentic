import { parse } from 'yaml'

export function metadata(text,agent=false){
  const match=text.replace(/^\uFEFF/,'').match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/)
  if(!match) throw Error('Cabeçalho ausente')
  const {name,description,skills,avatar_color}=parse(match[1],{schema:'core',maxAliasCount:0})
  if(typeof name!=='string'||!name.trim()||typeof description!=='string'||!description.trim()||!match[2].trim()) throw Error('Campos incompletos')
  const fields=[name.trim(),description.trim(),match[2].trim()]
  if(agent) fields.push({skills,avatar_color})
  return fields
}

export async function readFile(file,agent=false){
  if(!/\.md$/i.test(file.name)) throw Error('Escolha um arquivo Markdown com extensão .md.')
  if(file.size>1024*1024) throw Error('O arquivo ultrapassa o limite de 1 MB.')
  const text=(await file.text()).trim()
  if(!text || text.includes('\0')) throw Error('O arquivo está vazio ou não contém texto válido.')
  if(!/^---[ \t]*\r?\n/.test(text)) return [text.match(/^#\s+(.+)$/m)?.[1] || file.name.slice(0,-3),'',text]
  try { return metadata(text,agent) }
  catch { throw Error('Confira o cabeçalho YAML com name e description e inclua as instruções abaixo dele.') }
}

export function agentOptions(meta,skills){
  const refs=meta?.skills??[]
  if(!Array.isArray(refs)||!refs.every(ref=>typeof ref==='string')) throw Error('Use uma lista de nomes no campo skills.')
  const ids=[],missing=[]
  for(const ref of new Set(refs)){
    const match=skills.find(skill=>skill.name===ref)
    if(match) ids.push(match.id)
    else missing.push(ref)
  }
  const color=['blue','violet','mint','sand'].includes(meta?.avatar_color)?meta.avatar_color:null
  return {ids,missing,color}
}
