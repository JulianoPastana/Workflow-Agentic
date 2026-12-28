# Architecture

## Product boundary

Flow Agents is a local authoring Studio and project installer. It organizes agent instructions, skills and handoffs, then renders files for external agent tools. It does not call a model, run agent turns, upload project code or coordinate remote work.

## Source of truth

The portable JSON bundle is the source of truth. Schema version 2 contains workflow metadata, the skill catalog, agent profiles and one or more work paths. A work path contains ordered agent or human checkpoint steps and directed handoff or feedback connections. Each step carries its brief and expected deliverable. The active path is identified by `activeWorkflowId`.

Portable skill resources are embedded in exported JSON for every portable skill assigned to an agent. Extension skills remain metadata with their requirements; the CLI does not invent plugin files. The local Studio saves editable configuration to browser storage without copying large skill resources there. The repository's `skill-files.json` is the explicit inventory used to load portable skill assets from the localhost server.

## Agent roles and work paths

The default roles are Designer de Produto, Design Engineer and Revisor. Their instructions require reading existing project context, preserving evidence-backed decisions and making the handoff legible. The product designer puts copy and user flow ahead of interface composition. The design engineer inspects the stack and component system before implementation and researches a stack only when the decision is open. The reviewer reports findings against the brief and reference with concrete evidence. Additional profiles can be work agents or synthetic personas; persona prompts separate supplied details from hypotheses and never present a simulation as research with real people.

Two editable paths come with the workspace:

- **Da ideia ao protótipo:** product brief, copy and flow; human choice between Figma and code-first; prototype and components; review and feedback.
- **Do Figma ao código:** map reference screens and states; implement within the existing project; compare the rendered result; human approval and return paths.

The graph documents how a person can move conversation between agents. It does not trigger agents. New paths and steps are local edits to the same portable record.

## Skill handling

- Skills with a local source bundle are marked portable and install under each host's project-scoped skill directory.
- Optional assignment means the agent's instructions ask the host to read the skill file only when a task matches its scope.
- Skills that depend on an external plugin are shown as integrations and listed in prompts with their requirements.
- Blender starts unassigned so it stays out of ordinary product UI work. Anatomy, HyperFrames and GSAP are available for relevant tasks and can be assigned to an agent.
- The library copies the user-selected local skill sources. `break-ui` retains its `CATALOG.md` beside `SKILL.md`.

## Output adapters

- Codex: `.codex/agents/*.toml`, shared skills in `.agents/skills/<skill>/`, and source bundle plus work-path guide under `.flow-agents/`.
- Claude Code: `.claude/agents/*.md` and `.claude/skills/<skill>/`.
- Antigravity: `.agents/agents/*.md` and `.agents/skills/<skill>/`.
- Generic: `agents/*.md` and `.flow-agents/skills/<skill>/`.

All adapters render from the same validated bundle. Agent prompts include skill locations, context inspection and a structured handoff so another tool can continue without assuming it received the conversation history.

## Stack and operation

Node.js 22 or newer supplies the local server, CLI and packaging runtime. Native JavaScript modules, browser APIs and Node built-ins provide the runtime without external dependencies. Phosphor is a development dependency used to generate a checked-in local SVG sprite. HTML and CSS provide semantic controls, visible keyboard focus and a responsive layout. JSON remains reviewable in Git.

The shared routines module defines optional templates using the existing version 2 workflow schema. Adding a template copies it into the portable JSON and uses the existing adapters. Run preparation combines one selected workflow with a per-run brief, references, destination and action limits. It renders text for the user to copy into a host without invoking a model or automatically delegating work.

Run drafts are stored separately by workflow ID in localStorage. Imported skill resources use IndexedDB and are restored only when their metadata matches the saved configuration. Imports await the resource transaction before replacing the in-memory workspace. Browser persistence errors are surfaced to the user. Portable JSON export remains the backup and transfer mechanism.

The dev server binds to `127.0.0.1:4310`. It serves the Studio, shared core module, skill inventory and exact assets listed in the inventory. It does not map arbitrary URLs to files. The browser fetches only same-origin local resources, when an export needs them. There is no external network request, account or secret.

The CLI validates IDs, agent assignments, work paths, connections and embedded skill files. Every destination is resolved against the current project. The installer checks path parents and rejects symlink destinations, preflights all collisions, refuses overwrites unless `--force` is explicit, and supports `--dry-run`.

## Quality and release

Run `npm run check` after source changes. This runs JavaScript syntax checks and does not install dependencies. The package is prepared as `flow-agents-cli` but is not published to npm.
