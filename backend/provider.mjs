import { randomUUID } from "node:crypto";

// Keep endpoints and credentials paired. Never redirect a key to another provider.
export function configuration(env = process.env) {
  const router = env.OPENROUTER_API_KEY?.trim();
  const go = env.OPENCODE_GO_API_KEY?.trim();
  const openai = env.LLM_API_KEY?.trim();
  const provider =
    env.LLM_PROVIDER?.trim() ||
    (router ? "openrouter" : go ? "opencode-go" : openai ? "openai" : "manual");
  if (provider === "manual" || provider === "cloudflare") return { provider };
  if (provider === "openrouter") {
    if (!router) throw Error("Set OPENROUTER_API_KEY for openrouter.");
    const model = env.LLM_MODEL?.trim() || "google/gemini-3.1-flash-lite";
    const reviewModel = env.LLM_REVIEW_MODEL?.trim();
    for (const id of [model, reviewModel].filter(Boolean)) {
      if (!/^[a-z0-9._-]+\/[a-z0-9._:-]+$/i.test(id))
        throw Error("Use provider/model IDs for OpenRouter.");
    }
    return {
      provider,
      model,
      reviewModel,
      key: router,
      url: "https://openrouter.ai/api/v1/chat/completions",
    };
  }
  if (provider === "opencode-go") {
    if (!go) throw Error("Set OPENCODE_GO_API_KEY for opencode-go.");
    const model = env.OPENCODE_GO_MODEL?.trim() || "qwen3.8-flash";
    if (!/^[a-z0-9][a-z0-9._-]{0,99}$/i.test(model))
      throw Error("Use a bare Go model ID in OPENCODE_GO_MODEL.");
    return {
      provider,
      model,
      key: go,
      url: "https://opencode.ai/inference/go/openai/v1/chat/completions",
    };
  }
  if (provider === "openai") {
    if (!openai) throw Error("Set LLM_API_KEY for openai.");
    return {
      provider,
      model: env.LLM_MODEL || "gpt-4.1-mini",
      key: openai,
      url: "https://api.openai.com/v1/chat/completions",
    };
  }
  throw Error(
    "LLM_PROVIDER must be manual, openrouter, opencode-go, openai or cloudflare.",
  );
}

// Create once per source processing run, including all its batches.
export function createChat(config, send = fetch) {
  const go = config.provider === "opencode-go";
  const headers = {
    Authorization: "Bearer " + config.key,
    "Content-Type": "application/json",
  };
  if (go) {
    headers["User-Agent"] = "Wayword-Vocabulary/1.0";
    headers["x-opencode-session"] = "ses_" + randomUUID().replaceAll("-", "");
  }
  return async (messages) => {
    const res = await send(config.url, {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(90000),
      headers,
      body: JSON.stringify({
        model: config.model,
        ...(config.provider === "openrouter"
          ? { provider: { require_parameters: true }, max_tokens: 3000 }
          : {}),
        response_format: { type: "json_object" },
        messages,
      }),
    });
    if (!res.ok) throw Error("Model unavailable, HTTP " + res.status);
    const choice = (await res.json()).choices?.[0];
    if (choice?.finish_reason === "length") throw Error("output truncated");
    return choice?.message?.content;
  };
}
