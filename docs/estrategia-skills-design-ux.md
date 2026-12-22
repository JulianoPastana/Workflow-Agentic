# Estratégia de skills de design e UX

**Status:** em execução; critérios de aceite em acompanhamento

**Escopo:** biblioteca e roteamento de skills usados pelo Codex e pelos workflows do That's Flow Agents
**Objetivo:** incorporar conhecimento novo sem duplicar regras, diluir o design system local ou carregar todas as skills em toda tarefa.

## Decisão proposta

Manter skills especializadas e independentes. Usar o `AGENTS.md` do projeto como contrato local e índice de roteamento: ele define precedência, obrigações recorrentes e quando consultar cada skill. Evitar uma skill monolítica que copie o conteúdo das outras.

As skills recomendadas para o conjunto de produto UI são:

| Skill | Papel proposto | Quando usar | Estado recomendado |
| --- | --- | --- | --- |
| `emil-design-eng` | Craft de interface, componentes, feedback e motion | Toda tarefa de design/UX/UI, conforme regra atual do projeto | Manter obrigatória; não copiar para outras skills |
| `impeccable` | Workflow amplo de concepção, refinamento e auditoria de UI | Nova superfície, redesign, crítica, polimento ou tarefa explicitamente compatível com um comando da skill | Adicionar como skill especializada; chamar sob demanda e respeitar o system design local |
| `senior-eye` | Revisão de padrões visuais genéricos associados a resultados de IA | Revisão final de uma landing page ou dashboard renderizados | Adicionar como etapa opcional de revisão, sem autoridade para reescrever código |
| `break-ui` | Stress test visual com dados plausíveis de borda | O usuário pede para quebrar/testar estados extremos de uma tela ou componente | Manter como única skill de worst-case; não instalar a skill `break` da coleção Jakub em paralelo |
| `apple-design` | Gestos, manipulação direta, springs e materiais | Drag, swipe, sheets, momentum, transições interrompíveis ou translucidez | Manter opcional; consultar junto de Emil apenas quando a tarefa envolver esses tópicos |
| `better-interface` (Jakub Krehel) | Revisão transversal de uma interface | Segunda opinião abrangente em auditoria solicitada | Avaliar antes de adotar; sobrepõe-se a `impeccable` e às regras locais |
| `better-accessibility`, `better-layout`, `better-typography`, `better-colors`, `better-writing`, `better-ui` | Referências por disciplina | Só quando existir uma lacuna específica que as skills atuais não cubram | Não instalar todas inicialmente; escolher sob demanda |
| `hyperframes` e `gsap` | Composição de vídeo HTML e animação dentro do HyperFrames | Vídeo, motion graphics, legendas e cenas de vídeo | Separar do roteamento de UI de produto |
| `hairline` | Dependência de ilustrações isométricas reativas ao ponteiro | Uma tela pede uma ilustração desse tipo e a dependência cabe no produto | Não tratar como skill nem instalar globalmente por padrão |
| `icm-architect` | Arquitetura de pastas/contexto para agentes | Projeto de organização de workspace ou pipeline documental | Fora do conjunto de design UI |
| `blender-product-fidelity` | Reconstrução e validação de produtos 3D no Blender | Tarefa explícita de Blender com referências de produto | Fora do conjunto de design UI |

## Precedência de instruções

Aplicar nesta ordem, da maior para a menor prioridade:

1. Pedido e restrições explícitas do usuário.
2. Regras do projeto em `AGENTS.md`: componentes shadcn/ui, tokens de `src/theme.css`, Instrument, paleta, fluxo, acessibilidade e formato de entrega.
3. Regras específicas da skill selecionada para a tarefa.
4. Preferências ou exemplos genéricos da skill.

Em conflito, preservar a regra de maior prioridade. Não mudar tokens, tipografia, componentes, conteúdo factual ou identidade do produto só porque uma skill externa sugere outra direção. Registrar conflito relevante no relatório da tarefa.

## Roteamento sugerido

