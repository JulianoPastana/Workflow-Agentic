import { templates, createTemplate } from './templates.js'
import { compileWorkflow, workflowSlug } from './workflowCompiler.js'

const EMPTY_LIBRARY = { agents: [], skills: [], personas: [] }

export function canonicalModelSlug(slugOrId) {
  const matched = templates.find(template => template.id === slugOrId)
  return matched ? workflowSlug({ name: matched.name }) : slugOrId
}

export function listPullableItems(flows = []) {
  const savedSlugs = new Set(flows.map(flow => workflowSlug(flow)))
  const saved = flows.map(flow => ({
    slug: workflowSlug(flow),
    name: flow.name,
    description: flow.description || flow.name,
    source: 'vault'
  }))
  const models = templates.map(template => {
    const slug = workflowSlug({ name: template.name })
    return {
      id: template.id,
      slug,
      group: template.group,
      name: template.name,
      description: template.summary,
      customizedInVault: savedSlugs.has(slug)
    }
  })
  return { saved, models }
}

export function resolvePullTarget(slugOrId, { flows = [], library = EMPTY_LIBRARY, localOnly = false } = {}) {
  if (!localOnly) {
    const directMatches = flows.filter(flow => workflowSlug(flow) === slugOrId)
    if (directMatches.length > 1) {
      throw Error(
        `Há mais de um workflow no cofre com o destino "${slugOrId}". Renomeie um deles no That's Flow Agents antes de instalar.`
      )
    }
    if (directMatches.length === 1) {
      const targetFlow = directMatches[0]
      if (!targetFlow.steps.length || targetFlow.steps.some(step => !step.title?.trim() || !step.agent_id)) {
        throw Error(
          `O workflow "${targetFlow.name}" ainda está em rascunho (etapa sem título ou sem agente). Complete-o no That's Flow Agents antes de instalar.`
        )
      }
      return {
        slug: workflowSlug(targetFlow),
        source: 'vault',
        flow: targetFlow,
        compiled: compileWorkflow(targetFlow, library)
      }
    }
  }

  const matchedTemplate = templates.find(
    template => template.id === slugOrId || workflowSlug({ name: template.name }) === slugOrId
  )

  if (!matchedTemplate) {
    const hint = localOnly ? 'flow-agents pull --local' : 'flow-agents pull'
    throw Error(`Workflow ou modelo "${slugOrId}" não encontrado. Use "${hint}" para listar os disponíveis.`)
  }

  const canonicalSlug = workflowSlug({ name: matchedTemplate.name })

  // If the user passed a short alias (e.g. "validar") and already saved a custom "validar-layout" in their vault, prefer the vault copy
  if (!localOnly && canonicalSlug !== slugOrId) {
    const vaultOverride = flows.filter(flow => workflowSlug(flow) === canonicalSlug)
    if (vaultOverride.length > 1) {
      throw Error(
        `Há mais de um workflow no cofre com o destino "${canonicalSlug}". Renomeie um deles no That's Flow Agents antes de instalar.`
      )
    }
    if (vaultOverride.length === 1) {
      const targetFlow = vaultOverride[0]
      if (!targetFlow.steps.length || targetFlow.steps.some(step => !step.title?.trim() || !step.agent_id)) {
        throw Error(
          `O workflow "${targetFlow.name}" ainda está em rascunho (etapa sem título ou sem agente). Complete-o no That's Flow Agents antes de instalar.`
        )
      }
      return {
        slug: canonicalSlug,
        source: 'vault',
        flow: targetFlow,
        compiled: compileWorkflow(targetFlow, library)
      }
    }
  }

  const resources = localOnly ? structuredClone(EMPTY_LIBRARY) : structuredClone(library)
  const flow = createTemplate(matchedTemplate, resources)
  return {
    slug: canonicalSlug,
    source: localOnly ? 'template-local' : 'template',
    templateId: matchedTemplate.id,
    flow,
    compiled: compileWorkflow(flow, resources)
  }
}
