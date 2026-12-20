# Oficina · Configuração do Supabase (Fase 3.0)

**Atualizado:** 20 de dezembro de 2026  
**Projeto Supabase:** `Worklow-Agentic` (`uvzjobcpdpbhrscgytyl`, `us-east-1`, PostgreSQL 17)  
**Estado:** esquema, políticas RLS, integridade relacional e suíte SQL concluídos e validados no banco; autenticação e integração no frontend pendentes.

---

## 1. Visão geral

Este documento registra o que já foi configurado no banco de dados da Oficina para a **Fase 3.0** do [PRD principal](PRD-oficina-workflow-studio.prd), as decisões já tomadas e o roteiro do que falta para conectar a aplicação local à nuvem sem tocar nos fluxos locais enquanto a etapa 2.13 é validada.

| Frente | Estado | Onde está |
| --- | --- | --- |
| Esquema das 9 tabelas (`supabaseRows.js`) | Concluído | [20261220162524_oficina_schema.sql](../supabase/migrations/20261220162524_oficina_schema.sql) |
| Proteção de vínculos e endurecimento de função | Concluído | [20261220164256_protect_linked_skills_and_rls_fn.sql](../supabase/migrations/20261220164256_protect_linked_skills_and_rls_fn.sql) |
| Testes SQL de isolamento e integridade (16 cenários) | Concluído (`16/16 ok`) | [rls_isolation.sql](../supabase/tests/rls_isolation.sql) |
| Modelo de variáveis públicas e proteção no Git | Concluído | [.env.example](../.env.example), [.gitignore](../.gitignore) |
| Guia rápido da pasta `supabase/` | Concluído | [supabase/README.md](../supabase/README.md) |
| Autenticação (Auth + tela/fluxo de sessão) | Pendente | — |
| Cliente `@supabase/supabase-js` e envio inicial (backup/importação) | Pendente | — |
| Restauração e sincronização contínua (conflitos/exclusões) | Pendente | — |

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
| `workflow_steps` | `workflow_id`, `position`, `title`, `agent_id`, `skill_id`, `persona_id`, `role`, `tone`, `x`, `y` | Vínculos opcionais em rascunho; `role` em `''`, `'contexto'` ou `'simula'`; `(workflow_id, position)` único e `deferrable initially deferred` para reordenação em lote |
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

### 2.5 Verificações executadas

- [supabase/tests/rls_isolation.sql](../supabase/tests/rls_isolation.sql): **16 verificações aprovadas** em transação com `ROLLBACK` (gravação nas 9 tabelas, `owner_id` padrão, bloqueio de dependência invertida, reordenação em lote, bloqueio de exclusão de agente em etapa e de skill em agente, bloqueio de transferência de `owner_id`, bloqueio de `TRUNCATE`, isolamento total de leitura/edição/exclusão/inserção/FK/upsert entre usuário A e usuário B, bloqueio de sessão anônima e bloqueio do papel `anon`).
- **Supabase Security Advisor:** `0` alertas ativos.
- **Estado dos dados remotos:** `0` registros residuais de teste.

---

## 3. O que falta fazer

### 3.1 Decisões pendentes antes do código de integração

1. **Método de autenticação:** definir o provedor inicial no Supabase Auth:
   - *Opção recomendada para início rápido:* **Magic Link / OTP por e-mail** (sem gestão de senha; permite desativar novos cadastros após criar a conta principal enquanto o uso for individual).
   - *Alternativa:* **OAuth com GitHub** (exige criar OAuth App no GitHub e configurar Client ID/Secret no painel do Supabase).
2. **Modelo de operação inicial (em duas etapas sugeridas):**
   - **Fase 3.0a — Backup e restauração autenticados (manual):** `localStorage` e `IndexedDB` continuam como fonte principal; o usuário entra na conta e aciona o envio idempotente ou a restauração explícita.
   - **Fase 3.0b — Sincronização contínua:** o Supabase passa a coordenar múltiplas sessões/máquinas, exigindo política de conflito e propagação de exclusões.

### 3.2 Configuração de ambiente e Auth no painel do Supabase

- [ ] Configurar em **Authentication → URL Configuration** a `Site URL` e Redirect URLs locais (`http://localhost:4173`).
- [ ] Habilitar apenas o provedor de login escolhido e revisar confirmação de e-mail / bloqueio de signups abertos conforme o uso pretendido.
- [ ] Copiar [.env.example](../.env.example) para `.env.local` (ignorado pelo Git) e preencher `VITE_SUPABASE_PUBLISHABLE_KEY` com a chave publicável (`sb_publishable_...`) do painel (**Project Settings → API Keys**). Nunca usar `service_role` ou `sb_secret_*`.

### 3.3 Implementação no aplicativo (Fase 3.0a — Envio e restauração)

- [ ] **Instalar `@supabase/supabase-js` com versão fixada** no `package.json` e `package-lock.json` comprometido.
- [ ] **Carregar o cliente Supabase sob demanda (dynamic import)** apenas quando o usuário abrir a área de conta/sincronização, mantendo todos os chunks abaixo do limite de 500 kB sem compressão (seção 9 do PRD).
- [ ] **Criar fluxo de sessão na interface** (entrar, estado autenticado, sair e tratamento de configuração ausente quando `.env.local` não existir, preservando o funcionamento 100% local).
- [ ] **Fluxo de envio inicial seguro** (seção 10.3 do PRD):
  1. Validar o snapshot local com `supabaseRows(snapshot, projects, user.id)` antes de iniciar (bloqueando vínculos `unresolved` ou instalações órfãs com mensagem clara).
  2. Gerar/oferecer cópia local recuperável antes da primeira sincronização e exibir resumo com a contagem de registros a enviar.
  3. Executar `upsert` autenticado por `id` na ordem das chaves estrangeiras:
     `skills`, `agents`, `personas` → `agent_skills`, `workflows`, `projects` → `workflow_steps` → `workflow_step_dependencies`, `project_workflows`.
  4. Conferir contagens e relações no retorno e manter os dados locais intactos.
- [ ] **Fluxo de restauração:** baixar os registros das nove tabelas do usuário autenticado, reconstruir o formato `oficina-v3` validado por `validateSnapshot`, preservar ou solicitar nova vinculação das pastas locais no IndexedDB (já que handles de diretório não existem na nuvem) e exigir confirmação antes de substituir uma biblioteca local não vazia.

### 3.4 Evolução para sincronização contínua (Fase 3.0b, se adotada)

- [ ] Definir regra de conflito baseada em `updated_at` (e aviso quando houver divergência relevante).
- [ ] Tratar exclusões entre dispositivos (ex.: migration adicionando `deleted_at timestamptz` ou remoção explícita na ordem inversa das dependências).
- [ ] Definir fila/comportamento offline quando a rede falhar.

### 3.5 Verificação final exigida pelo PRD antes de concluir a 3.0

- [ ] Testar pela aplicação/cliente com **dois usuários reais de teste e uma sessão sem login**, comprovando o isolamento via Data API (PostgREST).
- [ ] Comprovar importação repetida (idempotência sem duplicar linhas) e restauração completa em perfil limpo do navegador.
- [ ] Rodar `npm.cmd test`, `npm.cmd run build` (registrando os maiores chunks sem compressão e gzip) e scanner de segredos nos arquivos antes de qualquer commit/push.