| Pedido ou trabalho | Skills a consultar |
| --- | --- |
| Criar UI a partir de briefing, sem Figma | `emil-design-eng` + `impeccable` (playbook de nova superfície); seguir tokens e padrões locais |
| Refinar componente existente | `emil-design-eng` + orientação de `impeccable` apropriada ao pedido; preservar escopo e comportamento |
| Auditar landing page/dashboard por “AI slop” | `emil-design-eng` + `senior-eye`; relatar antes de aplicar mudanças se a tarefa for apenas análise |
| Stress test de dados/estados | `emil-design-eng` + `break-ui` |
| Gesture, drag, sheet ou spring | `emil-design-eng` + `apple-design`; incluir reduced motion e contexto de uso |
| Animação em composição de vídeo | `hyperframes`; consultar `gsap` para detalhes de tweens/timelines |
| Ícone/ilustração isométrica reativa | Avaliar `hairline` como dependência da tela, respeitando acessibilidade, performance e identidade |
| Workspace, agentes e arquivos de contexto | `icm-architect` |
| Modelagem de produto no Blender | `blender-product-fidelity` |

Não chamar todas as skills listadas numa tarefa. Usar a menor combinação que cubra o pedido e as regras locais.

## Critérios de adoção de uma skill nova

Antes de adicionar uma skill à biblioteca:

1. Identificar o trabalho concreto que ela melhora.
2. Verificar se é uma skill, uma ferramenta, uma dependência de runtime ou uma referência de processo.
3. Ler o `SKILL.md` e os arquivos referenciados que forem necessários; identificar requisitos, comandos, permissões, assets e dependências.
4. Comparar gatilhos, escopo e regras com skills locais para detectar duplicação e conflito.
5. Confirmar licença e origem quando a skill for copiada ou adaptada. Preservar avisos e atribuição exigidos.
6. Testar o roteamento com um exemplo representativo; registrar o que deve ser carregado e o que deve ficar de fora.
7. Adicionar ao índice somente depois de decidir nome local, descrição, gatilho e relação com as regras do projeto.

Preferir copiar skills para `.agents/skills/<nome>/` somente quando precisarem fazer parte da biblioteca versionada do projeto. Para skills externas com arquivos auxiliares, manter a pasta completa e verificar referências a scripts, assets e instalações. Não substituir uma skill existente sem comparar a versão e preservar alterações locais.

## Cenários de aceite (quase BDD)

### Cenário 1 — Nova tela sem referência de Figma

**Dado** um pedido de construir uma tela de produto a partir de briefing textual  
**E** o projeto tem tokens, tipografia e componentes existentes  
**Quando** o agente planejar e implementar a interface  
**Então** ele consulta `emil-design-eng` e o playbook de nova superfície de `impeccable`  
**E** usa os tokens, componentes e identidade locais como restrições  
**E** registra decisões de hierarquia e comportamento sem inventar conteúdo factual.

### Cenário 2 — Análise visual sem autorização para editar

**Dado** um pedido de crítica ou auditoria sem pedido de implementação  
**Quando** o agente avaliar a interface  
**Então** ele entrega recomendações antes de editar  
**E** distingue problemas observados, inferências e itens não verificados  
**E** apresenta a tabela em português exigida pelo projeto.

### Cenário 3 — Revisão anti-slop

**Dado** uma landing page ou dashboard que pode ser renderizado  
**Quando** o usuário pedir uma revisão por padrões genéricos de IA  
**Então** o agente usa `senior-eye` se o ambiente cumprir seus requisitos  
**E** informa se a inspeção foi visual ou baseada apenas no código  
**E** trata achados como recomendações a comparar com a identidade local  
**E** não aplica mudanças sem autorização compatível com o pedido.

### Cenário 4 — Dados extremos

**Dado** um pedido para encontrar estados de borda numa tela  
**Quando** for necessário montar fixtures worst-case  
**Então** o agente usa `break-ui`  
**E** escolhe dados plausíveis ou respaldados pelo schema  
**E** mantém a fixture/toggle de desenvolvimento conforme a skill  
**E** não adiciona também a skill `break` da coleção Jakub.

### Cenário 5 — Gestos e movimento

**Dado** uma tarefa com drag, swipe, sheet ou spring  
**Quando** o agente projetar o comportamento  
**Então** combina os princípios de craft de Emil com `apple-design`  
**E** justifica movimento pela função e frequência  
**E** considera interrupção, teclado, toque e reduced motion  
**E** não aplica recomendações de motion de vídeo como padrão de UI.

