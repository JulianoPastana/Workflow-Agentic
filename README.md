# Flow Agents

Flow Agents organiza os agentes, skills e passagens de contexto usados na rotina de design e desenvolvimento de produto. É uma ferramenta local: não chama modelos, não envia projetos para serviços externos e não precisa de conta.

## Como a rotina se organiza

O workspace começa com três papéis:

- **Designer de Produto** organiza o problema, a copy, o fluxo e a direção visual antes da implementação.
- **Design Engineer** inspeciona o projeto, a stack e os componentes; constrói a partir do Figma ou explora uma primeira versão direto no código.
- **Revisor** compara a entrega com o contexto, procura falhas reproduzíveis e encaminha os ajustes.

O Studio traz dois caminhos editáveis: ideia ao protótipo e Figma ao código. Eles descrevem etapas, entregas, decisões humanas e retornos. A pessoa escolhe qual agente chamar e conduz a conversa na ferramenta de IA.

Em **+ Caminho**, há três modelos opcionais que reutilizam a equipe existente. Eles cobrem revisão de uma interface, criação ou ajuste no Figma e preparação de escopo e proposta. Os modelos só entram no workspace quando adicionados.

Use **Preparar trabalho** no caminho escolhido para informar briefing, referências, decisões de stack e se o projeto é novo. Escolha entre análise, edição no Figma ou implementação em código e o ambiente de destino. O Studio gera instruções com as etapas, conexões, decisões humanas e os papéis utilizados. Copie para a conversa do projeto. Os arquivos de skills precisam estar instalados e as integrações precisam estar disponíveis nesse ambiente.

O briefing é um rascunho local por caminho e fica separado do JSON da equipe. Ele pode incluir a entrega de uma rodada anterior para dar continuidade ao trabalho. A interface não executa o pedido ao gerar ou copiar as instruções.

Você também pode criar agentes adicionais e personas sintéticas para um caminho. O perfil de persona pede que o agente separe o que foi fornecido do que é hipótese e não apresente simulação como pesquisa real.

O catálogo contém as skills fornecidas para esta rotina. Skills portáveis são copiadas para o projeto quando associadas a um agente. Skills que dependem de plugins aparecem como integrações externas. `blender-product-fidelity` fica na biblioteca sem associação inicial; associe quando um trabalho pedir Blender. Anatomy, HyperFrames e GSAP ficam sob demanda.

## Executar localmente

A versão publicada na Vercel usa npm run build e entrega o Studio estático, com skills locais e um pacote CLI para instalação. Não requer Supabase ou variáveis de ambiente. Consulte [publicação e recuperação](docs/PUBLICACAO-VERCEL.md).

Requer Node.js 22 ou mais recente. Se usar a cópia local deste workspace no Windows:

```powershell
$env:Path = (Join-Path (Get-Location) ".tools\node") + ";" + $env:Path
npm run dev
```

Abra <http://127.0.0.1:4310>. O servidor escuta apenas em localhost. O Studio guarda rascunhos no `localStorage` e carrega arquivos de skills do próprio servidor local quando você exporta.

Recursos de skills importadas ficam no IndexedDB para sobreviver ao recarregamento sem ocupar o limite do localStorage. Exporte o JSON para manter uma cópia portátil. O armazenamento do navegador depende da origem, incluindo endereço e porta.

## Exportar e instalar em um projeto

1. No Studio, associe as skills que o projeto deve ter disponíveis e escolha Codex, Claude Code, Antigravity ou Markdown genérico.
2. Exporte `flow-agents.json` e copie o arquivo para a raiz do projeto de destino.
3. Rode o comando mostrado em **Levar ao projeto**. A partir de outro diretório, use o caminho ao CLI deste workspace:

   ```powershell
   node "C:\caminho\para\Agents - Flow\packages\cli\bin\flow-agents.mjs" install .\flow-agents.json --target=codex,claude
   ```

O CLI gera os arquivos dos agentes e instala skills portáveis nos caminhos reconhecidos por cada ferramenta. O JSON e um guia de handoffs ficam em `.flow-agents/`. Integrações externas permanecem anotadas nos prompts; os arquivos do plugin não são fabricados nem copiados.

Os destinos são:

- Codex: `.codex/agents/*.toml` e `.agents/skills/<skill>/`.
- Claude Code: `.claude/agents/*.md` e `.claude/skills/<skill>/`.
- Antigravity: `.agents/agents/*.md` e `.agents/skills/<skill>/`.
- Genérico: `agents/*.md` e `.flow-agents/skills/<skill>/`.

O CLI rejeita destinos fora do projeto e links simbólicos. Arquivos existentes bloqueiam a escrita; use `--force` somente quando quiser substituí-los. `--dry-run` lista os arquivos planejados.

O pacote ainda não foi publicado no npm, então o comando `npx flow-agents-cli` ainda não está disponível. O comando local mostrado pelo Studio funciona neste workspace.

## Comandos do CLI

```powershell
node packages/cli/bin/flow-agents.mjs init
node packages/cli/bin/flow-agents.mjs validate .\flow-agents.json
node packages/cli/bin/flow-agents.mjs install .\flow-agents.json --target=codex,claude --dry-run
```

`init` cria um bundle completo com os arquivos das skills portáveis associadas no modelo inicial. `validate` verifica a configuração. `install` materializa agentes e skills no projeto atual.

## Estrutura

- `apps/studio/public`: interface local, acessível por teclado e ponteiro.
- `packages/core/src/workflow.mjs`: schema, catálogo, papéis, caminhos e adaptadores.
- `packages/core/src/routines.mjs`: modelos opcionais e geração das instruções por rodada.
- `packages/core/src/skill-files.json`: inventário explícito dos arquivos permitidos da biblioteca.
- `packages/core/skill-library`: skills portáveis copiadas para distribuição local.
- `packages/cli/bin`: CLI de inicialização, validação e instalação.
- `scripts/serve.mjs`: servidor localhost com lista explícita de recursos.
- `PRODUCT.md`, `ARCHITECTURE.md` e `MEMORY.md`: decisões do produto e do projeto.
