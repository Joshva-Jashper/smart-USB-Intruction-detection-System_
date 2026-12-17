// Copies the single-file build (dist/index.html) to the project root, where
// server.py and server_linux.py already serve it at "/".
import { copyFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, "../dist/index.html");
const dest = resolve(here, "../../index.html");
copyFileSync(src, dest);
console.log(`Dashboard written to ${dest} (${Math.round(statSync(dest).size / 1024)} KB)`);
