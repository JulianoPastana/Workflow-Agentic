# Etapa 2.13 · Cenário 7 · Invocação nominal confirmada com gravação assistida

Em 20/12/2026, um agente Codex da sessão da Oficina (base 9dbfdc4) leu AGENT_CONTEXT.md, README.md e a instalação manual em `Portfolio - Juliano/.agents/skills/revisao-portfolio/SKILL.md` na branch dev, revisão 845558d. A análise foi estática, sem navegador e sem alterações no site.

| Critério | Observado |
| --- | --- |
| Descoberta automática pelo nome | O catálogo local do Codex CLI 0.167.2, consultado via `skills/list` com recarga na raiz do portfólio, retornou `revisao-portfolio` habilitada no caminho instalado, sem erros de catálogo. As duas primeiras execuções usaram leitura explícita na sessão da Oficina. A terceira invocou a skill pelo nome no portfólio. |
| Dependências | Emil está na pasta local. Síntese de pesquisa não aparece como pasta separada ali. As duas instruções incorporadas bastaram para estes briefings. |
| Entrega encadeada | Nas duas primeiras execuções, o agente gravou e releu a etapa 1 antes de redigir a etapa 2. Na terceira, a síntese usou as recomendações da primeira etapa na mesma resposta, antes da gravação assistida. |
| Preservação | Os dois arquivos canônicos já existiam. O agente escolheu subpastas novas e usou gravação exclusiva. O workflow pede preservação, mas não define o nome alternativo. |

Sob `Portfolio - Juliano/resultados/revisao-portfolio/`, cada pasta contém `etapa-1.md` e `etapa-2.md`. Os prefixos SHA-256 abaixo seguem essa ordem. Os hashes completos dos originais permaneceram iguais antes e depois das duas execuções. Os da primeira execução permaneceram iguais após a segunda.

| Pasta | Assunto retomado na síntese | Etapa 1 | Etapa 2 |
| --- | --- | --- | --- |
| Raiz | Entregas anteriores preservadas | ABE380E0AC39 | DC4E47A899F1 |
| execucao-01 | Diferenciar o perfil do Behance dos cases internos | 0551781A2576 | 9AE42CE5C3CC |
| execucao-02 | Leitura das especialidades em telas sem hover | 768FCE379EBA | 9823CFF39A53 |
| execucao-03 | Acesso ao contato após os projetos e convite para enviar a primeira mensagem | 00264CDFADFC | 2EBC7DAA4A46 |

## Invocação direta de 20/12/2026

Na raiz do portfólio, a entrada de `codex.cmd exec --sandbox workspace-write --ephemeral -` começou com `$revisao-portfolio` e pediu uma análise estática da clareza do contato na home. O prompt omitiu o conteúdo e o caminho da skill, os nomes dos agentes e os títulos das etapas. A resposta reproduziu exatamente “Revisar interface do portfólio” com product-designer e “Sintetizar e priorizar recomendações” com redator. As duas recomendações da primeira etapa foram priorizadas na segunda.

O shell interno falhou com `registered Core launch requires an installed app`. A tentativa com o CLI do aplicativo também falhou. Forneci AGENT_CONTEXT.md, README.md, src/pages/index.astro e src/components/Contact.astro pela entrada padrão. As duas entregas vieram na mesma resposta. O chamador gravou cada uma em arquivo novo com `FileMode.CreateNew`. Conferi os SHA-256 completos dos seis arquivos anteriores e todos permaneceram iguais. Esta rodada confirma a invocação nominal e o encadeamento textual. A leitura e a gravação autônomas pelo shell do CLI no Windows continuam sem comprovação.

Esta verificação usa a instalação manual anterior. A instalação direta pela Oficina pertence ao cenário 6.
