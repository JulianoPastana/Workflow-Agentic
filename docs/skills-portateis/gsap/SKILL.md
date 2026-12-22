---
name: gsap
description: Reference for GSAP tweens and timelines used in HyperFrames video compositions. Use when writing GSAP animation in HyperFrames.
---

# GSAP — versão portátil

Esta skill complementa `hyperframes` em composição de vídeo. Não é regra global de motion para UI.

## Padrões

- Use `gsap.to(target, vars)`, `gsap.from(target, vars)` e `gsap.fromTo(...)` conforme estado atual/entrada/estado explícito. Use nomes camelCase.
- Prefira aliases de transform (`x`, `y`, `scale`, `rotation`) e `autoAlpha` para fade com visibility quando aplicável.
- Para sequências, use `gsap.timeline({paused:true, defaults:{...}})`, posições relativas (`<`, `>`, `+=`) e labels; evite encadear delays difíceis de manter.
- Use `stagger` em grupos; funções de valor para diferenças determinísticas por índice.
- Use ease coerente com peso e intenção. Duração GSAP está em segundos.
- Prefira transform/opacity a width/height/top/left. Restrinja `will-change` a elementos que realmente animam.
- Para movimento guiado por ponteiro repetido, `quickTo()` pode reduzir trabalho; pare/remove listeners e mate animações ao desmontar.
- Use `matchMedia()` para breakpoints e reduced motion quando a composição exigir.
- Guarde referências a tweens/timelines quando precisar controlar playback e faça cleanup de animações fora de cena.

## Contrato HyperFrames

Timelines ficam paused, são registradas em `window.__timelines[id]` e construídas sincronamente. Não use loops infinitos; calcule repetições finitas com base na duração. Nunca controle play/pause/seek de áudio ou vídeo, pois o framework é dono da mídia. Evite conflitos de propriedades entre timelines.

## Limite desta versão

Este resumo não substitui documentação da versão GSAP instalada. Confirme APIs e compatibilidade no projeto; não adicione dependências nem alegue validação sem executar a ferramenta disponível.
