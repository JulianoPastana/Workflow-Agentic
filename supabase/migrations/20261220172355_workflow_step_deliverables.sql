alter table public.workflow_steps
  add column deliverable_type text
    check (deliverable_type in ('', 'briefing', 'figma', 'auditoria-codigo', 'implementacao-codigo')),
  add column deliverable_notes text
    check (char_length(deliverable_notes) <= 2000);
