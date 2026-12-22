# That's Flow Agents

Aplicação publicada em produção na Vercel (a partir da branch `main`): **https://thats-flow-agents.vercel.app/**.

## O que é o MVP

That's Flow Agents é um estúdio pessoal para organizar instruções de **Skills**, papéis de **Agentes** e **Personas**, e montar **Workflows** com etapas, dependências e entregas. O MVP prepara os arquivos e o acionador para um host de IA trabalhar numa pasta de projeto.

O fluxo é: **montar o workflow → escolher/vincular a pasta → instalar a skill → abrir a pasta no host → executar o acionador → revisar as entregas**. A aplicação guarda e distribui as instruções; quem executa as etapas e edita arquivos é o host (Codex, ou outro compatível). O CLI também prepara o acionador, mas não executa modelos por conta própria. Handoffs para agentes separados dependem de o host suportar delegação e de os agentes estarem configurados no projeto. Codex é o host documentado para o MVP; probes separados confirmaram handoffs para os agentes configurados, enquanto a execução integral de todas as etapas no runtime continua dependente do acesso do host ao workspace.

### Usar o Flow Agents em cinco passos

1. Abra **Workflows**, escolha um dos sete modelos ou crie um workflow, e revise as etapas, agentes, skills e entregas.
2. Informe o briefing e selecione ou vincule a pasta de destino. Em **Projetos**, confirme também quais workflows serão instalados.
3. Instale o workflow. O arquivo fica em `.agents/skills/<slug>/SKILL.md`; revise o destino e o conteúdo antes de seguir.
4. Abra essa pasta no Codex. Use **Instalar e copiar comando** no app ou, se o CLI estiver disponível, rode `flow-agents run <slug> "Seu briefing"` dentro da pasta. Cole o acionador no host. O host precisa de acesso à pasta e, para handoffs separados, suporte a subagentes e as definições em `.codex/agents/`.
5. Acompanhe as perguntas do host, aprove mudanças quando necessário e revise os relatórios em `resultados/<slug>/`. Em execuções posteriores, os relatórios usam uma pasta `execucao-NN` para preservar os anteriores.

Para uma análise sem escrita de código, configure a entrega como **Relatório ou avaliação** e use **Copiar instruções**. Para implementação, escolha uma entrega de código e confira o escopo antes de autorizar a execução. O Supabase guarda a biblioteca pessoal sincronizada; o workflow e os arquivos do projeto continuam sendo executados e revisados na pasta escolhida.

Para rodar localmente, na primeira vez ou após atualizar as dependências, execute `npm.cmd ci` na pasta do projeto. Para conectar ao seu cofre pessoal no Supabase em uma nova máquina, copie `.env.example` para `.env.local` (ignorado pelo Git) e informe `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`). No Windows, inicie com `npm.cmd run dev:local` e abra http://localhost:4173. O projeto foi testado com Node.js 24. Em outros sistemas, use `npm` no lugar de `npm.cmd`.

Se já usa outra porta local, mantenha o endereço original para acessar os dados salvos naquela origem. Por exemplo, para a porta 5174, use `npm.cmd run dev -- --host localhost --port 5174 --strictPort`. Portas diferentes, `localhost`, `127.0.0.1` e o domínio `https://thats-flow-agents.vercel.app` possuem armazenamentos locais (`localStorage` e `IndexedDB`) separados — use o botão **Cofre** para sincronizar a biblioteca entre eles.

Se o Vite indicar outra instância em execução, abra o endereço informado. Para reiniciar após mudanças na configuração, encerre os servidores antigos do That's Flow Agents com Ctrl+C nos respectivos terminais antes de iniciar novamente. Não limpe os dados do site.

## Começar com um modelo

Abra **Workflows** e escolha a entrega. Use o modelo diretamente ou personalize uma cópia no canvas. Os mesmos modelos servem para diferentes projetos. Em **Meus workflows**, retome, edite ou exclua os fluxos salvos. A exclusão remove os registros locais de instalação do That's Flow Agents, preserva arquivos já instalados nas pastas dos projetos e pede confirmação.

