# Oficina — Workflow Studio

Na primeira vez ou após atualizar as dependências, execute `npm.cmd ci` na pasta do projeto. Para conectar ao seu cofre pessoal no Supabase em uma nova máquina, copie `.env.example` para `.env.local` (ignorado pelo Git) e informe `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`). No Windows, inicie com `npm.cmd run dev:local` e abra http://localhost:4173. O projeto foi testado com Node.js 24. Em outros sistemas, use `npm` no lugar de `npm.cmd`.

Se já usa outra porta, mantenha o endereço original para acessar os dados salvos. Por exemplo, para a porta 5174, use `npm.cmd run dev -- --host localhost --port 5174 --strictPort`. Portas diferentes e os nomes localhost e 127.0.0.1 têm armazenamentos separados.

Se o Vite indicar outra instância em execução, abra o endereço informado. Para reiniciar após mudanças na configuração, encerre os servidores antigos da Oficina com Ctrl+C nos respectivos terminais antes de iniciar novamente. Não limpe os dados do site.

## PRD e roadmap (MVP pessoal)

A Oficina é um estúdio pessoal para organizar **Skills**, **Agentes**, **Personas Sintéticas** e montar **Workflows** em canvas para cada projeto, preparando a base para fluxos assistidos por IA. Consulte o [PRD geral da Oficina](docs/PRD-oficina-workflow-studio.prd) para o escopo completo e decisões de produto.

| Etapa | Foco | Estado |
| --- | --- | --- |
| **Etapa A (2.14)** | Entregáveis e modo de ação por etapa no Canvas (Relatório, Briefing/orçamento, Figma, Validar código sem editar, Construir/alterar código) + cópia rápida do acionador `$workflow` | Concluída e validada (`25/25` testes) |
| **Etapa B (3.0a)** | Cofre pessoal no Supabase (migration `20261220172355`, conta de dono único ativa com signups bloqueados, fluxo PKCE, backup idempotente em 3 fases e restauração com cópia local) | Concluída e configurada |
| **Etapa C** | CLI global (`oficina` em `bin/oficina.mjs`, vinculado via `npm.cmd link`) para listar workflows da pasta, puxar do Cofre Supabase (`oficina pull`) e copiar/preparar o acionador (`oficina run`) | Concluída e ativa no terminal |
| **Etapa D (3.1)** | Soluções com IA via Supabase Edge Functions (chaves seguras no servidor para criar/refinar skills e apoiar fluxos com revisão humana) | Próxima etapa |

## Dados locais e Cofre pessoal (Supabase)

A migração para UUIDs e datas em UTC ocorre na primeira abertura da versão atual em cada origem. As chaves antigas continuam no navegador. Consulte [migração local, recuperação e contrato de dados do Supabase](docs/migracao-local-v3.md) e [configuração da Fase 3.0](docs/supabase-fase-3.0.md).

Nenhum dado é enviado automaticamente: a biblioteca opera localmente por padrão (`oficina-v3`) e você pode abrir o botão **Cofre** no topo da Oficina para baixar um backup `.json` local ou entrar na sua conta única de proprietário no Supabase (código/link OTP com PKCE ou e-mail e senha, com novos cadastros desativados no servidor) para **Salvar na nuvem** e **Restaurar da nuvem**. Antes de qualquer envio ou restauração, a Oficina grava uma cópia local automática em `oficina-v3-backup`.

## Acionador rápido via CLI (`oficina`)

O binário `oficina` (`bin/oficina.mjs`) fica disponível globalmente em qualquer terminal após rodar `npm.cmd link` uma vez na pasta da Oficina (ou localmente via `npm.cmd run oficina -- <comando>`).

Comandos disponíveis dentro da pasta do projeto onde você vai trabalhar:

- `oficina` (ou `oficina list`): lista os workflows e skills instalados em `.agents/skills/` e `.codex/skills/` daquela pasta.
- `oficina run <slug> "Seu briefing"` (ou atalho `oficina <slug> "Seu briefing"`): valida o workflow, monta `$<slug> Seu briefing` e copia direto para a área de transferência do Windows em UTF-16LE (preservando acentuação), pronto para colar no Codex ou agente de código.
- `oficina login` / `oficina logout`: autentica o CLI no seu Cofre Supabase (com senha oculta ou código OTP; sessão salva localmente em `~/.oficina/session.json`, fora de qualquer repositório Git).
- `oficina pull` e `oficina pull <slug> [--force]`: lista seus workflows completos salvos no Supabase e instala `.agents/skills/<slug>/SKILL.md` diretamente na pasta atual sem abrir o navegador (validando etapas, bloqueando symlinks externos e preservando edições locais, salvo com `--force`).

## Componentes e biblioteca de Skills

A Oficina usa Vite, Tailwind e componentes locais do shadcn/ui em `src/components/ui`. A configuração fica em `components.json`, e as cores e estilos compartilhados em `src/theme.css`. A biblioteca, os campos do editor e os controles dos workflows usam React, preservando o canvas e a integração com pastas locais em JavaScript.

Na biblioteca, clique no título ou no card para ler a skill. Use o menu de três pontos para editar, duplicar, exportar ou excluir. Remova vínculos com workflows antes de excluir. O arquivo exportado contém os campos `name` e `description` e o corpo Markdown. Outros metadados, scripts e anexos do arquivo original não são armazenados.