### Cenário 6 — Seleção de skill nova

**Dado** uma skill externa proposta para inclusão  
**Quando** ela cobrir quase o mesmo propósito de uma skill existente  
**Então** a decisão compara cobertura, conflitos e manutenção  
**E** escolhe uma skill principal por tarefa ou define claramente a complementaridade  
**E** não mantém duas skills com gatilhos idênticos sem um motivo documentado.

### Cenário 7 — Ferramenta ou dependência confundida com skill

**Dado** um pacote como `hairline` ou uma ferramenta como Blender/HyperFrames  
**Quando** alguém propuser adicioná-lo à biblioteca geral de skills  
**Então** o catálogo registra seu tipo correto e o contexto de uso  
**E** dependências de produto só são instaladas quando uma tarefa ou decisão de produto justificar.

### Cenário 8 — Entrega de interface

**Dado** uma interface criada ou revisada pelo workflow  
**Quando** o agente reportar a entrega  
**Então** apresenta uma linha por mudança na tabela Antes/Depois/Por quê em português  
**E** separa alterações implementadas de propostas  
**E** indica o que foi realmente verificado e os limites da verificação.

## Plano de execução em etapas

### Etapa A — Catálogo e regras

- Criar/atualizar o índice de skills no `AGENTS.md` ou apontar para este documento, mantendo o `AGENTS.md` curto e operacional.
- Definir quais skills serão locais/versionadas e quais são ferramentas opcionais.
- Adicionar roteamento e precedência sem copiar o texto das skills.

**Aceite:** uma pessoa consegue escolher skills para as tarefas listadas acima sem ler todas as skills; nenhuma regra local perde prioridade.

### Etapa B — Instalação seletiva

- Adicionar `senior-eye` e `impeccable` se aprovadas, preservando a estrutura necessária e registrando origem/licença.
- Não adicionar `break` da coleção Jakub porque `break-ui` já cobre esse papel.
- Não instalar `hairline` como dependência do produto sem uma tela que a use.
- Deixar HyperFrames, ICM e Blender em categorias/workflows separados.

**Aceite:** skills disponíveis têm nome, descrição, arquivos auxiliares íntegros e instrução local de quando acioná-las.

### Etapa C — Piloto de workflow sem Figma

Executar manualmente um piloto com: briefing → proposta/critério de aceite → implementação → inspeção visual → revisão de edge cases quando pertinente. `senior-eye` é uma revisão opcional focada em slop; não substitui QA funcional nem auditoria de acessibilidade.

**Aceite:** registrar quais skills foram úteis, quais regras entraram em conflito, o que precisou ser verificado no navegador e quais orientações devem ser ajustadas.

### Etapa D — Atualização dos agentes e workflows

- Vincular apenas skills recorrentes aos agentes; manter as específicas selecionáveis por etapa.
- Ajustar os workflows do That's Flow Agents para briefings sem Figma sem tornar toda skill obrigatória em toda execução.
- Não executar instalação global nem editar workflows remotos sem a solicitação correspondente.

**Aceite:** um workflow de briefing textual seleciona o conjunto mínimo de skills e preserva as regras do projeto de destino.

## Métricas qualitativas do piloto

Registrar após cada execução:

- Skills selecionadas e motivo.
- Achados novos que não seriam cobertos pelas instruções existentes.
- Recomendações irrelevantes ou conflitantes com o design system.
- Verificações efetivamente feitas (render, viewport, teclado, dados de borda) e não feitas.
- Se o workflow melhorou a entrega sem aumentar o esforço de revisão de forma desproporcional.

Não contar número de skills como medida de inteligência. O sinal de sucesso é melhor decisão e cobertura com roteamento claro.

## Limites e decisões ainda abertas

- A adoção de `impeccable` como skill local ou como referência opcional ainda precisa ser decidida.
- `better-interface` deve ser comparada com `impeccable` antes de ativar ambas no mesmo workflow.
- A compatibilidade de `senior-eye` depende do Node e de Chrome/Chromium acessíveis no ambiente de execução.
- Não instalar ou executar comandos externos automaticamente como parte desta proposta.

## Registro de execução e BDD

