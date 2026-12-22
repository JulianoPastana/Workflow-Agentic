# That's Flow Agents · Configuração do Supabase (Fase 3.0)

**Atualizado:** 21 de dezembro de 2026
**Projeto Supabase:** `Worklow-Agentic` (`uvzjobcpdpbhrscgytyl`, `us-east-1`, PostgreSQL 17)  
**Estado:** Fase **3.0a concluída** — esquema das 9 tabelas, migration de entregáveis (`20261220172355`), 45 políticas RLS, suíte SQL (`17/17 ok`), Cofre Pessoal no frontend (`src/CloudVault.jsx`), CLI global `flow-agents` (`bin/flow-agents.mjs`) e conta única do proprietário com signups públicos bloqueados no Supabase Auth.

---

## 1. Visão geral

Este documento registra a arquitetura implementada no banco de dados e no cliente da Oficina para a **Fase 3.0a (Cofre Pessoal)** do [PRD principal](PRD-oficina-workflow-studio.prd), operando em modo **dono único (single-owner)** e preparando a base para futuras soluções com IA via Supabase Edge Functions (**Etapa D / Fase 3.1**).

| Frente | Estado | Onde está |
| --- | --- | --- |
| Esquema das 9 tabelas (`supabaseRows.js`) | Concluído | [20261220162524_oficina_schema.sql](../supabase/migrations/20261220162524_oficina_schema.sql) |
| Proteção de vínculos e endurecimento de função | Concluído | [20261220164256_protect_linked_skills_and_rls_fn.sql](../supabase/migrations/20261220164256_protect_linked_skills_and_rls_fn.sql) |
| Colunas de entregáveis da Etapa A (`deliverable_type`, `deliverable_notes`) em `workflow_steps` | Concluído | [20261220172355_workflow_step_deliverables.sql](../supabase/migrations/20261220172355_workflow_step_deliverables.sql) |
| Testes SQL de isolamento e integridade (17 cenários) | Concluído (`17/17 ok`) | [rls_isolation.sql](../supabase/tests/rls_isolation.sql) |
| Modelo de variáveis públicas e proteção no Git | Concluído | [.env.example](../.env.example), [.gitignore](../.gitignore) |
| Guia rápido da pasta `supabase/` | Concluído | [supabase/README.md](../supabase/README.md) |
| Autenticação PKCE de dono único e Cofre Pessoal no frontend (`@supabase/supabase-js` sob demanda) | Concluído | [src/cloudSync.js](../src/cloudSync.js), [src/CloudVault.jsx](../src/CloudVault.jsx) |
| Integração do Cofre no CLI global (`flow-agents login` e `flow-agents pull`) | Concluído | [bin/flow-agents.mjs](../bin/flow-agents.mjs) |
| Usuário proprietário criado, `https://thats-flow-agents.vercel.app/` e `http://localhost:4173` configurados e signups públicos desativados | Concluído | Painel Supabase → Authentication |

---

## 2. O que já foi feito

### 2.1 Tabelas e contrato de dados

Foram criadas as nove tabelas em `public`, espelhando exatamente a saída de [src/supabaseRows.js](../src/supabaseRows.js):

| Tabela | Colunas de negócio | Regras principais |
| --- | --- | --- |
| `skills` | `name`, `description`, `instructions` | Nome de 1 a 200 caracteres; descrição até 20.000; instruções até 1 MB |
| `agents` | `name`, `description`, `instructions`, `avatar_color` | `avatar_color` restrito a `mint`, `blue`, `violet` ou `sand` (ou `null`) |
| `personas` | `name`, `description`, `instructions`, `profile` | `profile` em `jsonb` opcional (objeto até 256 KB); `null` preserva perfis legados |
| `agent_skills` | `agent_id`, `skill_id` | `unique (agent_id, skill_id)`; impede duplicar vínculo no mesmo agente |
| `workflows` | `name`, `description` | Nome obrigatório; descrição opcional |
| `workflow_steps` | `workflow_id`, `position`, `title`, `agent_id`, `skill_id`, `persona_id`, `role`, `deliverable_type`, `deliverable_notes`, `tone`, `x`, `y` | Vínculos opcionais em rascunho; `role` em `''`, `'contexto'` ou `'simula'`; `deliverable_type` restrito aos 5 modos de entrega e `deliverable_notes` até 2.000 caracteres; `(workflow_id, position)` único e `deferrable initially deferred` |
| `workflow_step_dependencies` | `step_id`, `depends_on_id` | `unique (step_id, depends_on_id)`, `step_id <> depends_on_id` e gatilho que exige mesmo workflow e etapa anterior |
| `projects` | `name` | Guarda apenas metadados sincronizáveis do projeto |
| `project_workflows` | `project_id`, `workflow_id`, `path` | `unique (project_id, path)`; `path` validado como slug (`^[a-z0-9][a-z0-9-]{0,63}$`) |

