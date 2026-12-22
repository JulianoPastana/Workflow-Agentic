# Piloto: workflow de implementação a partir de briefing sem Figma

**Status:** execução realizada em cópia isolada; handoffs de agentes confirmados em probes separados; execução integral via Codex bloqueada por indisponibilidade do serviço de terminal do workspace<br>
**Workflow no That's Flow Agents:** `Implementar a partir de um briefing`<br>
**Comando:** `$implementar-a-partir-de-um-briefing`<br>
**Projeto piloto sugerido:** That's Flow Agents neste workspace<br>
**Propósito:** verificar se o workflow roteia contexto, agentes e skills conforme esperado e produz uma entrega revisável.

## Resultado atual

- As seis etapas foram executadas e documentadas na cópia isolada `Teste - Agents Flow`, em `resultados/implementar-a-partir-de-um-briefing/execucao-01/etapa-1.md` a `etapa-6.md`.
- O workflow compilado e os checks locais passaram na cópia; os detalhes e limites estão nos relatórios dessa execução.
- Handoffs Codex para `product-designer`, `software-engineer` e `qa-engineer` foram confirmados individualmente, com eventos de subagente e respostas observáveis (`etapa-9.md`). Isso comprova os IDs, não o uso de cada skill numa execução integral por etapa.
- Uma tentativa posterior de executar todas as etapas por `codex exec` não conseguiu abrir os arquivos porque o serviço de terminal do workspace falhou. O registro está em `execucao-02/validacao-final.md`.
- A execução isolada não instalou o workflow nesta raiz principal. O estado atual desta pasta não deve ser inferido a partir da cópia de teste.

## Estado conhecido antes do piloto

- O workflow de seis etapas foi salvo no navegador do That's Flow Agents.
- A etapa 1 usa Product Designer e `impeccable`.
- A implementação usa Engenheiro de Software e `hm-engineer`.
- As etapas de validação usam QA de Produto, com `HM QA` e `break-ui` vinculadas.
- A revisão visual final usa Designer UI, com `Senior eye`, `Apple design` e `Revisão Figma` disponíveis. A etapa orienta `senior-eye` a reportar e não editar; `apple-design` só se aplica quando houver gesture/motion relevante.
- **Baseline antes do piloto:** o workflow não estava instalado nesta pasta. A vinculação pelo seletor do navegador foi cancelada.
- **Atualização:** o workflow foi executado na cópia isolada indicada acima; a instalação nesta raiz principal ainda depende da ação no app ou da instalação manual.

## Pré-requisitos

1. Abrir o That's Flow Agents e confirmar que `Implementar a partir de um briefing` aparece em **Meus workflows**.
2. Na tela do workflow, baixar o `SKILL.md` ou vincular a pasta do projeto e instalar. Para instalação manual, criar:

   ```text
   <raiz-do-projeto>/.agents/skills/implementar-a-partir-de-um-briefing/SKILL.md
   ```

3. Confirmar que a instalação não substituiu uma skill existente com conteúdo divergente.
4. Abrir o Codex na raiz do projeto. Executar o comando indicado pelo Flow Agents:

   ```text
   $implementar-a-partir-de-um-briefing
   ```

5. Para um piloto seguro, usar uma mudança pequena e reversível, com escopo que possa ser revisado em diff. Não escolher trabalho que exija deploy, publicação ou alterações de produção.

## Briefing de teste

Usar este briefing num protótipo ou área de teste claramente identificada:

> Em uma tela de lista de itens de exemplo, permita filtrar os itens pelo status e limpar o filtro. Não há Figma; siga a identidade e os componentes já existentes no projeto. Inclua estados sem resultados, loading e erro de leitura. Preserve o conteúdo atual e não altere dados reais. Antes de implementar, registre critérios de aceite. Depois implemente, valide o comportamento e faça uma revisão visual. Não publique nem faça deploy.

Se o projeto não tiver uma lista adequada para esse exercício, escolha um componente de demonstração já existente e substitua o escopo do briefing por uma interação equivalente, sem introduzir persistência ou dados de produção. Anote a substituição no resultado do piloto.

## Execução por etapa

### Etapa 1 — Definir o comportamento esperado

**Agente esperado:** Product Designer<br>
**Skill principal esperada:** `impeccable`

Registrar:

- usuário e tarefa;
- fluxo principal e estados;
- critérios de aceite observáveis;
- dados e contexto necessários;
- dúvidas, hipóteses e itens fora de escopo.

**Gate:** não iniciar implementação sem critérios de aceite claros. Confirmar que o agente não inventou fatos nem ignorou regras do projeto.

### Etapa 2 — Implementar a funcionalidade

