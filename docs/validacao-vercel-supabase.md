# Validação da Vercel e do Cofre

## Verificações locais

- `npm.cmd test` concluiu com 36 testes aprovados. Os testes do Cofre usam dados simulados.
- `npm.cmd run build` concluiu com sucesso para o frontend Vite.
- O código mostra que o Cofre envia e restaura a biblioteca por ações manuais e cria uma cópia local de recuperação antes dessas operações.
- Os vínculos de pastas e permissões do navegador ficam no IndexedDB da origem atual.
- A página publicada em https://thats-flow-agents.vercel.app/ respondeu HTTP 200. Os arquivos principais JavaScript e CSS também responderam 200. A resposta identificou a Vercel e HTTPS.
- A interface publicada abriu no Chrome e exibiu o catálogo de modelos. Após login do proprietário, o Cofre mostrou “Sessão autenticada no seu cofre pessoal”. A leitura dos registros remotos permanece pendente.
- Um workflow de teste foi compilado em uma pasta isolada. A execução do Codex iniciou, mas informou que o ambiente local estava indisponível e não produziu os resultados. A instalação pela interface ainda não foi comprovada.
- Uma nova tentativa do Codex, inclusive com acesso escalado, voltou a informar indisponibilidade do ambiente de execução. Não houve leitura do briefing nem geração de relatórios.
- Após o proprietário entrar no Cofre, a sessão autenticada continuou visível na versão publicada. A leitura da biblioteca remota ainda não foi confirmada, nem foi efetuada restauração ou envio.
- No painel de autenticação observado, a Site URL permanecia em `http://localhost:4173`. A lista exibida continha URLs de outro domínio Vercel, sem a origem publicada `https://thats-flow-agents.vercel.app/`. O redirecionamento de login deve ser revisado.
- Uma tentativa adicional em ambiente isolado voltou a falhar na inicialização do serviço de execução do Codex, incluindo após escalonamento. O processo retornou código zero, mas não leu o briefing nem produziu relatórios.
- A revisão automática bloqueou um clique pretendido no botão Cancelar da confirmação de restauração por entendê-lo como restauração com substituição de dados. A confirmação não foi acionada.

## Nova validação: redirecionamento e instalação

- No painel do Supabase, a Site URL foi alterada de `http://localhost:4173` para `https://thats-flow-agents.vercel.app/`. As URLs de produção e `http://localhost:4173/` foram adicionadas à lista de redirecionamentos permitidos, preservando as demais entradas. O painel confirmou as alterações; um novo login por e-mail ainda não foi testado.
- Na aplicação publicada, o modelo **Validar layout** foi instalado pela interface na pasta de teste `qa-instalacao-vercel`. A interface confirmou a instalação e a cópia do comando `$validar-layout`, e o arquivo `.agents/skills/validar-layout/SKILL.md` foi encontrado na pasta.
- Uma tentativa anterior de instalar sobre o arquivo existente em `qa-workflow-isolado` informou que o arquivo foi preservado, sem substituição.
- Uma nova execução isolada via `codex exec` reconheceu o acionador, mas o serviço informou `app runtime provisioning service is unavailable; refusing helper fallback`. O briefing não foi lido e os relatórios não foram gerados. O processo retornou código zero apesar da falha; isso não comprova uma execução bem-sucedida nem a atuação conjunta de agentes e skills.
- A biblioteca do Cofre não foi substituída durante essas verificações. A leitura autenticada dos dados remotos ainda não foi confirmada.

## Rodada complementar concluída (21/12/2026)

