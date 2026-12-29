#!/usr/bin/env node
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_WORKFLOW,
  filesForTargets,
  safeResourcePath,
  validateWorkflow,
} from "../../core/src/workflow.mjs";

const supportedTargets = new Set(["codex", "claude", "antigravity", "generic"]);
const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function usage() {
  return [
    "Flow Agents CLI",
    "",
    "Comandos:",
    "  flow-agents init [arquivo]                 Cria um workflow inicial",
    "  flow-agents validate [arquivo]             Valida um workflow JSON",
    "  flow-agents install [arquivo] [opções]     Instala agentes e skills no projeto atual",
    "",
    "Opções de install:",
    "  --target=codex,claude,antigravity,generic  Formatos de saída (padrão: codex,claude)",
    "  --force                                    Substitui arquivos existentes",
    "  --dry-run                                  Lista arquivos sem gravar",
    "",
    "Exemplo:",
    "  npx flow-agents-cli install ./flow-agents.json --target=codex,claude",
  ].join("\n");
}

function parseArguments(values) {
  const positional = [];
  let targetValue;
  let force = false;
  let dryRun = false;

  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    if (value === "--force") {
      force = true;
    } else if (value === "--dry-run") {
      dryRun = true;
    } else if (value.startsWith("--target=")) {
      targetValue = value.slice("--target=".length);
    } else if (value === "--target") {
      index += 1;
      if (!values[index]) throw new Error("--target precisa de um valor.");
      targetValue = values[index];
    } else if (value.startsWith("-")) {
      throw new Error("Opção desconhecida: " + value);
    } else {
      positional.push(value);
    }
  }
  return { positional, targetValue, force, dryRun };
}

function ensureInsideRoot(root, relativePath) {
  if (isAbsolute(relativePath)) {
    throw new Error("O destino precisa ser relativo à pasta atual.");
  }
  const absolutePath = resolve(root, relativePath);
  const rel = relative(root, absolutePath);
  if (!safeResourcePath(rel.split(sep).join("/")) || isAbsolute(rel)) {
    throw new Error("O destino precisa ficar dentro da pasta atual.");
  }
  return absolutePath;
}

