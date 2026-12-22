---
name: hyperframes
description: Create HTML-based video compositions in HyperFrames with timed scenes, media, captions and GSAP motion. Use for video, not routine product UI.
---

# HyperFrames — versão portátil

Use apenas para conteúdo de vídeo HTML/HyperFrames. O HTML é a fonte de verdade; o framework sincroniza clips, mídia e timeline. Não use estas regras como padrão de animação de interfaces do produto.

## Antes de compor

1. Defina arco narrativo, momentos, duração, ritmo e trilhas de vídeo/áudio/caption.
2. Antes de escrever HTML, encontre `DESIGN.md`, `visual-style.md` ou direção visual explícita. Paleta e tipografia precisam vir de uma dessas fontes. Se não existir, pergunte mood, canvas claro/escuro e referências/brand colors/fonts.
3. Construa primeiro o frame mais visível de cada cena como HTML/CSS estático. Depois adicione animação.

## Contrato essencial

- Todo clip precisa de `id`, `data-start`, `data-track-index`; imagem/div/composição também precisa de duração.
- Composição raiz usa `[data-composition-id]` direto no body; subcomposição usa `<template>`.
- Timelines começam pausadas, são registradas sincronicamente em `window.__timelines[id]`; framework controla playback e duração vem de `data-duration`.
- Vídeo é `muted playsinline`; áudio fica em elemento separado.
- Layout deve fluir com flex/grid e padding. Use absolute positioning para decoração, não para o container principal.
- Nada de `Math.random()`, `Date.now()`, timeline assíncrona ou `repeat:-1`. Não anime `display`, `visibility` ou playback de mídia.
- Evite `<br>` forçado em texto dinâmico; permita wrap ou sizing compatível.
- Motion de vídeo deve ser determinístico e seekable. Use `transform`/`opacity`, limpe tweens quando adequado e não anime a mesma propriedade simultaneamente em timelines diferentes.
- Multi-cena precisa de transição. Entradas devem ser legíveis; não deixe a cena sair vazia antes da transição.
- Verifique overflow e contraste em frames representativos e resoluções do vídeo. Não declare lint/validate/inspect aprovado sem executar os comandos HyperFrames disponíveis.

## Limite desta versão

Esta cópia não contém `house-style.md`, presets, padrões de composição nem referências de captions, TTS, áudio reativo e transições. Para esses padrões e para executar o pipeline HyperFrames completo, use a skill original e o CLI no ambiente que tenha as referências e dependências necessárias.
