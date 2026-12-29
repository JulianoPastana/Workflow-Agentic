# Publicação na Vercel

Esta versão usa hospedagem estática e armazenamento local no navegador. Não usa Supabase, contas ou chamadas de modelo.

## Branches

- Backup da aplicação anterior em backup/pre-studio-local-2026-12-28.
- Commit preservado 9625d67e5b6f607ae9e074ce9d3c99833da38b31.
- Implementação nova em feat/workflow-agentic-local-first.
- Produção acompanha main pela integração existente com a Vercel.

## Build

Execute npm ci, npm run check e npm run build com Node.js 22 ou superior. O build gera dist a partir dos arquivos explícitos da interface, módulos compartilhados e manifesto de skills. O npm pack produz o CLI distribuído em downloads no mesmo site. Nenhuma variável de ambiente é necessária.

vercel.json define framework nulo, saída dist, headers e comando de build. O servidor de desenvolvimento continua restrito ao localhost. A Vercel entrega os arquivos estáticos e não inicia esse servidor.

O endpoint estático install-info contém apenas a URL relativa do pacote CLI. O diálogo de instalação gera um comando npx usando o domínio atual. Exporte flow-agents.json e execute o comando na pasta do projeto para instalar a equipe e as skills selecionadas. O npm baixa o pacote do próprio site.

## Dados e recuperação

Os rascunhos da nova ferramenta ficam no localStorage e os recursos importados no IndexedDB. Há isolamento por navegador, dispositivo, endereço e porta. Exporte JSON regularmente para backup ou transferência.

O código novo não lê nem remove as chaves de armazenamento da aplicação anterior. A publicação não migra automaticamente a biblioteca pessoal do Cofre. O Supabase anterior deve ser preservado até que os dados antigos sejam considerados dispensáveis.

Para recuperar a versão antiga, reverta o commit de substituição em main ou publique novamente a branch de backup. Se o projeto ainda mantiver um deployment antigo disponível, a recuperação também pode usar os controles de rollback da Vercel. Como a configuração antiga usa Supabase, preserve sua configuração de ambiente para esse cenário.

## Verificação anterior à publicação

O build e as verificações de sintaxe passaram. O build estático foi servido em localhost e verificado no Chrome com perfil temporário. Foram exercitados o comando de instalação, preparação de trabalho, modelos, restauração de recurso customizado após reload, exportação e largura mobile. Os quatro adaptadores também foram verificados com as skills completas.

## Publicação realizada

O PR #8 foi integrado à main no commit 5187787d3a1f3f4b351a66605c992095e0b028c1. A Vercel concluiu o deploy e o endereço https://thats-flow-agents.vercel.app foi verificado no Chrome sem autenticação. A validação incluiu instruções, modelos, reload, exportação e mobile.

A conferência adicional do pacote publicado identificou que o npm omitia anatomy/.gitignore. A versão 0.1.1 preserva seu conteúdo por um arquivo de origem gitignore.txt e mantém o destino original no bundle. O manifesto interno usa sourcePath para essa correspondência. O build também verifica que todos os recursos do manifesto estão realmente no pacote npm. O pacote corrigido passou por init, validate e instalação dos quatro destinos, com 659 arquivos.

O acesso temporário de automação criado para validar o preview foi revogado depois da conferência. A autenticação pessoal da Vercel e a proteção dos previews foram preservadas.
