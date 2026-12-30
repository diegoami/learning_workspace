import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { randomBytes, createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
export function localEnv(file = ":memory:") {
  const db = new DatabaseSync(file);
  db.exec(readFileSync(new URL("schema.sql", import.meta.url), "utf8"));
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind(...params) {
          return {
            first(k) {
              const row = stmt.get(...params);
              return k ? row?.[k] : row;
            },
            run() {
              return stmt.run(...params);
            },
            all() {
              return { results: stmt.all(...params) };
            },
            execute() {
              if (stmt.columns().length) return this.all();
              return { meta: this.run() };
            },
          };
        },
      };
    },
    batch(ops) {
      db.exec("BEGIN");
      try {
        const results = ops.map((op) => op.execute());
        db.exec("COMMIT");
        return results;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
  return {
    DB,
    ORIGIN: "http://127.0.0.1:8791",
    GITHUB_USER_ID: "local",
  };
}
async function start() {
  const { default: worker } = await import("../dist/worker.mjs");
  mkdirSync(".local", { recursive: true, mode: 0o700 });
  const env = localEnv(".local/desk.sqlite");
  const token = randomBytes(32).toString("hex");
  env.DB.prepare("INSERT INTO sessions VALUES(?,?,unixepoch()+86400)")
    .bind(createHash("sha256").update(token).digest("hex"), "local")
    .run();
  createServer(async (req, res) => {
    try {
      if (
        req.headers.host !== "127.0.0.1:8791" ||
        (req.headers.origin && req.headers.origin !== env.ORIGIN)
      ) {
        res.writeHead(403).end();
        return;
      }
      if (req.url === "/") {
        res.writeHead(302, { Location: "/study/" }).end();
        return;
      }
      if (!req.url.startsWith("/study/") && !["/desk"].includes(req.url)) {
        res.writeHead(404).end();
        return;
      }
      const chunks = [];
      for await (const part of req) chunks.push(part);
      const headers = new Headers(req.headers);
      headers.set("Cookie", "__Host-study=" + token);
      const r = await worker.fetch(
        new Request(env.ORIGIN + req.url, {
          method: req.method,
          headers,
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        }),
        { ...process.env, ...env },
        { waitUntil: (p) => p.catch(() => console.error("Queue paused")) },
      );
      const out = Object.fromEntries(r.headers);
      let body = await r.text();
      out["cross-origin-resource-policy"] = "same-origin";
      res.writeHead(r.status, out).end(body);
    } catch {
      res.writeHead(500).end();
    }
  }).listen(8791, "127.0.0.1", () => console.log(env.ORIGIN + "/study/"));
  setInterval(
    () =>
      worker
        .scheduled(null, { ...process.env, ...env })
        .catch(() => console.error("Queue paused")),
    5000,
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await start();
