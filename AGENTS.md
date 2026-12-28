# Working in this repository

- Keep the product local-first. Do not add model calls, accounts, project uploads or telemetry without an explicit product decision.
- The portable workflow JSON is the source of truth. Update validation and every output adapter when its schema changes.
- CLI writes must remain within the current project, reject symlink destinations and refuse to overwrite existing files unless --force is explicit.
- Keep the Studio server bound to localhost and serve only the explicit resource allowlist.
- Use plain, accessible HTML controls and preserve keyboard operation alongside pointer interactions.
- Run npm run check after source changes. Do not add dependencies unless their user-facing value is clear.
- Keep generated workflow data and generated agent files reviewable in Git.