| Modelo | O que levar ao Codex | Resultado esperado |
| --- | --- | --- |
| Estruturar um produto | Ideia, notas ou documento | O Product Designer pergunta sobre lacunas e organiza o briefing. As personas ajudam a levantar hipóteses. |
| Montar orçamento | Pedido do cliente, prazo e valores disponíveis | Escopo, esforço, premissas e estimativa. Se faltarem valores, complete os dados antes de fechar o preço. |
| Validar layout | Frame ou capturas e a tarefa do usuário | Relatório priorizado com avaliação heurística, revisão visual e acessibilidade. Uma captura deixa pendentes verificações como a navegação por teclado. |
| Criar layout no Figma | Briefing e referências | Telas e estados para revisão. |
| Ajustar no Figma | Frame de destino e mudanças aprovadas | Ajustes delimitados e registro das decisões. |
| Implementar a partir do Figma | Design, escopo e pasta de destino | Implementação com critérios de aceite, QA e correções. Para iniciar uma base nova, indique projeto novo e disponibilize `hm-init` ao Codex. |
| Implementar a partir de um briefing | Pedido em texto e pasta de destino. Documentos e nomes de skills são opcionais. | O Product Designer define critérios de aceite. Engenharia usa `hm-engineer` e as skills disponíveis no projeto. QA verifica os critérios com `hm-qa`, encaminha falhas para correção e revisa o resultado. |

Para passar de **Estruturar um produto** para código, abra **Continuar em outro modelo → Implementar pelo briefing**. Cole no formulário o briefing final produzido no Codex. O pedido pode ser inteiramente textual. Se a pasta for de um projeto novo, marque **Projeto novo** e disponibilize `hm-init` ao Codex.

Na primeira instalação de um modelo, o That's Flow Agents salva o workflow e os recursos necessários na biblioteca para manter o vínculo com o projeto. Instalações com conteúdo idêntico reutilizam a versão salva. Personalizar cria uma cópia editável. Preparar ou copiar instruções por si só não cria um workflow salvo.

### Preparar o trabalho

1. Informe o briefing e as referências. Por exemplo, em **Validar layout**, descreva “Quero saber se uma pessoa consegue finalizar a compra pelo celular” e cole o link do frame. Anexe capturas e documentos diretamente na conversa do Codex.
2. Confira as etapas e quais alterações o fluxo prevê. Para instalar, selecione um projeto ou vincule sua pasta ali mesmo. Confira o destino sugerido antes de usar **Instalar e copiar comando**. Em trabalhos sem auditoria ou edição de código, escolha **Sem instalação** e use **Copiar instruções** para receber os registros na conversa do Codex. Se ainda não houver pastas vinculadas, essa opção já aparece por padrão.
3. Cole o conteúdo no Codex aberto na pasta de trabalho. Em **Comando e instalação manual**, você pode baixar a skill ou copiar o comando novamente. O formulário mantém o briefing até ser fechado.
4. Responda às perguntas e aprove as mudanças na conversa do Codex. Alterar frames exige acesso de edição no Figma. O executor precisa de permissão de gravação para registrar as entregas locais em `resultados/<slug>/`, inclusive ao receber instruções por cópia.

Ao continuar em outro modelo, o That's Flow Agents mantém o briefing e as referências em seus respectivos campos. Cole também a entrega produzida pelo Codex. Por exemplo, ao passar de **Validar layout** para **Ajustar no Figma**, acrescente os itens aprovados e o frame de destino. O estúdio prepara as instruções. Acompanhe o progresso e consulte os resultados no ambiente de execução.

