---
name: break-ui
description: Stress-test interface states with plausible worst-case data, report every break and propose fixes. Use only when asked to test edge cases or try the worst case.
---

# Break UI — versão portátil

Esta versão reúne a orientação e o catálogo essencial num único arquivo para importação no That's Flow Agents. Use os componentes, tokens, paleta e tipografia definidos pelo projeto. Faça análise e relatório; não altere a interface até o usuário pedir correções.

## Regras

- Teste dados plausíveis ou limites encontrados em schema, API ou banco. Nunca invente valores absurdos só para quebrar o layout.
- Passe os valores pelo mesmo boundary dos dados normais: fixture, mock, props ou API stub. Não altere CSS/markup para fabricar a falha.
- Monte um dataset que combine vários casos. Inclua também vazio, um item e uma lista grande quando aplicável.
- Se criar seletor de dados, mantenha-o apenas em desenvolvimento/protótipo e persistente na URL quando houver servidor.
- Mapeie todos os valores renderizados e a origem/limite. Se não houver limite conhecido, registre “sem limite encontrado”.
- Inspecione largura real do componente, 320 px e maior largura suportada; zoom de 200%; dark mode e RTL se o produto oferecer suporte.
- Diferencie falha Broken (conteúdo ilegível, ação inacessível, dado incorreto), Ugly (visivelmente errado) e Fragile (próximo caso plausível pode quebrar).

## Catálogo portátil de casos

| Campo/caso | Valores de teste | Problemas a procurar |
| --- | --- | --- |
| Nomes | `Aleksandra Wiśniewska-Kowalczyk`; `Christopher Alexander Montgomery III`; `Jo`; `J`; `王秀英`; `نور الهدى عبد الرحمن`; `🦊 Fox`; ausente | quebra de linha, clipping de diacríticos, RTL, iniciais erradas, fallback ausente |
| Email/URL/ID | `bartholomew.fitzgerald@northwind-industries-holdings.example.com`; `a@b.co`; `first.last+billing-notifications@example.com`; URL longa em `example.com`; UUID | overflow, truncamento que esconde a parte distintiva, rejeição indevida de `+` |
| Rótulos/copy | `Senior Product Design Engineer, Platform Infrastructure`; `Benachrichtigungseinstellungen`; `Paramètres de confidentialité et de sécurité`; tag `customer-feedback-from-enterprise-onboarding`; string vazia; texto com newline; `<script>alert(1)</script>` | botão/rótulo cortado, badge quebrado, placeholder órfão, HTML interpretado, descrição longa |
| Números | `0`, `1`, `1284`, `1000000`, `-42.5`, `0.1 + 0.2`, `142%`, `null`, `undefined`, `NaN` | plural, separador/locale, jitter, infinito/NaN exposto, escala fora do limite |
| Coleções | 0, 1, página exata, página + 1, 1.000+, nomes duplicados, um item muito maior | empty state, paginação, altura desigual, performance, itens indistinguíveis |
| Tempo | agora, 12 dias, 11 meses, futuro, `1970-01-01`, `2025-12-31T23:30:00-08:00`, duração de 1.284 horas | plural, timezone, data zero, duração e limiar relativo |
| Imagens | URL 404, ausente, panorama 4000×200, retrato 200×4000, logo escuro/transparente, carregamento lento | fallback, proporção, contraste e layout shift |
| Estados | loading, erro API, dados parciais, todos os status, sem permissão, usuário atual na lista | ausência de estado, erro cru, desalinhamento, ação indevida |
| Ambiente | container 320 px, sidebar estreita, 2560 px, zoom 200%, dark, RTL, touch | overflow, linhas longas, clipping, cor fixa, hover inacessível |

Use `Intl.NumberFormat`, `Intl.DateTimeFormat` e `Intl.RelativeTimeFormat` para dados localizados. Para texto, escolha por campo: envolver nomes identificadores, truncar metadados com acesso ao valor completo, truncar no meio filenames/IDs quando o fim distingue, e nunca truncar números comparáveis. Para email/URL sem espaços, considerar `overflow-wrap:anywhere`; em flex/grid, considerar `min-width:0` no texto e `flex-shrink:0` em controles e avatares.

## Saída obrigatória

1. Tabela de valores mapeados: campo, origem, tipo, limite, opcional.
2. Tabela de achados: `# | Severidade | Campo | Valor | O que acontece | Correção (arquivo:linha)`.
3. Decisões que dependem de produto (wrap/truncar, vazio, paginação/virtualização).
4. Casos que resistiram e verificação feita: visual, inferida por código ou não verificada.
5. Estado/localização do fixture e toggle. Encerre pedindo ao usuário quais correções quer aplicar.

Se o ambiente não permitir renderizar, declare isso e separe claramente inferências de verificações visuais. Esta versão não contém scripts auxiliares; opere com os recursos disponíveis no workflow.
