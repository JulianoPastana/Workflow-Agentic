# Oficina · Validação local de Personas

## Persistência dos modelos HM

Repeti a migração com os módulos `src/main.js` e `src/storage.js` da revisão Git `9dbfdc4`, carregados em memória no Vite. Após abrir a biblioteca com o código atual, comparei por UUID e igualdade profunda os 17 registros originais. Permaneceram íntegros um workflow, três etapas, duas dependências, quatro skills, três personas e quatro agentes. A versão anterior não tinha vínculos diretos no exemplo inicial. Nenhum dado do perfil de trabalho foi utilizado.

No Chrome 159.0.8154.108 em http://127.0.0.1:5207/, a biblioteca nova recebeu seis vínculos entre agentes e skills. Pela interface, excluí o agente engenheiro-software e a skill hm-engineer, e renomeei auditor-seguranca para meu-auditor e hm-security para minha-seguranca. Após recarregar, o conteúdo completo da biblioteca permaneceu idêntico ao salvo. Os dois UUIDs foram mantidos e restaram cinco vínculos. Quatro testes em `tests/storage.test.js` cobrem também exclusão integral, bibliotecas independentes, migração sem marcador, homônimos e falha de gravação.

## Personas e workflows

Em uma rodada complementar no Chrome 159 em http://127.0.0.1:5195/, inspecionei a captura da biblioteca em grade a 375 × 812. O título, as ações, a busca, a ordenação e os cartões ficaram dentro da tela. Após remover as referências na cópia v3 de teste e recarregar, usei o menu da Gestora ocupada e confirmei a exclusão. Restaram apenas analista-iniciante e cliente-cauteloso no armazenamento. A remoção dos vínculos foi preparada nos dados de teste.

Em 20/12/2026, usei Chrome 159.0.8154.108 em perfis temporários, Playwright Core e Vite 8.4.4 em http://127.0.0.1:5191/. Código local sobre `9dbfdc4`, com mudanças sem commit. Executei scripts temporários via `node` com `createServer` do Vite e `chromium.launch({channel:'chrome'})`. O servidor inicial em 5187 foi inacessível a partir do Chrome. A origem de trabalho e o Supabase ficaram fora dos ensaios.

| Cenário e expectativa | Evidência observada | Limite |
| --- | --- | --- |
| 1. Preservar v3 e completar modelos | Na cópia sintética sem profile e sem HM, comparei cada registro anterior por igualdade profunda após recarregar. Todos permaneceram, inclusive IDs e dependências. A biblioteca nova permaneceu igual após recarga. Engenharia, segurança e QA receberam a respectiva skill HM. Deploy recebeu deploy, segurança e QA. | Não usei dados reais nem uma captura histórica. |
| 2. Reutilizar personas | Criei Maria QA manualmente e Joana QA por texto livre, editei idade e dupliquei Maria com UUID próprio. Exportei 108 bytes e reimportei em outro contexto. Nome, descrição, objetivos, idade 35, cor mint e notas QA notas coincidiram. Nome repetido, YAML quebrado e arquivo de 1.048.577 bytes exibiram avisos específicos. A segunda biblioteca passou de três para quatro perfis após o arquivo válido. | Campos opcionais restantes sem preenchimento. |
| 3. Navegar e descartar | A 360 × 760 com movimento reduzido e toque emulado, toquei em Lista, busquei xxx e limpei a busca sem resultados. A largura do documento foi 360. Escape e Descartar mantiveram idade 35 e devolveram foco ao botão Maria QA. Com teclado, End e Enter em ordenação mostraram Mais usadas e Gestora ocupada primeiro. Sem personas apareceu Sua biblioteca está vazia. | Sem aparelho físico, leitor de tela ou inspeção visual por captura. |
| 4. Vincular e proteger | Simulei QuotaExceededError em Storage.setItem no perfil temporário. QA perfil ficou no editor. Após restaurar a gravação, salvei na primeira etapa e mudei de simula para contexto. O painel mostrou validar-feature, etapa 1 e uso como referência. Excluir Gestora ocupada mostrou Persona em uso e apontou o workflow. | Não confirmei exclusão após remover todos os vínculos. |
| 5. Compilar dependências | Na cópia local, associei ao agente da etapa 2 a própria analise-heuristica e sintese-de-pesquisa. No download, a primeira apareceu uma vez na etapa e a segunda como opcional. A etapa 3 pediu entregas 1 e 2. QA NOTAS ficou fora do arquivo. Sem agente, o download exibiu aviso para revisar a etapa 1. | Vínculos múltiplos montados na fixture. A execução pelo Codex é outro cenário. |

O comando `rg 'TODO|console.error|sk-ant-|sk_live_|AKIA|password=' src` não encontrou ocorrências. O lockfile consta em Git. `npm.cmd audit --offline` retornou zero, sem comprovação de dados atualizados. Não há scripts de lint ou tipos. Os ensaios acima não certificam a linha de base completa nem substituem aprovação de produto.
