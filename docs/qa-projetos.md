# Etapa 2.13 · Projetos

Em 20/12/2026, usei Chrome 159.0.8154.108 em perfil temporário, Vite em http://127.0.0.1:5195/ e alterações locais sobre `9dbfdc4`. A biblioteca de trabalho ficou intacta. O seletor foi substituído por uma função que retorna diretórios do sistema de arquivos privado da origem (OPFS). Os arquivos, as gravações e o IndexedDB foram reais nesse ambiente.

| Ação e expectativa | Resultado observado |
| --- | --- |
| Instalar validar-feature em Alfa e repetir sem alteração | Primeiro instalado, depois já atualizado |
| Trocar o conteúdo por externo e reinstalar | Aviso de conflito e conteúdo externo preservado |
| Instalar em Beta sem afetar Alfa | Beta recebeu o Markdown integral e Alfa manteve externo |
| Comparar com a saída manual | O conteúdo do Blob gerado em Baixar skill do Codex coincidiu com o arquivo em Beta e continha a orientação execucao-01 |
| Simular permissão negada | Antes, o sucesso anterior continuava visível. Após a correção, a mensagem antiga sumiu e a tela orientou vincular a mesma pasta e permitir gravação |
| Importar uma pasta com uma skill em subpasta | A prévia mostrou nome e descrição. Após marcar e confirmar, a tela informou a inclusão |
| Inspecionar a 375 × 812 | Botões empilhados com 44 px de altura, sem rolagem horizontal. O campo de resultado vazio deixou de ocupar espaço |

## Rodada complementar no Windows

Em 20/12/2026, executei um script temporário com `node --input-type=module`, Vite em http://127.0.0.1:5277/, Playwright Core e Chrome 159.0.8154.108 com perfil temporário. O PowerShell e o Windows UI Automation atuaram nos controles do seletor e do navegador desse processo. O navegador recusou selecionar uma pasta do TEMP do Windows. Usei diretórios descartáveis criados na raiz da Oficina para a instalação nativa e removi esses diretórios ao terminar. Não substituí o seletor nem os métodos de permissão nesta rodada.

| Antes | Depois | Por quê |
| --- | --- | --- |
| Apenas comparação do Blob | Salvei o download SKILL.md e copiei por script para Manual/.agents/skills/validar-feature/SKILL.md. Os 2.554 caracteres coincidiram com o arquivo instalado pelo navegador | Confirma o caminho manual em disco, sem depender do Explorador |
| Seletor simulado | Selecionei qa-alfa-9Jaexz no diálogo do Windows, permiti a edição e instalei validar-feature. Ao repetir, apareceu “já estava atualizado” | Confirma vínculo, gravação e reinstalação nativos |
| Permissão negada simulada | Fechei a aba e reabri a origem no mesmo contexto. O acesso voltou a prompt. Ao tentar instalar e escolher Não permitir no Chrome, apareceu a orientação de vincular novamente. Após selecionar a mesma pasta e permitir, queryPermission retornou granted e a reinstalação confirmou o conteúdo atualizado | Confirma perda de acesso de sessão, recusa explícita e recuperação. Não alterei ACLs do Windows nem configurações permanentes do navegador |
| Conflito em OPFS | Gravei externo no arquivo real e repeti a instalação. A interface avisou que preservou o arquivo e a leitura confirmou externo | Confirma proteção em disco |

A independência entre Alfa e Beta foi exercitada na rodada OPFS. O portfólio usou a instalação manual anterior. A aprovação de produto cabe ao responsável pela Oficina.

A suíte Node passou com 20 testes após a mudança dos modelos HM, incluindo três sobre profundidade, falhas e interrupção da leitura. O build passou. Não há scripts de lint ou verificação de tipos.
