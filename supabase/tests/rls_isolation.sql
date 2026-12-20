-- Teste de isolamento e integridade do esquema da Oficina.
-- Roda numa transação e desfaz tudo no final (não deixa dados de teste).
-- Execute no SQL Editor do Supabase ou via MCP execute_sql.
-- Resultado: uma linha por verificação, "ok" ou "FALHA".

begin;

do $test$
declare
  a constant uuid := '00000000-0000-4000-8000-00000000000a';
  b constant uuid := '00000000-0000-4000-8000-00000000000b';
  n constant uuid := '00000000-0000-4000-8000-00000000000c'; -- sessão anônima
  sk constant uuid := '10000000-0000-4000-8000-000000000001';
  sk2 constant uuid := '10000000-0000-4000-8000-000000000008';
  ag constant uuid := '10000000-0000-4000-8000-000000000002';
  pe constant uuid := '10000000-0000-4000-8000-000000000003';
  wf constant uuid := '10000000-0000-4000-8000-000000000004';
  s1 constant uuid := '10000000-0000-4000-8000-000000000005';
  s2 constant uuid := '10000000-0000-4000-8000-000000000006';
  pr constant uuid := '10000000-0000-4000-8000-000000000007';
  res text[] := '{}';
  cnt bigint;
begin
  insert into auth.users (id, instance_id, aud, role, email, is_anonymous) values
    (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'oficina-a@example.invalid', false),
    (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'oficina-b@example.invalid', false),
    (n, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', null, true);

  -- Usuário A -------------------------------------------------------------
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);

  begin
    insert into public.skills (id, owner_id, name, description, instructions) values (sk, a, 'emil-design-eng', 'd', 'i');
    insert into public.agents (id, owner_id, name, avatar_color) values (ag, a, 'product-designer', 'violet');
    insert into public.personas (id, owner_id, name, profile) values (pe, a, 'gestora-ocupada', '{"color":"mint","age":"42"}');
    insert into public.agent_skills (id, owner_id, agent_id, skill_id) values (gen_random_uuid(), a, ag, sk);
    insert into public.workflows (id, owner_id, name) values (wf, a, 'revisao-portfolio');
    insert into public.workflow_steps (id, owner_id, workflow_id, position, title, agent_id, skill_id, persona_id, role, deliverable_type, deliverable_notes)
      values (s1, a, wf, 0, 'Revisar', ag, sk, pe, 'contexto', 'figma', 'Revisar hero mobile'), (s2, a, wf, 1, 'Sintetizar', ag, null, null, '', 'briefing', null);
    insert into public.workflow_step_dependencies (id, owner_id, step_id, depends_on_id) values (gen_random_uuid(), a, s2, s1);
    insert into public.projects (id, owner_id, name) values (pr, a, 'Portfolio - Juliano');
    insert into public.project_workflows (id, owner_id, project_id, workflow_id, path) values (gen_random_uuid(), a, pr, wf, 'revisao-portfolio');
    -- owner_id omitido usa auth.uid()
    insert into public.skills (id, name) values (sk2, 'sem-owner');
    insert into public.agent_skills (id, owner_id, agent_id, skill_id) values (gen_random_uuid(), a, ag, sk2);
    res := res || 'ok    01 A grava as nove tabelas (owner_id padrão = auth.uid())'::text;
  exception when others then
    res := res || ('FALHA 01 A grava as nove tabelas: ' || sqlerrm);
  end;

  select count(*) into cnt from public.skills;
  res := res || (case when cnt = 2 then 'ok   ' else 'FALHA' end || ' 02 A lê as próprias skills (' || cnt || ')');

  begin
    insert into public.workflow_step_dependencies (id, owner_id, step_id, depends_on_id) values (gen_random_uuid(), a, s1, s2);
    res := res || 'FALHA 03 Dependência para etapa posterior foi aceita'::text;
  exception when others then
    res := res || ('ok    03 Dependência para etapa posterior recusada (' || sqlstate || ')');
  end;

  begin
    update public.workflow_steps set position = 1 - position where workflow_id = wf;
    update public.workflow_steps set position = 1 - position where workflow_id = wf;
    set constraints all immediate;
    res := res || 'ok    04 Reordenar etapas em lote (unique adiada)'::text;
  exception when others then
    res := res || ('FALHA 04 Reordenar etapas: ' || sqlerrm);
  end;

  begin
    delete from public.agents where id = ag;
    res := res || 'FALHA 05 Agente em uso foi excluído'::text;
  exception when others then
    res := res || ('ok    05 Agente em uso não pode ser excluído (' || sqlstate || ')');
  end;

  begin
    delete from public.skills where id = sk2;
    res := res || 'FALHA 16 Skill vinculada a agente foi excluída'::text;
  exception when others then
    res := res || ('ok    16 Skill vinculada a agente não pode ser excluída (' || sqlstate || ')');
  end;

  begin
    update public.skills set owner_id = b where id = sk;
    res := res || 'FALHA 06 A transferiu registro para B'::text;
  exception when others then
    res := res || ('ok    06 A não transfere registro para B (' || sqlstate || ')');
  end;

  begin
    update public.workflow_steps set deliverable_type = 'modo-invalido' where id = s1;
    res := res || 'FALHA 17 deliverable_type inválido foi aceito'::text;
  exception when others then
    res := res || ('ok    17 deliverable_type inválido recusado (' || sqlstate || ')');
  end;

  begin
    truncate public.skills;
    res := res || 'FALHA 07 TRUNCATE permitido'::text;
  exception when others then
    res := res || ('ok    07 TRUNCATE negado (' || sqlstate || ')');
  end;

  -- Usuário B -------------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);

  select (select count(*) from public.skills) + (select count(*) from public.agents) + (select count(*) from public.personas)
       + (select count(*) from public.agent_skills) + (select count(*) from public.workflows) + (select count(*) from public.workflow_steps)
       + (select count(*) from public.workflow_step_dependencies) + (select count(*) from public.projects) + (select count(*) from public.project_workflows)
    into cnt;
  res := res || (case when cnt = 0 then 'ok   ' else 'FALHA' end || ' 08 B não vê dados de A (' || cnt || ' linhas)');

  with u as (update public.skills set name = 'invadido' where id = sk returning 1) select count(*) into cnt from u;
  res := res || (case when cnt = 0 then 'ok   ' else 'FALHA' end || ' 09 B não altera dados de A');

  with d as (delete from public.workflows where id = wf returning 1) select count(*) into cnt from d;
  res := res || (case when cnt = 0 then 'ok   ' else 'FALHA' end || ' 10 B não exclui dados de A');

  begin
    insert into public.skills (id, owner_id, name) values (gen_random_uuid(), a, 'falso');
    res := res || 'FALHA 11 B gravou com owner_id de A'::text;
  exception when others then
    res := res || ('ok    11 B não grava com owner_id de A (' || sqlstate || ')');
  end;

  begin
    insert into public.workflows (id, owner_id, name) values ('20000000-0000-4000-8000-000000000001', b, 'fluxo-b');
    insert into public.workflow_steps (id, owner_id, workflow_id, position, agent_id)
      values (gen_random_uuid(), b, '20000000-0000-4000-8000-000000000001', 0, ag);
    res := res || 'FALHA 12 B vinculou o agente de A'::text;
  exception when others then
    res := res || ('ok    12 B não vincula UUID de A (' || sqlstate || ')');
  end;

  begin
    insert into public.skills (id, owner_id, name) values (sk, b, 'colisao')
      on conflict (id) do update set name = excluded.name;
    res := res || 'FALHA 13 Upsert de B sobrescreveu o UUID de A'::text;
  exception when others then
    res := res || ('ok    13 Upsert de B não sobrescreve UUID de A (' || sqlstate || ')');
  end;

  -- Sessão anônima --------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', n, 'role', 'authenticated', 'is_anonymous', true)::text, true);
  begin
    insert into public.skills (id, owner_id, name) values (gen_random_uuid(), n, 'anonima');
    res := res || 'FALHA 14 Sessão anônima gravou'::text;
  exception when others then
    res := res || ('ok    14 Sessão anônima não grava (' || sqlstate || ')');
  end;

  -- Papel anon (sem login) -----------------------------------------------
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    select count(*) into cnt from public.skills;
    res := res || 'FALHA 15 anon leu skills'::text;
  exception when others then
    res := res || ('ok    15 anon sem acesso às tabelas (' || sqlstate || ')');
  end;

  perform set_config('role', 'none', true);
  perform set_config('oficina.test_results', array_to_string(res, E'\n'), true);
end;
$test$;

select line as resultado
from unnest(string_to_array(current_setting('oficina.test_results'), E'\n')) as line;

rollback;
