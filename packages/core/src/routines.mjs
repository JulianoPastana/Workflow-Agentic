import { promptForAgent, renderWorkflowGuide, validateWorkflow } from "./workflow.mjs";

const stage = (id, name, agentId, brief, deliverable) => ({
  id, name, type: "agent", agentId, brief, deliverable, x: 80, y: 180,
});
const template = (id, name, description, steps) => ({
  id, name, description,
  steps: steps.map((step, index) => ({ ...step, x: 80 + index * 320 })),
  connections: steps.slice(1).map((step, index) => ({
    from: steps[index].id, to: step.id, label: "Entrega revisável",
  })),
});

export const ROUTINE_TEMPLATES = [
  template("review-existing", "Revisar uma interface existente",
    "Avaliar UX, UI, acessibilidade e componentes antes de decidir os ajustes.",
    [
      stage("context", "Objetivo e critérios", "product-designer",
        "Leia a tarefa principal, o público, o contexto e as referências. Delimite o que precisa ser avaliado.",
        "Critérios observáveis, fontes e limites da revisão."),
      stage("audit", "Revisão com evidências", "reviewer",
        "Avalie a interface e o código disponível sem editar. Diferencie observação, inferência e teste pendente. Capturas não comprovam navegação por teclado.",
        "Achados priorizados por impacto, evidência, severidade e correção sugerida."),
      { id: "approve", name: "Escolher os ajustes", type: "checkpoint", role: "Sua decisão",
        brief: "Selecione os itens que serão implementados em uma próxima rodada.",
        deliverable: "Lista aprovada de ajustes e critérios de aceite.", x: 0, y: 180 },
    ]),
  template("design-in-figma", "Criar ou ajustar no Figma",
    "Organizar conteúdo e componentes, desenhar no arquivo de destino e revisar antes do handoff.",
    [
      stage("scope", "Conteúdo, telas e estados", "product-designer",
        "Organize copy, jornada, telas, variantes e estados. Para ajustes, delimite os itens aprovados e os frames de destino.",
        "Conteúdo, inventário de componentes, critérios de aceite e escopo dos frames."),
      { id: "approve", name: "Confirmar a direção", type: "checkpoint", role: "Sua decisão",
        brief: "Confirme conteúdo, direção e arquivo de destino antes da edição.",
        deliverable: "Direção e escopo de edição aprovados.", x: 0, y: 180 },
      stage("design", "Compor os frames", "design-engineer",
        "Use acesso de edição disponível e autorizado no Figma. Reutilize tokens e componentes. Sem acesso, entregue especificações e indique a pendência.",
        "Frames e estados no destino autorizado ou especificação com limitações explícitas."),
      stage("review", "Revisar o handoff", "reviewer",
        "Compare frames e critérios, revise consistência, responsividade e estados. Registre verificações que exigem implementação.",
        "Diferenças, links e handoff revisável para desenvolvimento."),
    ]),
  template("scope-proposal", "Preparar escopo e proposta",
    "Recurso opcional para pedidos de cliente, com estimativas baseadas nos dados fornecidos.",
    [
      stage("scope", "Delimitar as entregas", "product-designer",
        "Organize telas, plataformas, revisões, dependências, exclusões e critérios de aceite. Separe esforço de prazo corrido.",
        "Escopo, premissas, faixas de esforço e dúvidas que mudam a estimativa."),
      stage("feasibility", "Conferir viabilidade", "design-engineer",
        "Leia stack, integrações e componentes existentes. Aponte esforço técnico e riscos sem alterar código.",
        "Premissas técnicas, dependências e estimativa justificada."),
      stage("proposal", "Consolidar a proposta", "product-designer",
        "Redija a proposta usando moeda, tarifa e condições fornecidas. Deixe valores sem base a definir. Não envie a terceiros.",
        "Proposta editável com cálculo, escopo, prazo, premissas e pendências."),
    ]),
];

export const RUN_MODES = {
  analysis: "Entregue análise, conteúdo ou especificação na conversa. Não edite código nem frames. Adapte etapas de construção para recomendações e registre essa limitação.",
  figma: "Edite somente os frames e componentes do Figma incluídos no pedido e autorizados no ambiente. Não altere código. Se faltar acesso, apresente a pendência e não afirme ter editado.",
  code: "Implemente somente o escopo solicitado no projeto aberto. Preserve a stack e componentes existentes. Não edite o Figma. Etapas de revisão produzem achados, e correções voltam ao responsável pela implementação.",
};

export function renderRunPrompt(bundle, flowId, options = {}) {
  const errors = validateWorkflow(bundle);
  if (errors.length) throw new Error(errors[0]);
  const flow = bundle.workflows.find(item => item.id === flowId);
  if (!flow) throw new Error("Selecione um caminho existente.");
  const { brief = "", references = "", mode = "analysis", target = "generic", newProject = false } = options;
  if (!Object.hasOwn(RUN_MODES, mode)) throw new Error("Modo de trabalho inválido.");
  if (!["codex", "claude", "antigravity", "generic"].includes(target)) throw new Error("Destino inválido.");
  if (!brief.trim() || brief.length > 20000 || references.length > 10000) throw new Error("Preencha um briefing válido de até 20 mil caracteres.");
  const agents = bundle.agents.filter(agent => flow.steps.some(step => step.agentId === agent.id));
  return [
    "# Pedido de trabalho — " + flow.name,
    "## Briefing", brief.trim(),
    "## Referências e decisões existentes", references.trim() || "Não informadas. Identifique lacunas relevantes antes de decidir.",
    "## Limites desta rodada", RUN_MODES[mode],
    newProject
      ? "Projeto novo. Confira decisões de stack já fornecidas. Quando a escolha estiver aberta e hm-init estiver disponível, use-a para comparar opções e recomendar uma base."
      : "Projeto existente. Inspecione stack, tokens, componentes, instruções e verificações disponíveis antes de propor mudanças.",
    "## Como conduzir",
    "Trabalhe no projeto aberto no host. Leia as regras locais. As instruções abaixo incluem os papéis, mas os arquivos de skills e as integrações precisam estar disponíveis no ambiente. Se faltar uma capacidade, registre a limitação.",
    "Siga as conexões e seus rótulos. Verifique dependências antes de iniciar etapas. Não execute automaticamente ciclos de retorno. Apresente achados e aguarde a seleção dos ajustes.",
    "Pare nas decisões humanas para obter a direção. Delegue a um agente separado apenas quando solicitado e quando o host permitir. Ao continuar no mesmo chat, identifique o papel e apresente o handoff.",
    "Diferencie fatos, hipóteses e simulações de personas. Não apresente personas como pesquisa real.",
    "Entregue decisões, artefatos alterados, evidências, verificações realizadas, limitações e próximos passos na conversa. Preserve registros anteriores se for solicitado salvar relatórios.",
    renderWorkflowGuide({ ...bundle, activeWorkflowId: flow.id, workflows: [flow] }),
    "## Instruções dos papéis utilizados",
    ...agents.map(agent => promptForAgent(bundle, agent, target)),
  ].join("\n\n") + "\n";
}