Abra **Etapas e entregas** para conferir o agente, a entrega, a skill prioritária (quando definida) e as skills vinculadas ao agente em cada etapa. **Instruções da etapa** mostra os detalhes e as dependências. Nos agentes padrão, `pesquisador-ux` já traz `roteiro-de-entrevista` e `sintese-de-pesquisa`, `avaliador-ux` traz `analise-heuristica`, `designer-ui` traz `revisao-figma`, `especialista-acessibilidade` traz `revisao-acessibilidade`, `engenheiro-software` traz `hm-engineer` e `qa-produto` traz `hm-qa`. Se a etapa prioriza uma skill vinculada ao agente, o compilador inclui suas instruções uma única vez naquela etapa. Marcar **Projeto novo** acrescenta o pedido de usar `hm-init` ao comando desta execução.

## PRD e roadmap (MVP pessoal)

O **That's Flow Agents** (anteriormente *Oficina*) é um estúdio pessoal para organizar **Skills**, **Agentes**, **Personas Sintéticas** e montar **Workflows** em canvas para cada projeto, preparando a base para fluxos assistidos por IA. Consulte o [PRD geral do That's Flow Agents](docs/PRD-oficina-workflow-studio.prd) para o escopo completo e decisões de produto.

| Etapa | Foco | Estado |
| --- | --- | --- |
| **Etapa A (2.14)** | Entregáveis e modo de ação por etapa no Canvas (Relatório, Briefing/orçamento, Figma, Validar código sem editar, Construir/alterar código) + cópia rápida do acionador `$workflow` | Concluída e validada (`41/41` testes) |
| **Etapa B (3.0a)** | Cofre pessoal no Supabase (migration `20261220172355`, conta de dono único ativa com signups bloqueados, fluxo PKCE, backup idempotente em 3 fases e restauração com cópia local) | Concluída e validada em produção (`17/17` testes SQL) |
| **Etapa C** | CLI global (`flow-agents` em `bin/flow-agents.mjs`, vinculado via `npm.cmd link`) com catálogo integrado do Cofre + 7 modelos padrão, atalhos curtos e modo `--local` | Concluída e ativa no terminal |
| **Publicação Vercel** | Deploy independente em `https://thats-flow-agents.vercel.app/` conectado à branch `main`, com `vercel.json` (headers de segurança) e integração ao Cofre Supabase | Publicada e validada ([relatório](docs/validacao-vercel-supabase.md)) |
| **Etapa D (3.1)** | Soluções com IA via Supabase Edge Functions (chaves seguras no servidor para criar/refinar skills e apoiar fluxos com revisão humana) | Próxima etapa |

## Dados locais e Cofre pessoal (Supabase)

A migração para UUIDs e datas em UTC ocorre na primeira abertura da versão atual em cada origem. As chaves internas do `localStorage` (`oficina-v3` e `oficina-v3-backup`) e do `IndexedDB` (`oficina-projects`) foram mantidas inalteradas na mudança de nome para preservar todos os dados já salvos no navegador. Consulte [migração local, recuperação e contrato de dados do Supabase](docs/migracao-local-v3.md) e [configuração da Fase 3.0](docs/supabase-fase-3.0.md).

Nenhum dado é enviado automaticamente: a biblioteca opera localmente por padrão e você pode abrir o botão **Cofre** no topo do That's Flow Agents para baixar um backup `.json` local (`flow-agents-backup-AAAA-MM-DD.json`) ou entrar na sua conta única de proprietário no Supabase (código/link OTP com PKCE ou e-mail e senha, com novos cadastros desativados no servidor) para **Salvar na nuvem** e **Restaurar da nuvem**. Antes de qualquer envio ou restauração, o aplicativo grava uma cópia local automática em `oficina-v3-backup`.

## Acionador rápido via CLI (`flow-agents`)

O binário `flow-agents` (`bin/flow-agents.mjs`) fica disponível globalmente em qualquer terminal após rodar `npm.cmd link` uma vez na pasta do That's Flow Agents (ou localmente via `npm.cmd run flow-agents -- <comando>`).

