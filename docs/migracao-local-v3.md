# That's Flow Agents · Migração local e preparação para o Supabase

> Nota: As chaves internas de armazenamento local (`oficina-v3`, `oficina-v3-backup`, `oficina-last-folder` e o banco IndexedDB `oficina-projects`) mantêm seus identificadores históricos após a mudança de nome para **That's Flow Agents**, garantindo compatibilidade integral e preservação automática das bibliotecas existentes.

## Primeira abertura

Use o mesmo navegador, perfil, protocolo, host e porta em que os dados foram cadastrados. Feche as abas que ainda executam a versão antiga antes de voltar a editar. Cada origem tem a própria biblioteca. Abrir outra porta não transfere os dados.

A aplicação lê `oficina-v3` no localStorage. Se a chave não existe, converte `oficina-v2` ou, na ausência dela, `oficina-workflow` com a biblioteca inicial. Se nenhuma existe, cria os exemplos. O processo valida o conteúdo antes de gravar a nova chave. Não sobrescreve as duas chaves antigas. Elas são cópias locais do estado anterior, sem as edições posteriores. Uma instalação antiga que só tinha o workflow não tinha uma biblioteca de recursos personalizados para recuperar.

A abertura da versão 2 do IndexedDB `oficina-projects` cria a coleção `projects` e copia os registros de `folders` na transação de atualização. Preserva a coleção antiga, os identificadores UUID v4 existentes, os identificadores antigos de outro formato em `legacy_id`, as referências de pastas e os registros de instalação. As permissões de leitura e gravação continuam sob controle do navegador. Não há escrita nas pastas durante a migração.

As duas operações são independentes. Se o IndexedDB estiver bloqueado por outra aba, feche-a e recarregue. A conversão dos projetos poderá ser retomada sem gerar uma nova biblioteca.

## Modelos HM e centralização de skills nos agentes

O campo local `hm_initialized` em `oficina-v3` registra que a biblioteca já recebeu os modelos HM, e `agents_centralized` registra a associação inicial única das skills recorrentes aos agentes padrão (`pesquisador-ux`, `avaliador-ux`, `designer-ui`, `especialista-acessibilidade`, além dos agentes HM) sem sobrescrever agentes que já possuíam vínculos personalizados nem etapas de workflows já salvos. A Oficina grava os marcadores junto com os modelos e os vínculos. Se a gravação falhar, a próxima abertura pode tentar novamente. Editar, desvincular, renomear ou excluir modelos após a inicialização mantém os marcadores e respeita as escolhas do usuário. Uma biblioteca independente recebe seu próprio conjunto, e a restauração a partir do Cofre na nuvem preserva exatamente os vínculos `agent_skills` restaurados.

O Cofre não registra informação suficiente para distinguir um backup anterior à centralização de uma remoção intencional posterior. Portanto, ao restaurar, a Oficina mantém os vínculos armazenados e não adiciona associações automaticamente. Revise os agentes restaurados. No editor do agente, use **Adicionar skills sugeridas** para incluir as sugestões disponíveis ainda não vinculadas e salve o agente para confirmar. O mesmo vale para agentes que já têm uma parte das skills sugeridas. As alterações passam a valer nas instalações existentes após reinstalar os workflows.

Bibliotecas anteriores não registravam o histórico de exclusões. Na primeira abertura sem marcador, a Oficina considera o conjunto já instalado se encontrar ao menos uma skill ou um agente com as instruções originais e o mesmo nome ou descrição. Isso preserva um conjunto parcialmente excluído ou renomeado. Um modelo idêntico importado manualmente também pode ser reconhecido. Se não restar nenhum registro reconhecível, a Oficina adiciona os modelos ausentes uma vez, mantendo os registros de mesmo nome.

## Integridade e recuperação

