import { loginPage } from "./gate.mjs";
import { api, processQueue } from "./study.mjs";
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const digest = async (s) =>
  hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const valid = (s) => typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
const cookie = "__Host-wayword=";
const cookieOpts = "; HttpOnly; Secure; SameSite=Lax; Path=/";
function redirect(url, value = "", age = 0) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: url,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Set-Cookie": cookie + value + cookieOpts + "; Max-Age=" + age,
    },
  });
}
async function oauth(req, env, url) {
  const study =
    url.pathname === "/login"
      ? url.searchParams.get("study") === "1"
      : /(?:^|; *)__Host-wayword=[^;]+\.study(?:;|$)/.test(
          req.headers.get("Cookie") || "",
        );
  const home = study
      ? url.origin + "/study/"
      : (env.ORIGIN || url.origin) + env.APP_PATH,
    callback = url.origin + "/callback";
  const clientSecret = env.GITHUB_CLIENT_SECRET || env.GITHUB_SECRET_ID;
  if (!env.GITHUB_CLIENT_ID || !clientSecret)
    return redirect(home + "#setup");
  const params = url.searchParams;
  if (url.pathname === "/login") {
    const challenge = params.get("challenge");
    if (!valid(challenge)) return redirect(home + "#failed");
    const state = random(),
      verifier = random();
    const code_challenge = btoa(
      String.fromCharCode(
        ...new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(verifier),
          ),
        ),
      ),
    )
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replaceAll("=", "");
    const query = new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      redirect_uri: callback,
      state,
      code_challenge,
      code_challenge_method: "S256",
      scope: "",
    });
    return redirect(
      "https://github.com/login/oauth/authorize?" + query,
      [state, challenge, verifier].join(".") + (study ? ".study" : ""),
      600,
    );
  }
  const [state, challenge, verifier] = (
    req.headers
      .get("Cookie")
      ?.split(/; */)
      .find((v) => v.startsWith(cookie))
      ?.slice(cookie.length) || ""
  ).split(".");
  if (
    ![state, challenge, verifier].every(valid) ||
    state !== params.get("state") ||
    !params.get("code")
  )
    return redirect(home + "#failed");
  const headers = { Accept: "application/json", "User-Agent": "Wayword-sync" };
  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers,
    body: new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: clientSecret,
      redirect_uri: callback,
      code: params.get("code"),
      code_verifier: verifier,
    }),
  });
  const access = res.ok && (await res.json()).access_token;
  if (!access) return redirect(home + "#failed");
  const user = await fetch("https://api.github.com/user", {
    headers: { ...headers, Authorization: "Bearer " + access },
  });
  if (!user.ok || String((await user.json()).id) !== env.GITHUB_USER_ID)
    return redirect(home + "#denied");
  const ticket = random();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires < unixepoch()"),
    env.DB.prepare("DELETE FROM tickets WHERE expires < unixepoch()"),
    env.DB.prepare("INSERT INTO tickets VALUES(?,?,?,unixepoch()+90)").bind(
      await digest(ticket),
      env.GITHUB_USER_ID,
      challenge,
    ),
  ]);
  return redirect(home + "#ticket=" + ticket);
}
// Append-only reviews. Authentication happens before any D1 operation.
export default {
  async scheduled(_, env) {
    const stop = Date.now() + 45000;
    for (let n = 0; n < 6 && Date.now() < stop; n++) {
      if (!(await processQueue(env))) break;
    }
  },
  async fetch(req, env, ctx) {
    const origin = req.headers.get("Origin");
    const headers = { "Cache-Control": "no-store", Vary: "Origin" };
    if (origin && origin !== env.ORIGIN && origin !== new URL(req.url).origin)
      return new Response(null, { status: 403 });
    if (origin)
      Object.assign(headers, {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Max-Age": "600",
      });
    const reply = (status, data) => Response.json(data, { status, headers });
    if (req.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    const url = new URL(req.url);
    if (req.method === "GET" && url.pathname === "/")
      return Response.redirect(url.origin + "/study/", 302);
    if (req.method === "GET" && url.pathname.startsWith("/study/")) {
      const browserToken = req.headers
        .get("Cookie")
        ?.match(/(?:^|; *)__Host-study=([0-9a-f]{64})(?:;|$)/)?.[1];
      const user =
        browserToken &&
        (await env.DB.prepare(
          "SELECT owner FROM sessions WHERE digest=? AND expires>unixepoch()",
        )
          .bind(await digest(browserToken))
          .first("owner"));
      if (!user || user !== env.GITHUB_USER_ID) {
        if (url.pathname !== "/study/") return reply(401, {});
        return new Response(loginPage, {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Frame-Options": "DENY",
            "Referrer-Policy": "no-referrer",
          },
        });
      }
      const f = url.pathname.slice(7) || "index.html";
      const mime = {
        js: "text/javascript",
        mjs: "text/javascript",
        svg: "image/svg+xml",
        css: "text/css",
        html: "text/html",
      };
      if (!Object.hasOwn(WEB_FILES, f)) return reply(404, {});
      return new Response(WEB_FILES[f], {
        headers: {
          "Content-Type": mime[f.split(".").pop()] + "; charset=utf-8",
          "Cache-Control": "private, no-store",
          "Content-Security-Policy":
            "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
          "Referrer-Policy": "no-referrer",
        },
      });
    }
    if (req.method === "GET" && ["/login", "/callback"].includes(url.pathname))
      return oauth(req, env, url);
    if (req.method !== "POST") return reply(404, {});
    if (url.pathname === "/exchange") {
      const { ticket, nonce, study } =
        (await req.json().catch(() => null)) || {};
      if (!valid(ticket) || !valid(nonce)) return reply(400, {});
      const match = await env.DB.prepare(
        "DELETE FROM tickets WHERE digest=? AND challenge=? AND expires>unixepoch() RETURNING owner",
      )
        .bind(await digest(ticket), await digest(nonce))
        .first();
      if (!match || match.owner !== env.GITHUB_USER_ID) return reply(401, {});
      const token = random();
      await env.DB.prepare(
        "INSERT INTO sessions VALUES(?,?,unixepoch()+2592000)",
      )
        .bind(await digest(token), match.owner)
        .run();
      if (study === true && origin === url.origin)
        headers["Set-Cookie"] =
          "__Host-study=" +
          token +
          "; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000";
      return reply(200, {});
    }

    if (
      url.pathname != "/desk" ||
      origin !== url.origin ||
      req.headers.get("Content-Type") !== "application/json"
    )
      return reply(403, {});
    const token = req.headers
      .get("Cookie")
      ?.match(/(?:^|; *)__Host-study=([0-9a-f]{64})(?:;|$)/)?.[1];
    if (
      !token ||
      !env.GITHUB_USER_ID ||
      (await env.DB.prepare(
        "SELECT owner FROM sessions WHERE digest=? AND expires>unixepoch()",
      )
        .bind(await digest(token))
        .first("owner")) !== env.GITHUB_USER_ID
    )
      return reply(401, {});
    const raw = await req.text();
    if (raw.length > 750000) return reply(413, {});
    try {
      const data = JSON.parse(raw);
      const result = await api(env, data);
      if (result.queued) ctx.waitUntil(processQueue(env));
      return reply(200, result);
    } catch {
      return reply(400, {
        error: "Check the source, card fields and HTTPS links, then retry.",
      });
    }
  },
};
