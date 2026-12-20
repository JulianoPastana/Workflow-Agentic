-- Oficina Workflow Studio · proteção de skills vinculadas e endurecimento de função
--
-- 1. Revoga EXECUTE de public, anon e authenticated em public.rls_auto_enable()
--    (quando presente no projeto hospedado), eliminando exposição desnecessária.
-- 2. Troca ON DELETE CASCADE por NO ACTION em agent_skills -> skills para impedir
--    exclusão silenciosa de uma skill ainda associada a algum agente.

do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke all on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;

alter table public.agent_skills
  drop constraint agent_skills_owner_id_skill_id_fkey,
  add constraint agent_skills_owner_id_skill_id_fkey
    foreign key (owner_id, skill_id) references public.skills (owner_id, id);