Este BDD é o contrato de aceite para organizar a biblioteca e os workflows do That's Flow Agents. Não é uma skill a ser anexada a todas as etapas. Cada cenário deve ser marcado como concluído apenas após conferir a configuração visível no aplicativo ou a execução real do workflow.

| Cenário | Estado | Evidência atual / pendência |
| --- | --- | --- |
| 1 — Nova tela sem referência de Figma | Executado na cópia; handoff smoke testado | Execução isolada registrada em `Teste - Agents Flow/resultados/implementar-a-partir-de-um-briefing/execucao-01/`. Product Designer + `impeccable` orientaram os critérios. |
| 2 — Análise visual sem autorização para editar | Executado como relatório | Etapa visual registrou evidências observadas e limites sem editar código durante a revisão. Não equivale a uma nova execução integral via Codex. |
| 3 — Revisão anti-slop | Executado como revisão visual | Etapa 6 revisou a interface e registrou padrão mobile corrigido. A resposta do subagente `product-designer` foi comprovada em probe separado; isso não prova aplicação de `senior-eye` numa execução integral do agente UI. |
| 4 — Dados extremos | Executado em QA | Testes cobriram lista vazia, 0/1/vários vínculos e dado ausente; `break-ui` aparece na configuração portátil, mas sua aplicação não foi isolada por evento de host na execução completa. |
| 5 — Gestos e movimento | Não aplicável ao filtro validado | O escopo não introduziu gesto nem motion. `apple-design` só se aplica quando esses comportamentos fazem parte da tarefa. |
| 6 — Seleção de skill nova | Concluído como decisão | Skills da coleção Jakub não foram instaladas. `break-ui` permanece a única skill de worst-case. |
| 7 — Ferramenta ou dependência confundida com skill | Concluído como decisão | `hairline` permanece dependência opcional; ICM e Blender não entram no fluxo comum de UI; HyperFrames/GSAP ficam separados. |
| 8 — Entrega de interface | Seis etapas concluídas na cópia; execução integral via Codex pendente | A tentativa de repetir todas as etapas via Codex não abriu os arquivos devido à indisponibilidade do serviço de terminal do workspace. Handoffs `product-designer`, `software-engineer` e `qa-engineer` foram confirmados em probes individuais, não numa rodada funcional única. |

### Piloto de instalação

O workflow foi preparado e salvo no navegador. A tentativa de vincular esta raiz foi cancelada no seletor de diretórios; por isso ele não foi instalado nesta pasta. Uma cópia isolada em `Teste - Agents Flow` recebeu e executou a skill, com relatórios em `execucao-01/`; consulte também o resultado da última tentativa Codex em `execucao-02/validacao-final.md`. Para instalar nesta raiz, use o app ou o download manual de `SKILL.md`.

### Walk test ICM (revisão limitada)

- A entrada do repo aponta para regras locais e para uso de skills; o documento atual registra papéis, roteamento, cenários, status e próximos gates.
- Os arquivos portáteis têm um arquivo principal por skill, sem links relativos quebrados por dependências não importadas; os limites dos resumos estão escritos dentro deles.
- O workflow configurado tem uma sequência compreensível e termina em verificação/revisão, mas ainda precisa da instalação no projeto e da execução para provar que entradas, outputs e checks se conectam na prática.
- Não foi feita migração de diretórios nem criada uma árvore ICM completa: a skill recomenda não estruturar além do que o processo recorrente justifica.

### Decisão sobre Jakub Krehel

Não instalar o pacote completo agora. A biblioteca já cobre os papéis essenciais com `impeccable`, `senior-eye` e `break-ui`. Se uma lacuna aparecer no piloto, avaliar uma skill pontual da coleção. Em particular, não instalar `break`, pois duplicaria `break-ui`; `better-interface` só deve entrar se uma revisão real mostrar que falta uma auditoria abrangente que `impeccable` não cubra.

### Validação ICM

Use `icm-architect` como revisão estrutural desta documentação e do mapa de roteamento, não como auditor visual da interface nem como substituto dos cenários BDD. A estrutura atual tem um documento detalhado e o `AGENTS.md` como entrada operacional. Se o documento crescer ou o fluxo se tornar repetido por etapas com artefatos, dividir em contratos de etapa só quando isso reduzir ambiguidade; não criar uma árvore ICM especulativa agora.
