const titles = new Map([
  ['analise-heuristica', 'Análise heurística'],
  ['sintese-de-pesquisa', 'Síntese de pesquisa'],
  ['roteiro-de-entrevista', 'Roteiro de entrevista'],
  ['revisao-figma', 'Revisão Figma'],
  ['revisao-acessibilidade', 'Revisão de acessibilidade'],
  ['hm-deploy', 'HM Deploy'],
  ['hm-engineer', 'HM Engineer'],
  ['hm-security', 'HM Security'],
  ['hm-qa', 'HM QA']
])
const normalize = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[-_\s]+/g,' ').trim()
const displayName = name => titles.get(name) ?? (/^[a-z\d]+(?:[-_][a-z\d]+)+$/.test(name)
  ? name[0].toUpperCase()+name.slice(1).replace(/[-_]/g,' ') : name)

export { displayName, normalize }
