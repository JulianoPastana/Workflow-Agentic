import {parse,stringify} from 'yaml'
import {validProfile} from './personaFields.js'
export {personaSections} from './personaFields.js'

export function personaMarkdown({name,description,instructions,profile}){
  const header=stringify({name,description,profile},{lineWidth:0})
  return '---\n'+header+'---\n\n'+instructions+'\n'
}

export async function readPersona(file){
  if(!/\.md$/i.test(file.name)) throw Error('Escolha um arquivo Markdown (.md).')
  if(file.size>1024*1024) throw Error('O arquivo ultrapassa o limite de 1 MB.')
  const text=(await file.text()).trim()
  if(!text || text.includes('\0')) throw Error('O arquivo está vazio ou contém texto inválido.')
  if(!/^---[ \t]*\r?\n/.test(text)){
    const name=text.match(/^#[ \t]+(.+)$/m)?.[1] || file.name.slice(0,-3)
    return {name:name.trim().slice(0,60),description:'',instructions:text,profile:{}}
  }
  const match=text.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/)
  if(!match) throw Error('Feche o cabeçalho YAML com uma linha de três traços.')
  let header
  try { header=parse(match[1],{schema:'core',maxAliasCount:0}) }
  catch { throw Error('Confira a sintaxe do cabeçalho YAML da persona.') }
  const {name,description,profile={}}=header??{}
  if(typeof name!=='string'||!name.trim()||name.trim().length>60||typeof description!=='string'||!description.trim()||!match[2].trim()){
    throw Error('Inclua name (até 60 caracteres), description e os objetivos abaixo do cabeçalho.')
  }
  if(!validProfile(profile)) throw Error('Revise os campos de profile. Use valores em texto, inclusive para a idade.')
  return {name:name.trim(),description:description.trim(),instructions:match[2].trim(),profile}
}