- Não limpe o armazenamento do site. Uma limpeza remove as cópias locais também.
- Se a biblioteca aparecer vazia, confira primeiro a origem e o perfil. Não combine versões diferentes copiando uma chave sobre outra.
- Em caso de JSON inválido ou falta de espaço, preserve os dados da origem. No DevTools, em Application → Local Storage, copie os valores das chaves existentes (`oficina-v3`, `oficina-v3-backup`, `oficina-v2` e `oficina-workflow`) para arquivos separados em local privado. Confira também Application → IndexedDB → oficina-projects. O JSON não substitui os handles de pastas.
- Para inspecionar uma cópia antiga, use um perfil de teste isolado. Carregue apenas a chave antiga nesse perfil antes da primeira inicialização do aplicativo e valide contagens, nomes e dependências. Uma reconversão gera novos IDs. Não faça essa operação por cima de uma biblioteca já migrada.
- Se outra aba tiver gravado uma versão mais nova, a aplicação recusa salvar a cópia desatualizada. Copie o conteúdo em edição antes de recarregar. Isso não é sincronização simultânea entre abas.
- Referências ausentes ou ambíguas permanecem em `unresolved` até a seleção correta no editor. A exportação do fluxo é bloqueada enquanto houver pendências. Instalações antigas sem correspondência inequívoca permanecem no registro local do projeto.

## Contrato de dados

Cada linha possui `id` UUID v4 e `created_at`, `updated_at` como instantes ISO 8601 UTC, destinados a colunas `timestamptz`. Para registros sem histórico, as datas começam no instante da migração. Renomear não altera a chave. As referências usam UUIDs. Trocar de fluxo não altera o histórico de edição.

| Tabela proposta | Campos de negócio |
| --- | --- |
| skills | name, description, instructions |
| personas | name, description, instructions, profile (JSONB opcional) |
| workflows | name, description |
| projects | name |
| agents | name, description, instructions, avatar_color |
| agent_skills | agent_id, skill_id |
| workflow_steps | workflow_id, position, title, agent_id, skill_id, persona_id, role, deliverable_type, deliverable_notes, tone, x, y |
| workflow_step_dependencies | step_id, depends_on_id |
| project_workflows | project_id, workflow_id, path (identificador relativo da instalação) |

`src/supabaseRows.js` contém uma transformação pura para as nove tabelas. Recebe o snapshot v3, os registros locais de projetos e o ID do usuário autenticado. Inclui `owner_id` e mantém os UUIDs. Não envia dados. Exclui handles, hashes locais, campos legados e seleção atual do editor. Os IDs dos recursos vinculados são opcionais nas etapas em rascunho.

Personas anteriores continuam sem `profile` até serem editadas. O campo `instructions` mantém o texto original combinado e recebe os objetivos em novos perfis. O objeto `profile` aceita apenas os campos de texto definidos em `src/personaFields.js`. A conversão futura para o banco inclui as notas do perfil. A compilação de workflows omite essas notas.

A coleção opcional `agent_skills` registra vínculos diretos. Bibliotecas v3 anteriores começam sem vínculos diretos e mantêm as escolhas de cada etapa. Insira os vínculos após os agentes e as skills.

`src/cloudSync.js` e `src/CloudVault.jsx` utilizam `src/supabaseRows.js` para sincronizar a biblioteca com o Cofre Pessoal no Supabase em 3 fases (remoção de filhos obsoletos → `upsert` das nove tabelas em ordem de chaves estrangeiras → remoção de raízes obsoletas e conferência de contagens por `owner_id`), gravando antes uma cópia local de recuperação em `oficina-v3-backup`. Na restauração (`snapshotFromCloud`), apenas as colunas permitidas são importadas, os instantes `timestamptz` são normalizados para ISO 8601 UTC (`Z`) e o snapshot é validado com `validateSnapshot` antes de substituir `oficina-v3`. Consulte [configuração da Fase 3.0](supabase-fase-3.0.md).

## Verificação

Execute `npm.cmd test` para validar a conversão, preservação, reabertura, conflitos e mapeamento de tabelas. Execute `npm.cmd run build` para conferir o aplicativo.
