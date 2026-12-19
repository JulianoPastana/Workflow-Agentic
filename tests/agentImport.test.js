import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile,agentOptions } from '../src/readMarkdown.js'

test('AGENT.md vincula nomes conhecidos uma vez e informa ausências',async()=>{
  const file=new File(['---\nname: revisor\ndescription: valida\nskills: [revisao-figma, ausente, revisao-figma]\navatar_color: blue\n---\nTexto'],'AGENT.md')
  const [,,,meta]=await readFile(file,true)
  assert.deepEqual(agentOptions(meta,[{name:'revisao-figma',id:'id1'}]),{
    ids:['id1'],missing:['ausente'],color:'blue'
  })
  assert.deepEqual(await readFile(file),['revisor','valida','Texto'])
})

test('Agente aceita Markdown simples e rejeita vínculos malformados',async()=>{
  const [,,,meta]=await readFile(new File(['# Revisor\nTexto'],'AGENT.md'),true)
  assert.deepEqual(agentOptions(meta,[]),{ids:[],missing:[],color:null})
  assert.throws(()=>agentOptions({skills:'nome'},[]),/lista de nomes/)
})