- **`flow-agents` (CLI):** autentica no seu Cofre do Supabase, lista e instala workflows ou modelos em `.agents/skills/<slug>/SKILL.md` e copia o comando `$<slug> <briefing>` pronto para a área de transferência (`Ctrl+V`).
- **Agente de código (Codex, Antigravity, Claude Code):** é onde você cola o comando copiado para executar as etapas, editar arquivos autorizados e gravar os relatórios em `resultados/<slug>/`.

### Passo a passo para iniciar ou trabalhar em qualquer pasta pelo terminal

1. **Autenticar uma única vez na máquina** *(opcional para uso offline com `--local`)*:
   ```powershell
   flow-agents login
   ```
   A sessão fica salva em `~/.flow-agents/session.json` (com leitura compatível de `~/.oficina/session.json`), fora de qualquer repositório Git.
2. **Criar (ou abrir) a pasta do projeto:**
   ```powershell
   mkdir meu-novo-projeto
   cd meu-novo-projeto
   ```
3. **Listar o catálogo disponível e instalar o workflow ou modelo desejado:**
   ```powershell
   flow-agents pull
   flow-agents pull codigo-briefing
   ```
4. **Gerar e copiar o acionador com o seu briefing para o `Ctrl+V`** *(aceita tanto o slug completo quanto o atalho curto)*:
   ```powershell
   flow-agents codigo-briefing "Projeto novo. Use hm-init. Quero criar..."
   ```
5. **Executar no agente de IA:** abra o Codex ou Antigravity nessa mesma pasta e cole (`Ctrl+V`).

### Atalhos curtos dos 7 modelos padrão no CLI

| Atalho curto | Destino instalado (`.agents/skills/<slug>/SKILL.md`) | Uso principal |
| --- | --- | --- |
| `produto` | `$estruturar-um-produto` | Descobrir problema, explorar perfis e fechar briefing |
| `orcamento` | `$montar-orcamento` | Delimitar escopo, estimar esforço por fase e redigir proposta |
| `validar` | `$validar-layout` | Auditoria encadeada de UX, UI, acessibilidade e priorização |
| `criar` | `$criar-layout-no-figma` | Definir telas/estados, criar frames no Figma e revisar |
| `ajustar` | `$ajustar-no-figma` | Conferir itens aprovados, aplicar ajustes no Figma e revisar |
| `codigo` | `$implementar-a-partir-do-figma` | Critérios de aceite, implementação em código, QA e correções |
| `codigo-briefing` | `$implementar-a-partir-de-um-briefing` | Critérios, implementação a partir de briefing textual, QA e correções |

### Referência de comandos do `flow-agents`

- `flow-agents` (ou `flow-agents list`): lista os workflows e skills já instalados em `.agents/skills/` e `.codex/skills/` da pasta atual.
- `flow-agents login` / `flow-agents logout`: gerencia a sessão local autenticada no seu Cofre Supabase.
- `flow-agents pull [--local]`: lista seus workflows salvos em **Meus workflows** no Cofre Supabase + os **7 modelos padrão**.
- `flow-agents pull <slug|atalho> [--local] [--force]`: instala `.agents/skills/<slug>/SKILL.md` na pasta atual (bloqueando symlinks externos e preservando edições locais divergentes, salvo com `--force`). Conectado ao Cofre, os modelos padrão herdam automaticamente os **Agentes e Skills personalizados da sua nuvem** e priorizam sua versão salva caso exista com o mesmo destino; com `--local`, opera 100% offline usando os agentes e skills padrão embutidos.
- `flow-agents run <slug|atalho> "Seu briefing"` (ou `flow-agents <slug|atalho> "Seu briefing"`): valida o workflow instalado, monta `$<slug> Seu briefing` e copia em UTF-16LE para a área de transferência do Windows.

## Componentes e biblioteca de Skills

O That's Flow Agents usa Vite, Tailwind e componentes locais do shadcn/ui em `src/components/ui`. A configuração fica em `components.json`, e as cores e estilos compartilhados em `src/theme.css`. A biblioteca, os campos do editor e os controles dos workflows usam React, preservando o canvas e a integração com pastas locais em JavaScript.

