import { readFile, writeFile } from "node:fs/promises";

const core = new URL("../node_modules/@phosphor-icons/core/", import.meta.url);
const names = [
  "robot", "stack", "tree-structure", "lock-key", "check", "arrow-up-right",
  "x", "pencil-simple", "code", "checks", "user-circle", "magnifying-glass",
  "plus", "minus", "arrow-right", "arrow-bend-up-left", "upload-simple",
  "download-simple", "folder-open", "caret-down", "info", "file-text", "user-plus",
];
const license = await readFile(new URL("LICENSE", core), "utf8");
const symbols = await Promise.all(names.map(async name => {
  const svg = await readFile(new URL("assets/regular/" + name + ".svg", core), "utf8");
  return svg.trim().replace("<svg ", '<symbol id="' + name + '" ').replace("</svg>", "</symbol>");
}));
await writeFile(new URL("../apps/studio/public/phosphor.svg", import.meta.url),
  ['<svg xmlns="http://www.w3.org/2000/svg">', "<!-- " + license + " -->", ...symbols, "</svg>", ""].join("\n"));
