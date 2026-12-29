# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Designer de produto e web designer que alterna entre Figma e prototipação direta em código, com IA como parceira de trabalho.

## Product Purpose

Organizar uma biblioteca pequena de agentes reutilizáveis, associar skills apropriadas e levar essa configuração a Codex, Claude Code ou Antigravity. O sucesso é começar um projeto com o agente certo e contexto suficiente, sem reconstruir a configuração toda vez.

## Positioning

Um estúdio local para preparar agentes e seus handoffs. Ele organiza instruções e arquivos; não executa modelos nem tenta orquestrar conversas em segundo plano.

## Operating Context

- Trabalho pode começar com uma ideia e um protótipo feito diretamente em código.
- Trabalho pode começar com um arquivo ou tela do Figma como referência para implementação.
- Componentes, conteúdo e a stack existente são partes importantes do contexto.
- Projetos novos podem precisar de pesquisa e decisão de stack; projetos existentes geralmente já têm stack e padrões que devem ser inspecionados.
- Skills como Blender, Anatomy e HyperFrames aparecem em trabalhos específicos e devem ser carregadas somente quando forem relevantes.

## Capabilities and Constraints

- Três agentes iniciais: Designer de Produto, Design Engineer e Revisor.
- Perfis adicionais podem ser agentes de trabalho ou personas sintéticas; personas são identificadas visualmente e orientadas a separar dados fornecidos, hipóteses e pontos para validação real.
- A biblioteca de skills permite associação por agente e distingue skills de rotina, sob demanda e restritas a integrações.
- Workflows opcionais descrevem handoffs e decisões humanas para dois caminhos iniciais: ideia ao protótipo e Figma ao código.
- Três modelos adicionais são oferecidos sob demanda para revisão, trabalho no Figma e proposta. Todos reutilizam os agentes existentes.
- Preparar trabalho reúne briefing, referências, projeto novo e limites de análise, Figma ou código antes de gerar instruções para copiar.
- O browser guarda rascunhos localmente e recursos importados no IndexedDB e exporta um JSON portátil. Briefings por rodada ficam separados da configuração reutilizável.
- O CLI gera agentes e skills para Codex, Claude Code e Antigravity; o workflow documenta a sequência e não executa agentes.
- Sem chamadas de modelo, contas, uploads de projeto ou telemetria.
- A instalação no projeto de destino permanece dentro da pasta atual, rejeita links simbólicos e protege arquivos existentes sem `--force`.
- Controles HTML acessíveis e operação por teclado permanecem disponíveis.

## Brand Commitments

- A interface usa Workflow – Agentic e a assinatura pastana.design fornecida na aplicação anterior.
- A identidade usa Instrument, azul #245BDB, menta #36D399, preto #121514 e canvas #F5F8F6. Ícones Phosphor Regular são servidos localmente.
- A referência zeui.com.br/agentes orienta a ideia de uma biblioteca administrável de agentes; não é um pedido para copiar a interface pixel a pixel.
- O idioma principal da interface e dos exemplos é português brasileiro.

## Evidence on Hand

- O usuário forneceu as skills candidatas e explicou os caminhos de trabalho Figma-first e code-first.
- O repositório contém um Studio local em HTML, CSS e JavaScript e um CLI Node sem dependências externas.
- A captura da referência ZeUI não ficou disponível nesta sessão.
- O código local de Workflow - Agentic foi comparado com esta aplicação. Consulte docs/DEPARA-WORKFLOW-AGENTIC.md.

## Product Principles

- Poucos agentes de rotina; especialidades entram sob demanda.
- O agente deve entender a stack e o trabalho existente antes de propor mudanças.
- Conteúdo, fluxo e componentes são definidos antes de expandir a implementação visual.
- A pessoa mantém controle sobre decisões e sobre o avanço entre agentes.
- O mesmo bundle portátil alimenta todos os adaptadores de saída.

## Accessibility & Inclusion

Interações devem funcionar por teclado e ponteiro, com controles HTML semânticos e estados de foco visíveis.
