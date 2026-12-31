import { build } from "esbuild";
import { readFileSync } from "node:fs";
const assets = Object.fromEntries(
  ["index.html", "style.css", "app.js", "parser.mjs"].map((f) => [
    f,
    readFileSync("web/" + f, "utf8"),
  ]),
);
await build({
  entryPoints: ["backend/worker.mjs"],
  bundle: true,
  format: "esm",
  platform: "neutral",
  mainFields: ["module", "main"],
  external: ["node:*"],
  outfile: "dist/worker.mjs",
  define: { WEB_FILES: JSON.stringify(assets) },
});