**Agente esperado:** Engenheiro de Software<br>
**Skill esperada:** `hm-engineer`

Implementar o escopo autorizado, usando componentes, tokens, tipografia e convenções locais. Manter a mudança pequena e não executar deploy.

**Gate:** conferir diff e se a implementação cobre cada critério. Se o escopo mudou, registrar por quê.

### Etapa 3 — Validar contra o briefing

**Agente esperado:** QA de Produto<br>
**Skills esperadas:** `HM QA` e `break-ui`

Percorrer critérios e testar dados/estados extremos plausíveis: filtro sem correspondência, zero/um item, rótulo comprido, valor ausente e erro de leitura quando aplicável. Registrar passos de reprodução e evidências. Se `break-ui` disser que deve parar após relatar e propor correções, respeitar isso nesta etapa.

**Gate:** separar aprovado, falha reproduzível e não verificado. Não aceitar “funciona” sem evidência da execução.

### Etapa 4 — Corrigir falhas confirmadas

**Agente esperado:** Engenheiro de Software<br>
**Skill esperada:** `hm-engineer`

Corrigir apenas falhas confirmadas e autorizadas no escopo. Rever o diff e manter rastreio entre finding e correção. Se um achado exigir decisão de produto, não adivinhar a decisão.

### Etapa 5 — Concluir a verificação

**Agente esperado:** QA de Produto<br>
**Skills esperadas:** `HM QA` e `break-ui`

Repetir os critérios e estados que falharam, além do fluxo principal. Confirmar que as correções não regrediram estados antes aprovados. Declarar testes/inspeções não executados.

**Gate:** QA informa o estado técnico e pendências; aprovação de produto continua sendo do Owner.

### Etapa 6 — Revisar visualmente a interface

**Agente esperado:** Designer UI<br>
**Skills esperadas:** `Senior eye`, `Apple design` e `Revisão Figma` disponíveis; usar `apple-design` somente se a tarefa tiver gesto/motion pertinente.

Inspecionar a página renderizada em desktop e mobile. `senior-eye` deve relatar apenas padrões cobertos por sua skill, citar evidência e não alterar o código. Verificar coerência com a identidade local e registrar o método de inspeção.

**Gate:** o relatório separa observações do render, inferências de código e itens não verificados. Não declarar execução de scripts originais da versão completa se não foram executados.

## Evidências a salvar

Guardar em `resultados/piloto-workflow-briefing-sem-figma/` (ou na pasta de resultados criada pelo Flow Agents):

1. briefing usado;
2. critérios de aceite da etapa 1;
3. diff final ou referência ao commit local;
4. relatório QA inicial e QA final;
5. relatório visual da etapa 6;
6. notas de qualquer alteração de sequência, skill ausente ou orientação conflitante;
7. registro do que não foi verificado.

Não guardar credenciais, dados pessoais ou conteúdo de produção nas evidências.

## Critérios de aprovação do piloto

Marcar o piloto como **passou** apenas se todos forem verdadeiros:

- [ ] O workflow foi instalado e invocado pelo comando esperado.
- [ ] As seis etapas apareceram e foram executadas na ordem esperada.
- [ ] Os agentes e skills observados correspondem à configuração acima.
- [ ] A etapa de planejamento produziu critérios verificáveis antes do código.
- [ ] A etapa `break-ui` reportou casos plausíveis e não editou antes do pedido de correção.
- [ ] As correções rastreiam findings confirmados e não ultrapassam o briefing.
- [ ] QA final informa evidências, regressões e itens não verificados.
- [ ] A revisão visual foi baseada no render quando possível e não editou código.
- [ ] Regras locais de UI foram preservadas.
- [ ] Não houve publicação ou deploy.

Se um item falhar, marcar **falhou** ou **bloqueado**, registrar a causa e atualizar o BDD antes de declarar o MVP pronto.

## Registro do resultado

Preencher ao final:

```text
Data:
Projeto/pasta:
Workflow instalado: sim/não
Comando acionado:
Etapas/agentes observados:
Skills observadas por etapa:
Critérios de aceite cumpridos: __ / __
Findings de QA:
Findings visuais:
Itens não verificados:
Problemas de roteamento/contexto:
Resultado: passou / falhou / bloqueado
Próxima decisão:
```

## Relação com o BDD e ICM

Este roteiro instancia os cenários do BDD em `docs/estrategia-skills-design-ux.md` para uma execução. O resultado do piloto deve ser refletido naquele documento. `icm-architect` serve para revisar se os caminhos, instruções, entradas e saídas estão legíveis e resolvem a caminhada a frio; não substitui a execução do workflow, QA nem revisão visual.
