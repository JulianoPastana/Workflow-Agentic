# Oficina · Migração local e preparação para o Supabase

## Primeira abertura

Use o mesmo navegador, perfil, protocolo, host e porta em que os dados foram cadastrados. Feche as abas que ainda executam a versão antiga antes de voltar a editar. Cada origem tem a própria biblioteca. Abrir outra porta não transfere os dados.

A aplicação lê `oficina-v3` no localStorage. Se a chave não existe, converte `oficina-v2` ou, na ausência dela, `oficina-workflow` com a biblioteca inicial. Se nenhuma existe, cria os exemplos. O processo valida o conteúdo antes de gravar a nova chave. Não sobrescreve as duas chaves antigas. Elas são cópias locais do estado anterior, sem as edições posteriores. Uma instalação antiga que só tinha o workflow não tinha uma biblioteca de recursos personalizados para recuperar.

A abertura da versão 2 do IndexedDB `oficina-projects` cria a coleção `projects` e copia os registros de `folders` na transação de atualização. Preserva a coleção antiga, os identificadores UUID v4 existentes, os identificadores antigos de outro formato em `legacy_id`, as referências de pastas e os registros de instalação. As permissões de leitura e gravação continuam sob controle do navegador. Não há escrita nas pastas durante a migração.

As duas operações são independentes. Se o IndexedDB estiver bloqueado por outra aba, feche-a e recarregue. A conversão dos projetos poderá ser retomada sem gerar uma nova biblioteca.

## Integridade e recuperação

- Não limpe o armazenamento do site. Uma limpeza remove as cópias locais também.
- Se a biblioteca aparecer vazia, confira primeiro a origem e o perfil. Não combine versões diferentes copiando uma chave sobre outra.
- Em caso de JSON inválido ou falta de espaço, preserve os dados da origem. No DevTools, em Application → Local Storage, copie os valores das três chaves existentes para arquivos separados em local privado. Confira também Application → IndexedDB → oficina-projects. O JSON não substitui os handles de pastas.
- Para inspecionar uma cópia antiga, use um perfil de teste isolado. Carregue apenas a chave antiga nesse perfil antes da primeira inicialização do aplicativo e valide contagens, nomes e dependências. Uma reconversão gera novos IDs. Não faça essa operação por cima de uma biblioteca já migrada.
- Se outra aba tiver gravado uma versão mais nova, a aplicação recusa salvar a cópia desatualizada. Copie o conteúdo em edição antes de recarregar. Isso não é sincronização simultânea entre abas.
- Referências ausentes ou ambíguas permanecem em `unresolved` até a seleção correta no editor. A exportação do fluxo é bloqueada enquanto houver pendências. Instalações antigas sem correspondência inequívoca permanecem no registro local do projeto.

## Contrato de dados

Cada linha possui `id` UUID v4 e `created_at`, `updated_at` como instantes ISO 8601 UTC, destinados a colunas `timestamptz`. Para registros sem histórico, as datas começam no instante da migração. Renomear não altera a chave. As referências usam UUIDs. Trocar de fluxo não altera o histórico de edição.

| Tabela proposta | Campos de negócio |
| --- | --- |
| skills, personas | name, description, instructions |
| workflows | name, description |
| projects | name |
| agents | name, description, instructions, avatar_color |
| agent_skills | agent_id, skill_id |
| workflow_steps | workflow_id, position, title, agent_id, skill_id, persona_id, role, tone, x, y |
| workflow_step_dependencies | step_id, depends_on_id |
| project_workflows | project_id, workflow_id, path (identificador relativo da instalação) |

`src/supabaseRows.js` contém uma transformação pura para as nove tabelas. Recebe o snapshot v3, os registros locais de projetos e o ID do usuário autenticado. Inclui `owner_id` e mantém os UUIDs. Não envia dados. Exclui handles, hashes locais, campos legados e seleção atual do editor. Os IDs dos recursos vinculados são opcionais nas etapas em rascunho.

A coleção opcional `agent_skills` registra vínculos diretos. Bibliotecas v3 anteriores começam sem vínculos diretos e mantêm as escolhas de cada etapa. Insira os vínculos após os agentes e as skills.

Antes de conectar, criar tabelas, chaves estrangeiras, controle de acesso por proprietário e autenticação. Validar a identidade no servidor. Inserir recursos, fluxos e projetos antes das etapas, e estas antes das dependências. Sincronização, resolução de conflitos e exclusões remotas continuam fora do escopo desta versão.

## Verificação

Execute `npm.cmd test` para validar a conversão, preservação, reabertura, conflitos e mapeamento de tabelas. Execute `npm.cmd run build` para conferir o aplicativo.