## Workflows, entregáveis e revisão de design

Em cada etapa selecionada no Canvas de Workflows, além de escolher **Agente**, **Skill**, **Persona** e dependências de etapas anteriores, você pode definir opcionalmente **Entrega e modo de ação** e **Especificação da entrega**:

- **Relatório ou avaliação (.md)** *(padrão)*: grava a análise na pasta de resultados sem alterar código do projeto.
- **Briefing ou orçamento (.md)**: estrutura escopo, premissas, entregáveis, riscos ou estimativa.
- **Tela ou frame no Figma**: orienta o uso do conector/MCP do Figma quando autorizado (ou solicita link/captura) e registra links e decisões na etapa.
- **Validar código (sem editar)**: audita o repositório em modo somente leitura, proibindo alterações em arquivos de código.
- **Construir ou alterar código**: autoriza criar ou editar arquivos do projeto e documentar o que mudou na etapa.

Exemplo rápido de uso:

1. Em Workflows, crie um fluxo chamado `revisao-checkout` e informe o objetivo.
2. Nomeie a primeira etapa *Revisar interface*. Escolha `product-designer`, `revisao-figma` e o modo **Tela ou frame no Figma** (ou **Relatório ou avaliação**), descrevendo o que espera receber.
3. Adicione uma etapa seguinte (por exemplo, síntese com `redator`, validação com `auditor-seguranca` ou ajuste real com `engenheiro-software` no modo **Construir ou alterar código**). Em *Receber resultados de*, marque as etapas anteriores que servem de entrada.
4. Instale o workflow pela aba **Projetos** (ou baixe `SKILL.md` para `.agents/skills/revisao-checkout/SKILL.md`) e clique em **Copiar acionador `$revisao-checkout`** no resumo do workflow.
5. No Codex ou agente de código aberto na pasta do projeto, cole `$revisao-checkout` seguido do seu briefing. Com o MCP do Figma autorizado, o agente pode consultar ou editar o frame; sem acesso, anexe link ou captura.
6. Confira os registros de cada etapa em `resultados/revisao-checkout/` (ou subpastas `execucao-01/`, `execucao-02/` em execuções seguintes). A Oficina prepara e instala as instruções; a execução ocorre no ambiente de IA do projeto.

Personas geram hipóteses sintéticas. Valide com pessoas reais antes de tratar essas hipóteses como evidência.

## Personas sintéticas

Em Personas, pesquise por nome, ocupação ou características. Abra um cartão para ler o perfil e conferir as etapas que o usam. O menu permite editar, duplicar, exportar ou excluir a persona. Para excluir, remova os vínculos com workflows primeiro.

Crie uma persona manualmente ou use Texto livre para preencher o contexto sem IA. Complete nome, perfil e objetivos antes de salvar. Para reutilizar uma persona, exporte e importe `PERSONA.md` (até 1 MB). O cabeçalho YAML contém `name`, `description` e o objeto opcional `profile` com valores de texto. O corpo contém os objetivos. Revise as notas de origem antes de compartilhar o arquivo.

No workflow, escolha **Usar como referência** para orientar a análise ou **Simular comportamento** para produzir respostas hipotéticas. As notas de origem ficam fora do workflow. Após editar uma persona, exporte ou instale novamente os workflows que usam o perfil.

## Projetos locais

Use Chrome ou Edge em http://localhost:4173. A Oficina usa o seletor de pastas do navegador e guarda os vínculos no IndexedDB desta origem. O navegador pode pedir acesso novamente.

1. Em Projetos, use **Importar arquivos** para escolher um ou mais `SKILL.md`. Em navegadores compatíveis, **Importar pasta de skills** procura na pasta escolhida e até três níveis abaixo dela. Você pode selecionar uma skill ou uma biblioteca como `%USERPROFILE%\.agents\skills` ou `%USERPROFILE%\.codex\skills`. Marque as skills desejadas e confirme. A Oficina ignora nomes repetidos e arquivos acima de 1 MB. A importação copia nome, descrição e instruções. Revise referências a scripts, imagens ou outros arquivos auxiliares antes de usar.
2. Em Workflows, associe as skills às etapas e escolha os agentes.
3. Em Projetos → Vincular pasta, escolha a raiz do projeto de destino. Selecione o projeto e marque os workflows. A instalação cria .agents/skills/<nome>/SKILL.md. Revise o conteúdo antes de incluir o arquivo no Git, especialmente se houver dados de pesquisa.
4. No Codex aberto nessa pasta, invoque $nome-do-workflow seguido do briefing. Para atualizar, instale novamente. A Oficina registra a última instalação e preserva arquivos divergentes editados fora dela. Desvincular ou renomear não apaga instalações anteriores.

## Agentes e skills

Em Agentes → Criar agente, escolha Manual, Texto livre ou Importar arquivo (.md de até 1 MB). Texto livre reaproveita a descrição na revisão, sem chamar IA. A seleção de skills é opcional. No workflow, a skill escolhida na etapa tem prioridade e as demais skills do agente complementam as instruções.

O AGENT.md exportado inclui no cabeçalho YAML a cor (`avatar_color`) e os nomes técnicos das skills, por exemplo `skills: [revisao-figma]`. Ao importar, a Oficina procura nomes exatos na biblioteca e avisa quais ficaram sem vínculo. Para levar as instruções para outra biblioteca, importe primeiro as skills e depois o agente.
