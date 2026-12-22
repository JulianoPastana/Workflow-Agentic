---
name: impeccable
description: Plan, create, critique, refine and audit frontend interfaces with strong craft and a clear point of view. Use for UI work, not backend-only tasks.
---

# Impeccable — versão portátil

Use esta orientação para UI construída a partir de briefing ou para um refinamento delimitado. Primeiro identifique a superfície e o trabalho do usuário. Preserve a verdade do produto, comportamento, copy factual e escopo. O briefing explícito vence preferências estéticas genéricas.

## Precedência local

As regras do projeto prevalecem: use shadcn/ui de `src/components/ui`, tokens de `src/theme.css`, fonte Instrument e paleta That's Flow Agents. Não substitua identidade, conteúdo factual ou padrões locais por sugestões genéricas. Leia `emil-design-eng` para craft/motion conforme `AGENTS.md`.

## Escolha da abordagem

- Nova tela/briefing sem referência: definir modo (Persuade, Operate, Read ou Experience), objetivo, conteúdo e estados antes da composição visual. Propor uma direção coerente; não inventar claims.
- Refinamento: preservar identidade, comportamento e conteúdo fora do escopo.
- Redesign: preservar produto, conteúdo, funções e affordances; tratar o visual antigo como evidência, não como referência obrigatória.
- Crítica: priorizar achados por impacto no fluxo, apontar evidência e separar correções de decisões de produto.
- Auditoria: revisar acessibilidade, responsividade, performance, internacionalização e estados vazios/loading/erro.

## Fluxo de trabalho

1. Ler brief e arquivos relevantes; identificar fluxo, audiência, estado principal e restrições.
2. Consultar PRODUCT.md/DESIGN.md se existirem. Se não, derivar a direção da marca e do briefing; não introduzir estética genérica.
3. Estruturar conteúdo e hierarquia antes de detalhes decorativos. Dar prioridade à tarefa central e aos estados reais.
4. Construir com componentes/tokens existentes. Cuidar de tipografia, espaçamento, contraste, foco, teclado, touch, responsividade e copy.
5. Ver o resultado renderizado nos tamanhos relevantes sempre que o ambiente permitir. Corrigir overflow, alinhamento, clipping e inconsistência antes de concluir.
6. Relatar o que foi aplicado, o que foi proposto e o que foi visualmente verificado. Se não foi renderizado, declarar essa limitação.

## Craft floor

- Evitar aparência de template: não repetir badges em caixa alta, contadores `01/02/03`, glow, bordas ou palavra em itálico como ornamento automático.
- Usar hierarquia tipográfica e espaçamento deliberados, sem criar tokens concorrentes com os do projeto.
- Usar motion com propósito, proporcional à frequência e respeitando reduced motion.
- Não animar layout se transform/opacity atenderem; não sacrificar legibilidade por densidade estética.
- Incluir estados de foco, hover, pressed, disabled, loading, vazio e erro quando aplicáveis.
- Considerar conteúdo longo, tradução, texto curto, dados parciais e telas estreitas.

## Limite desta versão

A distribuição do That's Flow Agents conserva um único arquivo. Esta cópia não inclui os playbooks/scripts originais da skill Impeccable, incluindo automação de captura, comandos como `shape`, `harden` ou `polish` e seus detalhes. Para executar um desses playbooks integralmente, use a skill completa no ambiente Codex e seus arquivos de referência. Não alegue ter rodado scripts que não estão disponíveis.
