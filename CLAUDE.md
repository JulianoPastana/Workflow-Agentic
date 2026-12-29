# Flow Agents project context

## Product

Flow Agents is a local workflow authoring Studio and an npm CLI. It helps a product designer reuse a multi-role agent workflow across repositories. The app edits the graph and exports a JSON bundle; the CLI renders external tool formats. It does not run LLMs.

## Stack and commands

- Node.js 22+, using Node.js 26 LTS in the current workspace.
- Native JavaScript modules, browser APIs, Node built-ins and no third-party dependencies.
- Start the Studio with npm run dev on http://127.0.0.1:4310.
- Check JavaScript syntax with npm run check.
- CLI entrypoint: packages/cli/bin/flow-agents.mjs.
- Shared schema and renderers: packages/core/src/workflow.mjs.

## Architecture rules

- Keep the workflow JSON as the source of truth.
- Preserve the local-only boundary. No LLM API, cloud storage, login or telemetry.
- Export Codex agents as project TOML under .codex/agents/.
- Export Claude Code subagents as Markdown under .claude/agents/.
- Keep workflow instructions under .flow-agents/; do not overwrite AGENTS.md or CLAUDE.md.
- Keep installation non-destructive by default and validate all paths and content.

## Domain terms

- Workflow: a graph of specialized roles, handoffs and human checkpoints.
- Step: an agent prompt or a human review checkpoint.
- Connection: a context handoff, including optional return paths after review.
- Bundle: the JSON file exported by Studio and consumed by the CLI.
