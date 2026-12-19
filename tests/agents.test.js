import test from 'node:test'
import assert from 'node:assert/strict'
import { agentEntries,agentIdentity } from '../src/agentLibrary.js'

test('a identidade visual mantém o nome cadastrado e respeita siglas',()=>{
  assert.deepEqual(agentIdentity('pesquisador-ux').slice(0,2),['Pesquisador UX','UX'])
  assert.deepEqual(agentIdentity('análise-ia').slice(0,2),['Análise IA','AI'])
  assert.equal(agentIdentity('Ana Silva')[0],'Ana Silva')
})

test('conta skills distintas apenas nas etapas do agente, mesmo em vários fluxos',()=>{
  const row={id:'a',name:'pesquisador-ux',description:'Síntese de entrevistas'}
  const flows=[
    {steps:[{agent_id:'a',skill_id:'x'},{agent_id:'b',skill_id:'z'}]},
    {steps:[{agent_id:'a',skill_id:'x'},{agent_id:'a',skill_id:'y'},{agent_id:'a',skill_id:null}]}
  ]
  const [item]=agentEntries([row],(key,id)=>{
    assert.deepEqual([key,id],['agent','a'])
    return flows
  })
  assert.deepEqual(item.skillIds,['x','y'])
  assert.equal(item.flows.length,2)
  assert.equal(item.name,'pesquisador-ux')
  assert.match(item.keywords,/sintese de entrevistas/)
})