Todas as tabelas possuem `id uuid primary key`, `owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade`, `created_at timestamptz` e `updated_at timestamptz`. Os UUIDs e timestamps gerados localmente pelo cliente são preservados para permitir envios idempotentes sem perder o histórico de edição.

**Dados que permanecem apenas no navegador:** handles de diretórios (`FileSystemDirectoryHandle`), permissões do navegador, hashes de arquivos instalados no IndexedDB, marcador `hm_initialized`, vínculos `unresolved` e estado de seleção do editor.

### 2.2 Integridade relacional e regras de exclusão

- **Isolamento em chaves estrangeiras:** todas as FKs entre tabelas de negócio são compostas por `(owner_id, <recurso>_id)` referenciando `(owner_id, id)` da tabela-alvo. Um usuário não consegue associar uma etapa, projeto ou agente ao UUID de outro usuário.
- **Proteção contra exclusão de recursos em uso (`NO ACTION`):**
  - `skills`, `agents` e `personas` referenciados em `workflow_steps` não podem ser excluídos.
  - `skills` referenciadas em `agent_skills` não podem ser excluídas enquanto o vínculo existir no agente.
  - `workflows` instalados em `project_workflows` não podem ser excluídos antes de remover o vínculo do projeto.
- **Cascata controlada (`ON DELETE CASCADE`):**
  - Excluir um `workflow` remove suas etapas (`workflow_steps`) e as dependências dessas etapas (`workflow_step_dependencies`).
  - Excluir um `agent` remove seus vínculos em `agent_skills`, preservando as skills na biblioteca.
  - Excluir um `project` remove seus vínculos em `project_workflows`, preservando os workflows.
- **Ordem das etapas no banco:** a função `private.check_step_dependency()` (`SECURITY INVOKER`, `search_path = ''`, em esquema `private` sem acesso externo) garante por trigger que uma etapa só receba entregas de etapas anteriores (`source.position < target.position`) do mesmo workflow.
- **Índices:** criados índices compostos iniciando por `owner_id` nas chaves estrangeiras para manter desempenho nas políticas RLS e nas verificações de exclusão.

### 2.3 Segurança, grants e políticas RLS

- **Privilégios mínimos:** `revoke all` aplicado para `public`, `anon` e `authenticated` nas nove tabelas; `authenticated` recebeu apenas `select, insert, update, delete` (`TRUNCATE` permanece revogado). O papel `anon` não tem acesso às tabelas.
- **RLS ativa nas nove tabelas**, com cinco políticas por tabela (45 no total):
  1. `*_no_anonymous` (`as restrictive for all`): bloqueia sessões anônimas (`is_anonymous = true`).
  2. `*_select_own`: leitura apenas quando `(select auth.uid()) = owner_id`.
  3. `*_insert_own`: inserção apenas quando `(select auth.uid()) = owner_id`.
  4. `*_update_own`: atualização exigindo `(select auth.uid()) = owner_id` tanto em `USING` quanto em `WITH CHECK` (impede transferir propriedade).
  5. `*_delete_own`: exclusão apenas quando `(select auth.uid()) = owner_id`.
- **Endurecimento de função do projeto:** revogado `EXECUTE` de `public`, `anon` e `authenticated` em `public.rls_auto_enable()`, mantendo o event trigger automático de RLS funcional e zerando os alertas do linter de segurança do Supabase.

