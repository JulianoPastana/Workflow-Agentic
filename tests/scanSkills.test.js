import test from 'node:test'
import assert from 'node:assert/strict'
import {scanSkills} from '../src/scanSkills.js'

function directory(name,...entries){
  return {kind:'directory',name,values:()=>entries.values()}
}
const skill={name:'SKILL.md',kind:'file',getFile:async()=>({name:'SKILL.md'})}

test('procura somente SKILL.md na raiz e até três níveis, em ordem estável',async()=>{
  let reads=0
  const ignored={...skill,getFile(){reads++}}
  const root=directory('base',directory('z',directory('b',directory('c',skill,directory('d',ignored)))),
    {...ignored,name:'README.md'},skill,directory('a',skill))
  const {files,skipped}=await scanSkills(root,new AbortController().signal)
  assert.deepEqual(files.map(item=>item.path),['base/a/SKILL.md','base/SKILL.md','base/z/b/c/SKILL.md'])
  assert.deepEqual(skipped,[])
  assert.equal(reads,0)
})

test('mantém os resultados acessíveis e informa falhas de leitura',async()=>{
  const denied=()=>{throw Error('sem acesso')}
  const blocked={...directory('restrita'),values:denied}
  const root=directory('base',blocked,{...skill,getFile:denied},directory('ok',skill))
  const signal=new AbortController().signal
  const {files,skipped}=await scanSkills(root,signal)
  assert.equal(files[0].path,'base/ok/SKILL.md')
  assert.deepEqual(skipped,['base/restrita — pasta inacessível','base/SKILL.md — arquivo inacessível'])
  await assert.rejects(scanSkills(blocked,signal),/sem acesso/)
})

test('sair de Projetos interrompe a leitura das próximas skills',async()=>{
  const controller=new AbortController()
  controller.abort()
  assert.deepEqual(await scanSkills(directory('base',skill),controller.signal),{files:[],skipped:[]})
})