Na biblioteca, clique no título ou no card para ler a skill. Use o menu de três pontos para editar, duplicar, exportar ou excluir. Remova vínculos com workflows antes de excluir. O arquivo exportado contém os campos `name` e `description` e o corpo Markdown. Outros metadados, scripts e anexos do arquivo original não são armazenados.

## Workflows, entregáveis e revisão de design

No canvas, descreva a **Tarefa** e escolha o **Agente**. Ao selecionar o agente, a etapa herda suas skills recorrentes e sugere automaticamente a **Entrega** compatível com o papel (`Construir ou alterar código` para `engenheiro-software`, `Validar código` para `qa-produto`, `auditor-seguranca` e `engenheiro-deploy`, `Tela ou frame no Figma` para `design-engineer` e `Relatório ou avaliação` nos demais), sem sobrescrever entregas já personalizadas. Confira o resultado imediatamente no **Resumo da etapa**. Os sete modelos já trazem as tarefas e os responsáveis definidos.

Abra **Personalizar etapa** para mudar a entrega, escrever instruções, priorizar uma skill, escolher uma persona ou definir quais resultados anteriores entram na tarefa. Ao reabrir um workflow salvo, confira as escolhas que já estavam nele. Uma skill prioritária continua valendo para aquela etapa mesmo quando você muda as skills de apoio do agente.

Confira o que cada entrega permite antes de preparar o workflow para o Codex.

- **Relatório ou avaliação (.md)** *(padrão)*: grava a análise na pasta de resultados sem alterar código do projeto.
- **Briefing ou orçamento (.md)**: estrutura escopo, premissas, entregáveis, riscos ou estimativa.
- **Tela ou frame no Figma**: orienta o uso do conector/MCP do Figma quando autorizado (ou solicita link/captura) e registra links e decisões na etapa.
- **Validar código (sem editar)**: audita o repositório em modo somente leitura, proibindo alterações em arquivos de código.
- **Construir ou alterar código**: autoriza criar ou editar arquivos do projeto e documentar o que mudou na etapa.

Exemplo rápido de uso:

1. Em Workflows, crie um fluxo chamado `revisao-checkout` e informe o objetivo.
2. Nomeie a primeira etapa *Revisar interface*. Escolha `avaliador-ux` e confira se a análise heurística aparece no resumo. Para receber recomendações em texto, use **Relatório ou avaliação**.
3. Adicione *Priorizar melhorias* com `product-designer`. Em **Personalizar etapa**, confira se a segunda etapa recebe o resultado da primeira.
4. Prepare o fluxo para o Codex, informe o briefing e instale na pasta desejada. Outra opção é salvar o arquivo baixado em `.agents/skills/revisao-checkout/SKILL.md`.
5. No Codex ou agente de código aberto na pasta do projeto, cole `$revisao-checkout` seguido do seu briefing. Com o MCP do Figma autorizado, o agente pode consultar ou editar o frame; sem acesso, anexe link ou captura.
6. Confira os registros de cada etapa em `resultados/revisao-checkout/` (ou subpastas `execucao-01/`, `execucao-02/` em execuções seguintes). O That's Flow Agents prepara e instala as instruções; a execução ocorre no ambiente de IA do projeto.

Personas geram hipóteses sintéticas. Valide com pessoas reais antes de tratar essas hipóteses como evidência.

## Personas sintéticas

Em Personas, pesquise por nome, ocupação ou características. Abra um cartão para ler o perfil e conferir as etapas que o usam. O menu permite editar, duplicar, exportar ou excluir a persona. Para excluir, remova os vínculos com workflows primeiro.

Crie uma persona manualmente ou use Texto livre para preencher o contexto sem IA. Complete nome, perfil e objetivos antes de salvar. Para reutilizar uma persona, exporte e importe `PERSONA.md` (até 1 MB). O cabeçalho YAML contém `name`, `description` e o objeto opcional `profile` com valores de texto. O corpo contém os objetivos. Revise as notas de origem antes de compartilhar o arquivo.

