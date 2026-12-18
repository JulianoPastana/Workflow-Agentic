# Oficina — Workflow Studio

Plataforma visual em desenvolvimento para organizar Skills, Agentes, Personas Sintéticas e Workflows de pesquisa e design.

## Rodar localmente

```bash
npm install
npm run dev
```

## Estado atual

- O canvas apresenta um workflow de demonstração com entrevista sintética, análise heurística e relatório final.
- É possível selecionar etapas, alterar nome/agente/persona/skill, adicionar e remover etapas, ajustar zoom e salvar no `localStorage` do navegador.
- Skills, agentes e personas têm conteúdo demonstrativo fixo. A criação e edição dessas bibliotecas ainda não existe.
- A exportação prepara um Markdown de referência; não é uma skill executável do Codex.
- O protótipo não chama Claude, Codex ou outros modelos, e ainda não produz resultados de execução.

O projeto é local-first. Não depende do ambiente na nuvem do Codex/ChatGPT.
