import { cp, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const webDir = resolve(root, "www");

await mkdir(webDir, { recursive: true });

for (const file of ["index.html", "manifest.webmanifest", "sw.js"]) {
  await cp(resolve(root, file), resolve(webDir, file));
}

for (const directory of ["assets", "css", "data", "js"]) {
  await cp(resolve(root, directory), resolve(webDir, directory), { recursive: true });
}
