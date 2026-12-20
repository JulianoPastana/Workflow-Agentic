-- Oficina Workflow Studio · esquema inicial (fase 3.0)
--
-- Espelha o contrato de src/supabaseRows.js: nove tabelas com UUIDs gerados no
-- cliente, created_at/updated_at controlados pelo cliente e owner_id = auth.uid().
--
-- Segurança:
-- * RLS em todas as tabelas; cada operação exige owner_id = auth.uid().
-- * Sessões anônimas (is_anonymous) são recusadas por uma política restritiva.
-- * anon não recebe nenhum privilégio; authenticated recebe só CRUD.
-- * Chaves estrangeiras compostas (owner_id, id) impedem vincular UUIDs de
--   outro usuário, sem funções SECURITY DEFINER.
-- * Handles de pasta, hashes locais e estado do editor nunca chegam ao banco.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Recursos da biblioteca
-- ---------------------------------------------------------------------------

create table public.skills (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 20000),
  instructions text not null default '' check (octet_length(instructions) <= 1048576),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id)
);

create table public.agents (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 20000),
  instructions text not null default '' check (octet_length(instructions) <= 1048576),
  avatar_color text check (avatar_color in ('mint', 'blue', 'violet', 'sand')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id)
);

create table public.personas (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 20000),
  instructions text not null default '' check (octet_length(instructions) <= 1048576),
  -- Campos opcionais do perfil (cor, idade, ocupação, notas...). Todos texto.
  -- null = perfil antigo com o conteúdo combinado em instructions.
  profile jsonb check (
    profile is null
    or (jsonb_typeof(profile) = 'object' and octet_length(profile::text) <= 262144)
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id)
);

create table public.agent_skills (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  agent_id uuid not null,
  skill_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (agent_id, skill_id),
  foreign key (owner_id, agent_id) references public.agents (owner_id, id) on delete cascade,
  foreign key (owner_id, skill_id) references public.skills (owner_id, id) on delete cascade
);
create index agent_skills_owner_agent_idx on public.agent_skills (owner_id, agent_id);
create index agent_skills_owner_skill_idx on public.agent_skills (owner_id, skill_id);

-- ---------------------------------------------------------------------------
-- Workflows
-- ---------------------------------------------------------------------------

create table public.workflows (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id)
);

create table public.workflow_steps (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workflow_id uuid not null,
  position integer not null check (position >= 0),
  title text not null default '' check (char_length(title) <= 200),
  -- Vínculos opcionais enquanto a etapa é rascunho.
  agent_id uuid,
  skill_id uuid,
  persona_id uuid,
  role text check (role in ('', 'contexto', 'simula')),
  tone text check (char_length(tone) <= 32),
  x double precision,
  y double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id),
  -- Adiada até o commit para permitir reordenar etapas em lote.
  constraint workflow_steps_position_key unique (workflow_id, position) deferrable initially deferred,
  foreign key (owner_id, workflow_id) references public.workflows (owner_id, id) on delete cascade,
  -- NO ACTION: recursos em uso não podem ser excluídos (igual à biblioteca local).
  foreign key (owner_id, agent_id) references public.agents (owner_id, id),
  foreign key (owner_id, skill_id) references public.skills (owner_id, id),
  foreign key (owner_id, persona_id) references public.personas (owner_id, id)
);
create index workflow_steps_owner_workflow_idx on public.workflow_steps (owner_id, workflow_id);
create index workflow_steps_owner_agent_idx on public.workflow_steps (owner_id, agent_id) where agent_id is not null;
create index workflow_steps_owner_skill_idx on public.workflow_steps (owner_id, skill_id) where skill_id is not null;
create index workflow_steps_owner_persona_idx on public.workflow_steps (owner_id, persona_id) where persona_id is not null;

create table public.workflow_step_dependencies (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  step_id uuid not null,
  depends_on_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (step_id, depends_on_id),
  check (step_id <> depends_on_id),
  foreign key (owner_id, step_id) references public.workflow_steps (owner_id, id) on delete cascade,
  foreign key (owner_id, depends_on_id) references public.workflow_steps (owner_id, id) on delete cascade
);
create index workflow_step_dependencies_owner_step_idx on public.workflow_step_dependencies (owner_id, step_id);
create index workflow_step_dependencies_owner_depends_idx on public.workflow_step_dependencies (owner_id, depends_on_id);

-- Uma etapa só recebe entregas de etapas anteriores do mesmo workflow.
-- SECURITY INVOKER: lê apenas linhas visíveis ao próprio usuário.
create function private.check_step_dependency()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target public.workflow_steps;
  source public.workflow_steps;
begin
  select * into target from public.workflow_steps where id = new.step_id;
  select * into source from public.workflow_steps where id = new.depends_on_id;
  if target.workflow_id is distinct from source.workflow_id then
    raise exception 'A dependência precisa pertencer ao mesmo workflow.'
      using errcode = '23514';
  end if;
  if source.position >= target.position then
    raise exception 'Uma etapa só pode receber entregas de etapas anteriores.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.check_step_dependency() from public, anon, authenticated;

create trigger workflow_step_dependencies_check
  before insert or update of step_id, depends_on_id on public.workflow_step_dependencies
  for each row execute function private.check_step_dependency();

-- ---------------------------------------------------------------------------
-- Projetos (o handle da pasta e os hashes ficam no IndexedDB local)
-- ---------------------------------------------------------------------------

create table public.projects (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id)
);

create table public.project_workflows (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null,
  workflow_id uuid not null,
  -- Slug relativo da instalação: .agents/skills/<path>/SKILL.md
  path text not null check (path ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, path),
  foreign key (owner_id, project_id) references public.projects (owner_id, id) on delete cascade,
  -- NO ACTION: remova a instalação antes de excluir o workflow.
  foreign key (owner_id, workflow_id) references public.workflows (owner_id, id)
);
create index project_workflows_owner_project_idx on public.project_workflows (owner_id, project_id);
create index project_workflows_owner_workflow_idx on public.project_workflows (owner_id, workflow_id);

-- ---------------------------------------------------------------------------
-- Privilégios e RLS
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'skills', 'agents', 'personas', 'agent_skills', 'workflows',
    'workflow_steps', 'workflow_step_dependencies', 'projects', 'project_workflows'
  ] loop
    -- TRUNCATE ignora RLS: nenhum papel do cliente recebe esse privilégio.
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format('alter table public.%I enable row level security', t);

    execute format($p$
      create policy %I on public.%I as restrictive for all to authenticated
      using (coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false)
      with check (coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false)
    $p$, t || '_no_anonymous', t);

    execute format($p$
      create policy %I on public.%I for select to authenticated
      using ((select auth.uid()) = owner_id)
    $p$, t || '_select_own', t);

    execute format($p$
      create policy %I on public.%I for insert to authenticated
      with check ((select auth.uid()) = owner_id)
    $p$, t || '_insert_own', t);

    execute format($p$
      create policy %I on public.%I for update to authenticated
      using ((select auth.uid()) = owner_id)
      with check ((select auth.uid()) = owner_id)
    $p$, t || '_update_own', t);

    execute format($p$
      create policy %I on public.%I for delete to authenticated
      using ((select auth.uid()) = owner_id)
    $p$, t || '_delete_own', t);
  end loop;
end;
$$;
