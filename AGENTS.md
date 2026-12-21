# That's Flow Agents — Design e experiência de uso

Use os componentes shadcn/ui de `src/components/ui` e os tokens de `src/theme.css` ao criar ou revisar controles. Preserve a tipografia Instrument e a paleta do That's Flow Agents. Nas telas em JavaScript sem React, reutilize as variantes de botão e os estilos compartilhados.

Em toda tarefa de design, análise visual, UX ou implementação de interface neste projeto, leia e aplique a skill `emil-design-eng` em `.agents/skills/emil-design-eng/SKILL.md`, mesmo quando o usuário não a mencionar.

Avalie a página no contexto do fluxo do usuário. Considere hierarquia visual, legibilidade, responsividade, acessibilidade, estados dos componentes e feedback das interações. Justifique animações pela função e pela frequência de uso.

Nas revisões e entregas de interface, apresente uma tabela em português com uma linha por mudança. Diferencie propostas de alterações já implementadas e indique o que foi possível verificar.

| Antes | Depois | Por quê |
| --- | --- | --- |
| Comportamento observado | Ajuste proposto ou aplicado | Efeito para quem usa |

Quando o pedido for apenas de análise, apresente as recomendações para avaliação antes de alterar a interface.

## Agentes de desenvolvimento

Use os agentes de projeto definidos em `.codex/agents/` quando a tarefa pedir trabalho especializado. Eles leem as skills locais correspondentes em `.agents/skills/`.

| Agente | Quando acionar |
| --- | --- |
| `software-engineer` | Implementação técnica ampla ou revisão de arquitetura, resiliência, desempenho e integridade. |
| `security-auditor` | Auditoria de segurança ou análise orientada a ameaças. |
| `qa-engineer` | Verificação de fluxos e qualidade quando testes ou validação forem solicitados. |
| `release-engineer` | Prontidão de deploy, publicação, distribuição ou recuperação de ambiente. |

Os agentes seguem as instruções do usuário e deste arquivo. Não execute testes, publique ou faça deploy sem autorização aplicável.