No workflow, escolha **Usar como referência** para orientar a análise ou **Simular comportamento** para produzir respostas hipotéticas. As notas de origem ficam fora do workflow. Após editar uma persona, exporte ou instale novamente os workflows que usam o perfil.

## Projetos locais

Use Chrome ou Edge em http://localhost:4173 ou em https://thats-flow-agents.vercel.app/. O That's Flow Agents usa o seletor de pastas do navegador e guarda os vínculos (`FileSystemDirectoryHandle`) apenas no IndexedDB daquela origem. Caso apague uma pasta de teste diretamente no sistema operacional, use **Desvincular** ao lado do seletor em **Projetos** para remover o registro local do navegador. O navegador pode pedir acesso novamente ao reabrir a sessão.

1. Em Projetos, use **Importar arquivos** para escolher um ou mais `SKILL.md`. Em navegadores compatíveis, **Importar pasta de skills** procura na pasta escolhida e até três níveis abaixo dela. Você pode selecionar uma skill ou uma biblioteca como `%USERPROFILE%\.agents\skills` ou `%USERPROFILE%\.codex\skills`. Marque as skills desejadas e confirme. O aplicativo ignora nomes repetidos e arquivos acima de 1 MB. A importação copia nome, descrição e instruções. Revise referências a scripts, imagens ou outros arquivos auxiliares antes de usar.
2. Em **Agentes**, vincule as skills recorrentes aos responsáveis. Em **Workflows**, escolha os agentes de cada etapa.
3. Em Projetos → Vincular pasta, escolha a raiz do projeto de destino. Selecione o projeto e marque os workflows. A instalação cria `.agents/skills/<nome>/SKILL.md`. Revise o conteúdo antes de incluir o arquivo no Git, especialmente se houver dados de pesquisa.
4. No Codex aberto nessa pasta, invoque `$nome-do-workflow` seguido do briefing. Para atualizar, instale novamente. O aplicativo registra a última instalação e preserva arquivos divergentes editados fora dele. Desvincular ou renomear não apaga instalações anteriores.

## Agentes e skills

Em Agentes → Criar agente, escolha Manual, Texto livre ou Importar arquivo (.md de até 1 MB). Texto livre reaproveita a descrição na revisão, sem chamar IA. A seleção de skills é opcional.

Vincule ao agente os métodos que ele costuma usar em vários trabalhos. As etapas que usam esse agente recebem as skills vinculadas quando o That's Flow Agents gera as instruções, para aplicação conforme o contexto. Se uma tarefa pede um método específico, priorize a skill em **Personalizar etapa**. A skill escolhida mantém prioridade e suas instruções aparecem uma vez por etapa. Para aplicar alterações a uma instalação existente, prepare e instale o workflow novamente.

Ao revisar agentes com vínculos incompletos, abra o editor do agente e use **Adicionar skills sugeridas**. A ação apresenta as skills disponíveis ainda não vinculadas. Salve o agente para confirmar a inclusão. A restauração do Cofre preserva os vínculos gravados na nuvem, inclusive remoções feitas anteriormente. Em backups antigos, confira os agentes restaurados e complete seus vínculos conforme necessário. Ao criar um agente padrão ausente a partir de um modelo, o That's Flow Agents usa as instruções completas de `hm-engineer` e `hm-qa` e associa outras skills sugeridas já disponíveis na biblioteca.

O AGENT.md exportado inclui no cabeçalho YAML a cor (`avatar_color`) e os nomes técnicos das skills, por exemplo `skills: [revisao-figma]`. Ao importar, o aplicativo procura nomes exatos na biblioteca e avisa quais ficaram sem vínculo. Para levar as instruções para outra biblioteca, importe primeiro as skills e depois o agente. Consulte também a [estratégia de roteamento de skills de design e UX](docs/estrategia-skills-design-ux.md).
