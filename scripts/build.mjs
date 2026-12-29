import { cp, lstat, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { safeResourcePath } from "../packages/core/src/workflow.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = join(root, "dist");
try {
  if ((await lstat(output)).isSymbolicLink()) throw new Error("dist não pode ser um link simbólico.");
  await rm(output, { recursive: true });
} catch (error) { if (error.code !== "ENOENT") throw error; }
await mkdir(join(output, "shared"), { recursive: true });
async function copy(source, destination) {
  if ((await lstat(join(root, source))).isSymbolicLink()) throw new Error("Recurso com link simbólico.");
  await mkdir(dirname(join(output, destination)), { recursive: true });
  await cp(join(root, source), join(output, destination));
}
for (const name of ["index.html", "app.mjs", "styles.css", "brand.svg", "favicon.svg", "instrument.woff2", "instrument-license.txt", "phosphor.svg"]) {
  await copy("apps/studio/public/" + name, name);
}
for (const name of ["workflow.mjs", "routines.mjs", "skill-files.json"]) {
  await copy("packages/core/src/" + name, "shared/" + name);
}
const manifest = JSON.parse(await readFile(join(root, "packages/core/src/skill-files.json"), "utf8"));
for (const skill of manifest) {
  if (!safeResourcePath(skill.id)) throw new Error("Skill inválida.");
  for (const file of skill.files) {
    if (!safeResourcePath(file.path) || !safeResourcePath(file.sourcePath ?? file.path)) throw new Error("Recurso inválido.");
    await copy("packages/core/skill-library/" + skill.id + "/" + (file.sourcePath ?? file.path), "skill-resources/" + skill.id + "/" + file.path);
  }
}
const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
await mkdir(join(output, "downloads"));
if (!process.env.npm_execpath) throw new Error("Execute npm run build.");
const packed = JSON.parse(execFileSync(process.execPath, [
  process.env.npm_execpath, "pack", "--ignore-scripts", "--json", "--pack-destination", join(output, "downloads"),
], { cwd: root, encoding: "utf8" }));
const packedPaths = new Set(packed[0].files.map(file => file.path));
for (const skill of manifest) {
  for (const file of skill.files) {
    const source = "packages/core/skill-library/" + skill.id + "/" + (file.sourcePath ?? file.path);
    if (!packedPaths.has(source)) throw new Error("O pacote npm omitiu um recurso necessário: " + source);
  }
}
await writeFile(join(output, "install-info"), JSON.stringify({
  distribution: "static", cliPackage: "/downloads/" + packed[0].filename,
}));
console.log("Studio estático gerado com recursos locais e CLI " + pkg.version + ".");
