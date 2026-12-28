# Project memory

## Current product shape

- Local-first Studio for a product/web designer who alternates between Figma-to-code and direct code-first prototypes.
- Three default agents: Designer de Produto, Design Engineer and Revisor.
- Two editable paths: idea to prototype and Figma to code. Work remains human-directed; agents are not executed or coordinated by the app.
- Additional work roles and synthetic personas can join a path. Persona prompts separate provided details from hypotheses and do not claim simulated feedback is user research.
- Copy, user flow and components are considered before expanding interface implementation.
- The agent should read the current project, stack, component system and evidence before proposing changes.
- The skills catalog separates portable local skill bundles from external integrations. Skills can be assigned to agents as core or when needed. Blender is available in the catalog but starts unassigned; Anatomy, HyperFrames and GSAP are on-demand choices.
- `break-ui` retains both `SKILL.md` and `CATALOG.md`.

## Technical decisions

- Portable workflow JSON is the source of truth; schema version 2 includes the skills, agents and multiple work paths.
- The browser keeps editable configuration in localStorage and fetches portable skill source files from an explicit localhost allowlist only when exporting.
- No third-party dependencies, model calls, project uploads, accounts or telemetry.
- Codex, Claude Code, Antigravity and generic Markdown output adapters are generated from the same bundle.
- The CLI writes only within the current project, rejects symlink destinations and refuses overwrites unless `--force` is explicit.
- The package `flow-agents-cli` has not been published.

## Workspace runtime

Node.js 26.15.1 LTS and npm 11.21.3 are in `.tools/node`. In a fresh PowerShell session:

```powershell
$env:Path = (Join-Path (Get-Location) ".tools\node") + ";" + $env:Path
npm run dev
```

Open `http://127.0.0.1:4310`. Run `npm run check` after source edits.
# Comparison with Workflow - Agentic

The local application was compared through its README, templates, agent identities and deliverable definitions on 2026-12-28. See docs/DEPARA-WORKFLOW-AGENTIC.md for the mapping, decisions and verification.

Keep three default agents and two default workflows. Optional templates cover existing-interface review, Figma work and scope/proposal. Prepare work gathers a per-run brief and references, selects analysis/Figma/code limits and copies instructions for the selected host. Existing customized agent profiles are preserved. Imported skill files now persist in IndexedDB. No old browser data, cloud accounts, folder links or installations were migrated.

