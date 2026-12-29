import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { safeResourcePath } from "../packages/core/src/workflow.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicRoot = resolve(projectRoot, "apps/studio/public");
const sharedWorkflow = resolve(projectRoot, "packages/core/src/workflow.mjs");
const skillManifestPath = resolve(projectRoot, "packages/core/src/skill-files.json");
const skillManifest = JSON.parse(await readFile(skillManifestPath, "utf8"));
const skillResources = new Map();
for (const skill of skillManifest) {
  for (const file of skill.files) {
    if (!safeResourcePath(skill.id) || !safeResourcePath(file.path) || !safeResourcePath(file.sourcePath ?? file.path)) continue;
    const diskPath = resolve(projectRoot, "packages/core/skill-library", skill.id, file.sourcePath ?? file.path);
    const diskRelative = relative(resolve(projectRoot, "packages/core/skill-library"), diskPath);
    if (!diskRelative || diskRelative.startsWith(".." + sep) || diskRelative === ".." || isAbsolute(diskRelative)) continue;
    skillResources.set("/skill-resources/" + skill.id + "/" + file.path, diskPath);
  }
}
const publicFiles = new Map([
  ["/phosphor.svg", resolve(publicRoot, "phosphor.svg")],
  ["/brand.svg", resolve(publicRoot, "brand.svg")],
  ["/favicon.svg", resolve(publicRoot, "favicon.svg")],
  ["/instrument.woff2", resolve(publicRoot, "instrument.woff2")],
  ["/instrument-license.txt", resolve(publicRoot, "instrument-license.txt")],
  ["/", resolve(publicRoot, "index.html")],
  ["/index.html", resolve(publicRoot, "index.html")],
  ["/styles.css", resolve(publicRoot, "styles.css")],
  ["/app.mjs", resolve(publicRoot, "app.mjs")],
  ["/shared/workflow.mjs", sharedWorkflow],
  ["/shared/routines.mjs", resolve(projectRoot, "packages/core/src/routines.mjs")],
  ["/shared/skill-files.json", skillManifestPath],
]);

const contentTypes = new Map([
  [".svg", "image/svg+xml"],
  [".woff2", "font/woff2"],
  [".txt", "text/plain; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
]);
const host = "127.0.0.1";
const port = Number(process.env.PORT ?? 4310);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT precisa ser um inteiro entre 1 e 65535.");
}

const securityHeaders = {
  "content-security-policy": "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; img-src 'self' data:; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "cache-control": "no-store",
};

const server = createServer(async (request, response) => {
  const method = request.method ?? "GET";
  if (method !== "GET" && method !== "HEAD") {
    response.writeHead(405, { ...securityHeaders, allow: "GET, HEAD" }).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
  } catch {
    response.writeHead(400, securityHeaders).end("Bad request");
    return;
  }

  if (pathname === "/health") {
    response.writeHead(200, { ...securityHeaders, "content-type": "text/plain; charset=utf-8" });
    response.end(method === "HEAD" ? undefined : "ok");
    return;
  }

  if (pathname === "/install-info") {
    const body = JSON.stringify({ projectRoot, executable: process.execPath, platform: process.platform });
    response.writeHead(200, { ...securityHeaders, "content-type": "application/json; charset=utf-8" });
    response.end(method === "HEAD" ? undefined : body);
    return;
  }

  const filePath = publicFiles.get(pathname) ?? skillResources.get(pathname);
  if (!filePath) {
    response.writeHead(404, securityHeaders).end("Not found");
    return;
  }

  try {
    const body = await readFile(filePath);
    const extension = filePath.slice(filePath.lastIndexOf("."));
    response.writeHead(200, {
      ...securityHeaders,
      "content-type": contentTypes.get(extension) ?? "application/octet-stream",
      "content-length": body.byteLength,
    });
    response.end(method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(500, securityHeaders).end("Could not read application file");
  }
});

server.listen(port, host, () => {
  process.stdout.write("Flow Agents Studio: http://" + host + ":" + port + "\n");
});

function shutDown() {
  server.close(() => process.exit(0));
}
process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
