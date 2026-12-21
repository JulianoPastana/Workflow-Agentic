# Supabase · That's Flow Agents

Projeto: `Worklow-Agentic` (`uvzjobcpdpbhrscgytyl`, us-east-1, Postgres 17).

| Pasta | Conteúdo |
| --- | --- |
| `migrations/` | Migrações SQL versionadas. O nome de cada arquivo coincide com a versão registrada no projeto remoto. |
| `tests/rls_isolation.sql` | 17 verificações de isolamento e integridade (incluindo `deliverable_type`). Roda numa transação e desfaz tudo. Cole no SQL Editor e confira se todas as linhas começam com `ok`. |

## Modelo

Nove tabelas em `public`, iguais ao contrato de `src/supabaseRows.js`: `skills`, `agents`, `personas` (com `profile jsonb`), `agent_skills`, `workflows`, `workflow_steps`, `workflow_step_dependencies`, `projects` e `project_workflows`.

- `id` vem do cliente (UUID v4). `created_at` e `updated_at` também, para preservar o histórico local. O banco não sobrescreve essas datas.
- `owner_id` usa `auth.uid()` como padrão. As políticas recusam qualquer valor diferente da sessão.
- Chaves estrangeiras compostas `(owner_id, id)` impedem vincular registros de outro usuário.
- Uma etapa só depende de etapa anterior do mesmo workflow. Um gatilho valida isso no banco.
- `(workflow_id, position)` é único e verificado no commit, então dá para reordenar etapas em lote.
- Exclusões: apagar um workflow remove etapas e dependências. Apagar um agente remove seus `agent_skills`. Agentes, skills e personas usados em etapas, skills vinculadas a agentes e workflows instalados em projetos não podem ser excluídos antes de remover o vínculo.

## Acesso

- `anon` não tem privilégios. `authenticated` tem só `select`, `insert`, `update` e `delete`. `TRUNCATE` foi revogado porque ignora a RLS.
- RLS fica ativa em todas as tabelas, com uma política por operação e `owner_id = auth.uid()`.
- Uma política restritiva bloqueia sessões anônimas (`is_anonymous`).
- O navegador e o CLI `flow-agents` usam somente `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`, com bloqueio ativo contra `sb_secret_*` e JWTs `service_role`). Veja `.env.example`.
- Operação em modo **dono único**: apenas a conta do proprietário existe no Supabase Auth (`flowType: 'pkce'`), com novos cadastros públicos desativados (*Allow new users to sign up* desligado).

## Ordem de sincronização (`src/cloudSync.js`)

1. Poda de vínculos/etapas removidos: `project_workflows`, `workflow_step_dependencies`, `workflow_steps`, `agent_skills`.
2. `upsert` por `id`: `skills`, `agents`, `personas` → `agent_skills`, `workflows`, `projects` → `workflow_steps` → `workflow_step_dependencies`, `project_workflows`.
3. Poda de entidades-raiz removidas (`projects`, `workflows`, `personas`, `agents`, `skills`) e conferência das contagens por `owner_id` (preservando `projects` remotos quando o navegador local não tem pastas vinculadas no `IndexedDB`).