### 1. Produção na Vercel (`https://thats-flow-agents.vercel.app/`)
- **Deploy ativo:** `dpl_4ePiUWWkBqz7amoPC8PWacTuio4N` (`state: READY`, `target: production`, branch `main`, commit `b368cb8`).
- **Identidade e variáveis públicas no bundle publicado:** `<title>That's Flow Agents</title>` servido com HTTP `200`, e o chunk sob demanda `/assets/CloudVault-CHd865zD.js` contém `https://uvzjobcpdpbhrscgytyl.supabase.co` e a chave publicável `sb_publishable_...` embutidos no build de produção.
- **Headers de segurança confirmados em resposta HTTPS real:**
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`

### 2. Banco e políticas RLS em produção no Supabase (`uvzjobcpdpbhrscgytyl`)
- **Políticas e privilégios verificados no Postgres remoto:** todas as **9 tabelas** de `public` (`skills`, `agents`, `agent_skills`, `personas`, `workflows`, `workflow_steps`, `workflow_step_dependencies`, `projects`, `project_workflows`) possuem `rowsecurity = true`, **5 políticas cada (45 no total)** e **0 permissões (`anon_grants = 0`)** para o papel `anon`.
- **Bloqueio externo da Data API sem sessão:** chamada HTTPS direta a `https://uvzjobcpdpbhrscgytyl.supabase.co/rest/v1/workflows?select=id` usando apenas a chave publicável foi bloqueada com **HTTP `401`**.
- **Suíte transacional de isolamento (`supabase/tests/rls_isolation.sql`):** executada no banco remoto dentro de `BEGIN ... ROLLBACK`, com **17/17 verificações `ok`** (incluindo isolamento entre usuários A e B, bloqueio de sessão anônima, bloqueio de `anon`, recusa de `TRUNCATE`, validação de `deliverable_type` e proteção de skills vinculadas a agentes).
- **Registros atuais confirmados no Cofre remoto (sem alterar dados):** `1` usuário proprietário em `auth.users`, `9` skills, `11` agentes, `11` vínculos em `agent_skills`, `3` personas, `1` workflow e `3` etapas já sincronizados no banco.
- **Supabase Security Advisor:** `0` alertas em tabelas/RLS/funções; apenas `1` recomendação opcional de Auth (`auth_leaked_password_protection` — proteção contra senhas vazadas via HaveIBeenPwned desabilitada: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

### 3. Descoberta pelo CLI `flow-agents` e execução completa do workflow instalado pela Vercel
- **Descoberta e acionador no CLI:** na pasta `qa-instalacao-vercel` (cujo arquivo `.agents/skills/validar-layout/SKILL.md` foi gravado diretamente pela interface publicada na Vercel), `flow-agents list` e `flow-agents run validar-layout "<briefing>"` localizaram o workflow e montaram o comando com o texto de `qa-workflow-isolado/briefing.md`.
- **Execução ponta a ponta das 4 etapas (`qa-instalacao-vercel/resultados/validar-layout/`):** executado o workflow completo em agente isolado a partir do `SKILL.md` instalado pela Vercel e do briefing fictício (`"Tela de teste ficticia: formulario de cadastro com campo de email e botao Continuar. Avalie os elementos descritos e identifique limites da evidencia."`), sem alterar nenhum outro arquivo do repositório:

| Etapa | Agente e skill aplicada | Arquivo gerado | Tamanho | SHA-256 (12 chars) | Resultado verificado |
| --- | --- | --- | --- | --- | --- |
| 1. Avaliar a jornada | `avaliador-ux` + `analise-heuristica` | `etapa-1.md` | 9.385 bytes | `E497F7D5FF2C` | 5 riscos heurísticos (gravidades 2 e 3), sem inventar evidências visuais e solicitando frame em leitura |
| 2. Revisar a interface | `designer-ui` + `revisao-figma` | `etapa-2.md` | 10.133 bytes | `4C5821210525` | Avaliação por componente (`Container`, `Input`, `Continuar`) marcando tokens/espaçamentos reais como não verificáveis sem frame/captura |
| 3. Identificar barreiras | `especialista-acessibilidade` + `revisao-acessibilidade` | `etapa-3.md` | 11.323 bytes | `350A561B3DE5` | `0` falhas visuais fabricadas; separação entre riscos por omissão textual, medições visuais pendentes e testes funcionais pendentes |
| 4. Priorizar melhorias | `product-designer` *(etapas 1 + 2 + 3)* | `etapa-4.md` | 16.721 bytes | `2E1641351149` | Deduplicação dos 14 apontamentos anteriores em 6 itens numerados (P0–P2), dúvidas técnicas e checklist para *Ajustar no Figma* |

## Verificações manuais opcionais do proprietário

- Testar um novo login por link/código de e-mail diretamente no navegador em `https://thats-flow-agents.vercel.app/` (ou autenticar o terminal com `flow-agents login` + `flow-agents pull`) usando a caixa de e-mail do proprietário.
- Quando desejar transferir a biblioteca local para a origem da Vercel, acionar manualmente **Salvar na nuvem** / **Restaurar da nuvem** no modal **Cofre**.
