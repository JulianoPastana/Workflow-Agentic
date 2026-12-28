# Comparação das aplicações e ajustes realizados

Comparação realizada em 28 de dezembro de 2026 entre as pastas locais Workflow - Agentic e Agents - Flow.

## Decisão para sua rotina

Manter os três agentes atuais. Seu trabalho alterna entre conteúdo e direção de produto, composição no Figma, prototipação direta em código e revisão. Essas responsabilidades cabem em Designer de Produto, Design Engineer e Revisor. Skills especializadas entram conforme o pedido.

A aplicação anterior oferecia mais detalhes para preparar uma execução. Aproveitamos essa parte para reduzir o trabalho entre organizar a equipe e começar um projeto.

## Correspondência dos agentes

O catálogo de templates anterior contém dez agentes padrão. O arquivo de identidades reconhece também auditor de segurança e engenheiro de deploy como especialidades adicionais.

| Papéis da aplicação anterior | Responsável atual | Decisão |
| --- | --- | --- |
| Product Designer, Pesquisador UX e Redator | Designer de Produto | Reunir definição do problema, conteúdo, perguntas de pesquisa, síntese e escopo. |
| Avaliador UX, Designer UI, Revisor de Interface e Especialista em Acessibilidade | Revisor, com direção visual do Designer de Produto | Reunir a avaliação por critérios e evidências. |
| Design Engineer e Engenheiro de Software | Design Engineer | Cobrir composição no Figma e implementação, com o destino definido em cada rodada. |
| QA de Produto | Revisor | Manter hm-qa como skill central e devolver correções ao responsável pela implementação. |
| Auditor de Segurança | Revisor e Design Engineer | Aprofundar questões técnicas conforme escopo e skills disponíveis. Nenhum auditor adicional foi criado. |
| Engenheiro de Deploy | Design Engineer | hm-deploy sob demanda para tarefas de publicação. |
| Personas | Persona sintética opcional | Manter perspectivas simuladas identificadas como hipóteses. |

Os agentes padrão receberam instruções complementares para pesquisa, proposta, Figma e publicação. Nenhum agente novo foi adicionado. Agentes já personalizados no navegador preservam suas instruções e associações. O editor permite carregar as instruções e skills padrão e revisá-las antes de salvar.

## Correspondência das funcionalidades

| Na aplicação anterior | Situação na aplicação atual após os ajustes |
| --- | --- |
| Sete modelos de trabalho | Dois caminhos iniciais e três modelos opcionais, adicionados conforme necessidade. |
| Estruturar produto e implementar pelo briefing | Cobertos pelo caminho Da ideia ao protótipo, com conteúdo e direção antes da construção. A rodada também pode terminar em análise e especificação. |
| Implementar a partir do Figma | Mantido em Do Figma ao código. |
| Criar layout e ajustar no Figma | Um modelo opcional reúne as duas situações e pede o escopo dos frames. |
| Validar layout | Modelo opcional Revisar uma interface existente, com achados e decisão humana. |
| Montar orçamento | Modelo opcional Preparar escopo e proposta. Preços dependem de dados fornecidos. |
| Briefing, referências e projeto novo | Acrescentados em Preparar trabalho, com rascunho local por caminho. |
| Copiar instruções para o host | Acrescentado com etapas, conexões, briefings, entregas, decisões humanas e instruções dos papéis usados. |
| Diferentes modos de entrega | Recuperados como limite da rodada, com análise, Figma ou código. |
| Continuidade entre modelos | A entrega anterior pode ser incluída nas referências do próximo pedido. Transferência automática entre caminhos ficou fora desta rodada. |
| Catálogo de skills com instruções locais | Mantido o catálogo atual, com distinção entre skill portátil e integração externa. |
| Cofre Supabase e login | Não incorporados. A configuração atual mantém dados locais e exportação portátil. |
| Pastas vinculadas e histórico de instalações por projeto | Não incorporados nesta rodada. O CLI atual instala a partir da pasta de destino. |
| Relatórios automáticos em resultados/ e execucao-NN | Não incorporados. O pedido solicita entregas na conversa e preservação dos registros anteriores caso seja solicitado salvar relatórios. |
| Canvas com posições livres | Mantido o layout automático atual. Arrastar e salvar posições permanece uma diferença em relação à aplicação anterior. |
| Acionador de workflow como skill única | Mantidos os arquivos de agentes e skills e o guia de caminhos. A preparação agora fornece o texto para iniciar a conversa. |