### 2.4 Decisões registradas

1. **`public.rls_auto_enable()`:** permissão de execução pública revogada na segunda migration.
2. **Limite de tamanho de `name`:** mantido em `200` caracteres no banco até concluir a primeira importação real das bibliotecas locais; após validar que nenhum perfil legado excede 60 caracteres, pode ser estreitado em migration própria se desejado.
3. **Vínculo `agent_skills -> skills`:** alterado para bloquear exclusão no banco (`NO ACTION`), alinhado ao comportamento da interface.
4. **Modo dono único (single-owner):** usuário proprietário criado no painel Auth com *Allow new users to sign up* desativado no servidor e `shouldCreateUser: false` + `flowType: 'pkce'` no cliente.
5. **Sincronização em 3 fases e proteção de projetos locais:** `uploadLibraryToCloud` (`src/cloudSync.js`) remove vínculos/etapas obsoletos (`CHILD_DELETE_ORDER`), faz `upsert` das 9 tabelas em ordem de FKs (`UPLOAD_ORDER`), remove raízes obsoletas (`ROOT_DELETE_ORDER`) e confere contagens filtrando explicitamente `owner_id`. Se o navegador atual não possuir pastas locais vinculadas no `IndexedDB`, metadados de `projects` e `project_workflows` na nuvem são preservados intactos.
6. **Bloqueio de credenciais privilegiadas no cliente:** `validatePublicSupabaseConfig` rejeita tanto `sb_secret_*` quanto JWTs legados `eyJ...` cujo payload Base64URL não tenha `role === 'anon'`.

### 2.5 Verificações executadas

- [supabase/tests/rls_isolation.sql](../supabase/tests/rls_isolation.sql): **17 verificações aprovadas** em transação com `ROLLBACK` (incluindo validação de `deliverable_type`, isolamento total entre usuário A, usuário B, sessão anônima e papel `anon`).
- **Suíte Node (`npm.cmd test`):** **41/41 testes aprovados** (incluindo `tests/deliverables.test.js`, `tests/cloudSync.test.js`, `tests/templates.test.js` e `tests/pullCatalog.test.js`).
- **Build de produção (`npm.cmd run build`):** aprovado em `661 ms` com carregamento sob demanda do Cofre (`17,01 kB`) e do SDK Supabase (`219,16 kB`, abaixo do limite de `500 kB`).
- **Supabase Security Advisor:** `0` alertas ativos.
- **Auditoria HM:** revisado por `security-auditor` (`hm-security`) e `qa-engineer` (`hm-qa`), com todas as correções incorporadas.

---

## 3. Próximas evoluções (Pós-Fase 3.0a)

### 3.1 Etapa D (Fase 3.1) — Soluções com IA via Supabase Edge Functions

Com o Cofre Pessoal e a sessão autenticada prontos, o próximo passo é usar **Supabase Edge Functions + Secrets** para recursos assistidos por IA sem expor chaves de provedores LLM no navegador:
- [ ] Definir provedor e modelo inicial (ex.: OpenAI, Anthropic ou Gemini) e guardar a chave exclusivamente nos segredos de Edge Functions.
- [ ] Validar o JWT da sessão do proprietário na Edge Function antes de qualquer chamada ao modelo.
- [ ] Implementar geração/refinamento assistido de `SKILL.md` (e apoio opcional a agentes/workflows) sempre exibindo rascunho editável e descartável antes de salvar.

### 3.2 Fase 3.0b (Opcional) — Sincronização automática contínua

A Fase 3.0a já resolve backup, restauração entre navegadores (incluindo a versão publicada em `https://thats-flow-agents.vercel.app/`) e distribuição rápida para pastas de projeto via `flow-agents pull` (tanto para workflows salvos no Cofre quanto para os 7 modelos padrão combinados com os Agentes e Skills do Cofre, ou offline com `--local`). Caso no futuro você passe a editar simultaneamente em mais de uma máquina e deseje sync em segundo plano:
- [ ] Encapsular o sync de 3 fases em uma função RPC Postgres transacional (`sync_library(payload jsonb)`).
- [ ] Definir política automática de conflito por `updated_at` e fila offline.
