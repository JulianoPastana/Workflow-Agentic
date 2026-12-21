import {createRoot} from 'react-dom/client'
import {ArrowRight, ClipboardList, Calculator, ScanEye, PanelsTopLeft, PenTool, CodeXml, Plus, Trash2} from 'lucide-react'
import {Button} from './components/ui/button'
import {templates} from './templates'

const symbols={produto:ClipboardList,orcamento:Calculator,validar:ScanEye,criar:PanelsTopLeft,ajustar:PenTool,codigo:CodeXml,'codigo-briefing':CodeXml}

function Catalog({flows,prepare,customize,open,create,audit,remove}){
  return <div className="mx-auto max-w-6xl px-[4vw] py-8 md:py-12">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1>O que você quer ter pronto?</h1>
      <div className="flex flex-wrap items-center gap-3">
        <a href="#saved-flows" className="text-sm font-semibold text-primary">Meus workflows</a>
        <Button variant="outline" size="lg" onClick={event=>create(event.currentTarget)}><Plus/>Começar em branco</Button>
      </div>
    </header>
    {[...new Set(templates.map(item=>item.group))].map(group=>
      <section key={group} className="mt-7">
        <h2 className="mb-3 text-base font-semibold">{group}</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {templates.filter(item=>item.group===group).map(item=>{
            const Icon=symbols[item.id]
            return <article key={item.id} className="flex min-w-0 flex-col rounded-xl border border-solid border-border p-4">
              <div className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary"><Icon aria-hidden="true"/></span>
                <h3 className="m-0 text-lg leading-tight font-semibold">{item.name}</h3>
              </div>
              <p className="mt-2 mb-4 grow">{item.summary}</p>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <Button variant="secondary" aria-label={'Usar '+item.name} onClick={event=>prepare(event.currentTarget,item)}>Usar modelo <ArrowRight/></Button>
                <Button variant="ghost" aria-label={'Personalizar '+item.name} onClick={()=>customize(item)}>Personalizar</Button>
              </div>
            </article>
          })}
        </div>
      </section>
    )}
    <section className="mt-9">
      <h2 id="saved-flows" tabIndex={-1} className="text-xl font-semibold">Meus workflows</h2>
      {flows.map(flow=><div key={flow.id} className="flex flex-wrap items-center justify-between gap-2 border-0 border-b border-solid border-border py-3">
        <strong className="min-w-0 break-words">{flow.name}</strong>
        <div className="flex flex-wrap gap-1">
          <Button variant="ghost" aria-label={'Editar '+flow.name} onClick={()=>open(flow)}>Editar etapas</Button>
          <Button variant="outline" aria-label={'Preparar '+flow.name} onClick={event=>prepare(event.currentTarget,null,flow)}>Preparar para o Codex</Button>
          <Button variant="ghost" className="text-destructive hover:text-destructive" aria-label={'Excluir '+flow.name} title="Excluir workflow salvo" onClick={()=>remove(flow)}><Trash2/>Excluir</Button>
        </div>
      </div>)}
      <Button variant="link" className="mt-3 px-0" onClick={audit}><Plus/>Criar fluxo de revisão de código e segurança</Button>
    </section>
  </div>
}

export function mountCatalog(container,props){
  const root=createRoot(container)
  const refresh=flows=>root.render(<Catalog {...props} flows={flows}/>)
  refresh(props.flows)
  return {refresh,unmount:()=>root.unmount()}
}
