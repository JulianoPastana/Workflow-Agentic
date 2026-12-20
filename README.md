# Oficina — Workflow Studio

Na primeira vez ou após atualizar as dependências, execute `npm.cmd ci` na pasta do projeto. No Windows, inicie com `npm.cmd run dev:local` e abra http://localhost:4173. O projeto foi testado com Node.js 24. Em outros sistemas, use `npm` no lugar de `npm.cmd`.

Se já usa outra porta, mantenha o endereço original para acessar os dados salvos. Por exemplo, para a porta 5174, use `npm.cmd run dev -- --host localhost --port 5174 --strictPort`. Portas diferentes e os nomes localhost e 127.0.0.1 têm armazenamentos separados.

Se o Vite indicar outra instância em execução, abra o endereço informado. Para reiniciar após mudanças na configuração, encerre os servidores antigos da Oficina com Ctrl+C nos respectivos terminais antes de iniciar novamente. Não limpe os dados do site.

## PRD e roadmap

Consulte o [PRD geral da Oficina](docs/PRD-oficina-workflow-studio.prd) para o escopo entregue, as decisões de produto e as próximas etapas.

## Dados locais

A migração para UUIDs e datas em UTC ocorre na primeira abertura da versão atual em cada origem. As chaves antigas continuam no navegador. Consulte [migração local, recuperação e contrato de dados do Supabase](docs/migracao-local-v3.md). Nenhum dado é enviado para a nuvem.

## Componentes e biblioteca de Skills

A Oficina usa Vite, Tailwind e componentes locais do shadcn/ui em `src/components/ui`. A configuração fica em `components.json`, e as cores e estilos compartilhados em `src/theme.css`. A biblioteca, os campos do editor e os controles dos workflows usam React, preservando o canvas e a integração com pastas locais em JavaScript.

Na biblioteca, clique no título ou no card para ler a skill. Use o menu de três pontos para editar, duplicar, exportar ou excluir. Remova vínculos com workflows antes de excluir. O arquivo exportado contém os campos `name` e `description` e o corpo Markdown. Outros metadados, scripts e anexos do arquivo original não são armazenados.

## Revisão de design

1. Em Workflows, crie um fluxo chamado revisao-checkout e informe o objetivo.
2. Nomeie a primeira etapa Revisar interface. Escolha product-designer e revisao-figma. Você também pode cadastrar um método ou papel direto no painel.
3. Adicione uma etapa de síntese com redator e sintese-de-pesquisa. Em Receber resultados de, marque a revisão. Somente etapas anteriores podem ser entradas. Arrastar muda a posição visual.
4. Baixe SKILL.md no resumo e coloque em `.agents/skills/revisao-checkout/SKILL.md` no projeto de destino. Revise o arquivo antes de versionar. O download é uma cópia e precisa ser atualizado após edições.
5. Abra o projeto no Codex e peça “$revisao-checkout Revise o pagamento pelo celular. O objetivo é reduzir erros de preenchimento. Use o frame [link] e o design system do projeto.” Com o MCP do Figma autorizado, o Codex pode consultar o frame. Sem acesso, anexe uma captura.
6. Confira as entregas em resultados/revisao-checkout/. A skill descreve papéis para uma sessão de IA. A Oficina não inicia modelos nem sincroniza resultados.

Personas geram hipóteses sintéticas. Valide com pessoas reais antes de tratar essas hipóteses como evidência.

## Personas sintéticas

Em Personas, pesquise por nome, ocupação ou características. Abra um cartão para ler o perfil e conferir as etapas que o usam. O menu permite editar, duplicar, exportar ou excluir a persona. Para excluir, remova os vínculos com workflows primeiro.

Crie uma persona manualmente ou use Texto livre para preencher o contexto sem IA. Complete nome, perfil e objetivos antes de salvar. Para reutilizar uma persona, exporte e importe `PERSONA.md` (até 1 MB). O cabeçalho YAML contém `name`, `description` e o objeto opcional `profile` com valores de texto. O corpo contém os objetivos. Revise as notas de origem antes de compartilhar o arquivo.

No workflow, escolha **Usar como referência** para orientar a análise ou **Simular comportamento** para produzir respostas hipotéticas. As notas de origem ficam fora do workflow. Após editar uma persona, exporte ou instale novamente os workflows que usam o perfil.

## Projetos locais

Use Chrome ou Edge em http://localhost:4173. A Oficina usa o seletor de pastas do navegador e guarda os vínculos no IndexedDB desta origem. O navegador pode pedir acesso novamente.

1. Em Projetos, use **Importar arquivos** para escolher um ou mais `SKILL.md`. Em navegadores compatíveis, **Importar pasta de skills** procura na pasta escolhida e até três níveis abaixo dela. Você pode selecionar uma skill ou uma biblioteca como `%USERPROFILE%\.agents\skills` ou `%USERPROFILE%\.codex\skills`. Marque as skills desejadas e confirme. A Oficina ignora nomes repetidos e arquivos acima de 1 MB. A importação copia nome, descrição e instruções. Revise referências a scripts, imagens ou outros arquivos auxiliares antes de usar.
2. Em Workflows, associe as skills às etapas e escolha os agentes.
3. Em Projetos → Vincular pasta, escolha a raiz do projeto de destino. Selecione o projeto e marque os workflows. A instalação cria .agents/skills/<nome>/SKILL.md. Revise o conteúdo antes de incluir o arquivo no Git, especialmente se houver dados de pesquisa.
4. No Codex aberto nessa pasta, invoque $nome-do-workflow seguido do briefing. Para atualizar, instale novamente. A Oficina registra a última instalação e preserva arquivos divergentes editados fora dela. Desvincular ou renomear não apaga instalações anteriores.

## Agentes e skills

Em Agentes → Criar agente, escolha Manual, Texto livre ou Importar arquivo (.md de até 1 MB). Texto livre reaproveita a descrição na revisão, sem chamar IA. A seleção de skills é opcional. No workflow, a skill escolhida na etapa tem prioridade e as demais skills do agente complementam as instruções.

O AGENT.md exportado inclui no cabeçalho YAML a cor (`avatar_color`) e os nomes técnicos das skills, por exemplo `skills: [revisao-figma]`. Ao importar, a Oficina procura nomes exatos na biblioteca e avisa quais ficaram sem vínculo. Para levar as instruções para outra biblioteca, importe primeiro as skills e depois o agente.