Os modelos opcionais são cópias editáveis. Não criam agentes nem substituem seus caminhos. O modelo de proposta foi incluído como opção por sua utilidade potencial em trabalhos para clientes, sem presumir que faça parte de todos os projetos.

## Skills

Não instalamos novas skills nesta rodada. Os fundamentos curtos da biblioteca antiga, como briefing, síntese e revisão de Figma, foram aproveitados nas instruções e etapas pertinentes. Isso evita duplicar capacidades que já estão cobertas pela equipe e pelas skills atuais.

| Uso | Escolha |
| --- | --- |
| Produto, conteúdo e fluxo | hm-designer e hm-ux-flow continuam centrais no Designer de Produto. |
| Componentes e acabamento | emil-design-eng continua central no Design Engineer. |
| Stack nova | hm-init sob demanda, respeitando escolhas já definidas. |
| Engenharia e riscos técnicos | hm-engineer sob demanda para construção e revisão. |
| Validação | hm-qa central no Revisor. break-ui e senior-eye conforme tarefa e escopo. |
| Publicação | hm-deploy transferida do Revisor para o Design Engineer, sob demanda. |
| Vídeo e ilustração | HyperFrames, GSAP e Anatomy continuam especializados. Anatomy trata de ilustração técnica. |
| 3D | Blender permanece na biblioteca, sem agente padrão associado. |
| Plugins de design e templates de artefatos | Continuam identificados como integrações externas. Gerar um pedido não instala essas integrações. |

No relato inicial apareceu “HMNite”. Não foi criada uma skill com esse nome por suposição. hm-init permanece identificada como inicialização e decisões técnicas. Conteúdo e copy ficam explicitamente com o Designer de Produto.

## Correções e dados

Corrigida a perda de arquivos de skills importadas após recarregar a página. Os recursos passam a ficar no IndexedDB e são restaurados junto da configuração correspondente. Os metadados importados também deixam de ser substituídos pelos padrões do catálogo na abertura. Uma falha no armazenamento é comunicada para permitir reimportação ou cópia.

O JSON portátil continua na versão 2. Os novos modelos usam o mesmo contrato de agentes, etapas e conexões. Quando adicionados ao workspace, são exportados pelos quatro adaptadores existentes. Briefings por rodada ficam separados da equipe reutilizável, no navegador.

A origem do navegador inclui endereço e porta. Dados locais de uma aplicação não aparecem automaticamente na outra. Nenhum dado pessoal salvo no navegador da aplicação anterior foi migrado ou apagado. A pasta original foi apenas lida.

## Verificação

- npm run check passou, incluindo o novo módulo de preparação e modelos.
- Bundle completo validado com os cinco caminhos disponíveis.
- Geração de instruções verificada nas combinações dos cinco caminhos, três modos e quatro destinos.
- Adaptadores Codex, Claude Code, Antigravity e Markdown genérico verificados com skills completas, incluindo SKILL.md e CATALOG.md do break-ui.
- No Chrome com perfil temporário, foram verificadas geração de instruções, adição de modelo, recuperação após reload de uma skill customizada associada e exportação.
- Tela de 390 pixels verificada sem transbordamento horizontal e sem exceções JavaScript durante esse percurso.

A comparação da aplicação anterior foi feita pelo código e pela documentação local. Os pedidos gerados não foram executados por modelos, e nenhuma edição de Figma, publicação ou chamada externa de IA foi realizada.

## Fontes locais consultadas

- Workflow - Agentic/README.md
- Workflow - Agentic/src/templates.js
- Workflow - Agentic/src/agentLibrary.js
- Workflow - Agentic/src/deliverables.js
- Agents - Flow/packages/core/src/workflow.mjs
- Agents - Flow/apps/studio/public/app.mjs

O comportamento da aplicação atual foi comparado também com o cotidiano descrito nesta conversa.