async function rejectSymlinkParents(root, absolutePath) {
  const rel = relative(root, absolutePath);
  const parts = rel.split(/[\\/]/);
  let cursor = root;
  for (const part of parts) {
    cursor = resolve(cursor, part);
    try {
      const info = await lstat(cursor);
      if (info.isSymbolicLink()) {
        throw new Error("A instalação encontrou um link simbólico e foi interrompida: " + cursor);
      }
      if (cursor !== absolutePath && !info.isDirectory()) {
        throw new Error("Um caminho pai não é uma pasta: " + cursor);
      }
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
  }
}

async function readWorkflow(filePath, requireSkillFiles = false) {
  let raw;
  try {
    raw = await readFile(filePath, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") {
      throw new Error("Arquivo não encontrado: " + filePath);
    }
    throw error;
  }

  let workflow;
  try {
    workflow = JSON.parse(raw);
  } catch {
    throw new Error("O arquivo não contém JSON válido: " + filePath);
  }
  const errors = validateWorkflow(workflow, { requireSkillFiles });
  if (errors.length) {
    throw new Error("Workflow inválido:\n- " + errors.join("\n- "));
  }
  return workflow;
}

async function hydrateDefaultWorkflow() {
  const bundle = structuredClone(DEFAULT_WORKFLOW);
  const skillIds = new Set(bundle.agents.flatMap((agent) => agent.skills.map((item) => item.skillId)));
  const library = JSON.parse(await readFile(resolve(packageRoot, "packages/core/src/skill-files.json"), "utf8"));
  for (const skill of bundle.skills) {
    if (skill.distribution !== "portable" || !skillIds.has(skill.id)) continue;
    const entry = library.find((candidate) => candidate.id === skill.id);
    if (!entry) throw new Error("A skill " + skill.id + " não está no pacote local.");
    skill.files = await Promise.all(entry.files.map(async (file) => {
      if (!safeResourcePath(file.path) || !safeResourcePath(file.sourcePath ?? file.path)) {
        throw new Error("A biblioteca contém um caminho de arquivo inválido para " + skill.id + ".");
      }
      const source = resolve(packageRoot, "packages/core/skill-library", skill.id, file.sourcePath ?? file.path);
      const contents = await readFile(source);
      return {
        path: file.path,
        encoding: file.encoding,
        contents: file.encoding === "base64" ? contents.toString("base64") : contents.toString("utf8"),
      };
    }));
  }
  const errors = validateWorkflow(bundle, { requireSkillFiles: true });
  if (errors.length) throw new Error("O bundle local está incompleto:\n- " + errors.join("\n- "));
  return bundle;
}

async function run() {
  const root = resolve(process.cwd());
  const [command, ...values] = process.argv.slice(2);
  if (!command || command === "--help" || command === "-h") {
    process.stdout.write(usage() + "\n");
    return;
  }

  const options = parseArguments(values);
  if (command === "init") {
    const relativeFile = options.positional[0] ?? "flow-agents.json";
    const destination = ensureInsideRoot(root, relativeFile);
    await rejectSymlinkParents(root, destination);
    const bundle = await hydrateDefaultWorkflow();
    const contents = JSON.stringify(bundle, null, 2) + "\n";
    if (options.dryRun) {
      process.stdout.write("Criaria " + relative(root, destination) + "\n");
      return;
    }
    await mkdir(dirname(destination), { recursive: true });
    try {
      await writeFile(destination, contents, { encoding: "utf8", flag: options.force ? "w" : "wx" });
    } catch (error) {
      if (error?.code === "EEXIST") {
        throw new Error("O arquivo já existe. Use --force para substituí-lo: " + relative(root, destination));
      }
      throw error;
    }
    process.stdout.write("Workflow inicial criado em " + relative(root, destination) + "\n");
    return;
  }

  if (command === "validate") {
    const inputFile = options.positional[0] ?? "flow-agents.json";
    const workflow = await readWorkflow(resolve(root, inputFile), true);
    process.stdout.write("Workflow válido: " + workflow.name + " (" + workflow.agents.length + " agentes, " + workflow.workflows.length + " caminhos)\n");
    return;
  }

  if (command === "install") {
    const inputFile = options.positional[0] ?? "flow-agents.json";
    const workflow = await readWorkflow(resolve(root, inputFile), true);
    const targets = options.targetValue
      ? [...new Set(options.targetValue.split(",").map((target) => target.trim()).filter(Boolean))]
      : ["codex", "claude"];
    if (!targets.length) throw new Error("Informe pelo menos um formato com --target.");
    for (const target of targets) {
      if (!supportedTargets.has(target)) {
        throw new Error("Formato não suportado: " + target + ". Use codex, claude, antigravity ou generic.");
      }
    }

    const { files, warnings } = filesForTargets(workflow, targets);
    const planned = [];
    for (const file of files) {
      const absolutePath = ensureInsideRoot(root, file.path);
      await rejectSymlinkParents(root, absolutePath);
      try {
        const info = await lstat(absolutePath);
        if (info.isDirectory()) throw new Error("O caminho de saída é uma pasta: " + file.path);
        planned.push({ ...file, absolutePath, exists: true });
      } catch (error) {
        if (error?.code === "ENOENT") {
          planned.push({ ...file, absolutePath, exists: false });
        } else {
          throw error;
        }
      }
    }

    const collisions = planned.filter((file) => file.exists);
    if (collisions.length && !options.force && !options.dryRun) {
      throw new Error(
        "Os seguintes arquivos já existem. Nenhum arquivo foi alterado. Use --force para substituí-los:\n- " +
          collisions.map((file) => file.path).join("\n- "),
      );
    }

    if (options.dryRun) {
      process.stdout.write("Arquivos planejados:\n- " + planned.map((file) => file.path).join("\n- ") + "\n");
      return;
    }

    for (const file of planned) {
      await mkdir(dirname(file.absolutePath), { recursive: true });
      const contents = file.encoding === "base64" ? Buffer.from(file.contents, "base64") : file.contents;
      await writeFile(file.absolutePath, contents, {
        encoding: file.encoding === "base64" ? undefined : "utf8",
        flag: options.force ? "w" : "wx",
      });
    }
    if (warnings.length) {
      process.stdout.write("\nIntegrações externas não incluídas:\n- " + warnings.join("\n- ") + "\n");
    }
    process.stdout.write(
      "Instalados " + planned.length + " arquivos em " + root + "\n" +
        "Formatos: " + targets.join(", ") + "\n",
    );
    return;
  }

  throw new Error("Comando desconhecido: " + command + "\n\n" + usage());
}

run().catch((error) => {
  process.stderr.write("Erro: " + (error?.message ?? String(error)) + "\n");
  process.exitCode = 1;
});
