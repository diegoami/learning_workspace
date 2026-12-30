import test from "node:test";
import assert from "node:assert/strict";
import { api, processQueue } from "./study.mjs";
import { localEnv } from "./local.mjs";
import { parse } from "../web/parser.mjs";
const rows = parse(
  "Pink Markierung | Stelle: 1.145\nexample\nPink Markierung | Stelle: 1.145\nexample two",
).map((r) => ({ ...r, title: "Test" }));
const state = (e) => api(e, { action: "state" });
const example = {
  kind: "Recipe",
  prompt: "Prepare tea?",
  answer: "Steep tea",
  why: "Extraction",
  hook: "Time and temperature",
  practice: "Compare two cups",
};
test("Keep distinct passages at one position, reject duplicates and unsafe links", async () => {
  const e = localEnv();
  assert.equal(rows[0].position, "Location 1145");
  for (const n of [2, 0])
    assert.equal((await api(e, { action: "import", rows })).added, n);
  await assert.rejects(
    api(e, { action: "import", rows: [{ ...rows[0], url: "javascript:1" }] }),
  );
  assert.equal((await state(e)).queue.length, 0);
});
test("Queue, alternative interpretation, approval and idempotent FSRS grading", async () => {
  const e = { ...localEnv(), LLM_PROVIDER: "openai", LLM_API_KEY: "fake" };
  await api(e, { action: "import", rows, ai: true });
  await processQueue(e, async () =>
    JSON.stringify({ cards: [example, { ...example, prompt: "Second?" }] }),
  );
  await processQueue(e, async () => "bad");
  const [a, b] = (await state(e)).items;
  assert.equal(b.status, "failed");
  await api(e, {
    action: "decide",
    rows: [{ id: a.id, status: "accepted", ...a.choices[1] }],
  });
  assert.deepEqual((await state(e)).queue, [a.id]);
  for (let i = 0; i < 2; i++) {
    const result = await api(e, {
      action: "rate",
      id: a.id,
      event: "e1",
      score: 2,
    });
    assert.equal(result.reviews, 1);
    assert.equal(result.items[0].choices[0].prompt, "Second?");
    assert.ok(result.items[0].due > Date.now());
    assert.deepEqual(result.queue, []);
  }
});
test("Preserve decisions through reimport, restore skips and reject incomplete drafts", async () => {
  const e = localEnv();
  await api(e, { action: "import", rows });
  const [r] = (await state(e)).items;
  const decide = (status) =>
    api(e, { action: "decide", rows: [{ id: r.id, status }] });
  await decide("skipped");
  await api(e, { action: "import", rows });
  assert.equal((await state(e)).items[0].status, "skipped");
  await decide("pending");
  await assert.rejects(decide("accepted"));
  assert.equal((await state(e)).items[0].status, "pending");
});

test("Hosted desk requires an owner session and same-origin requests", async () => {
  const {default: worker} = await import("./worker.mjs")
  const env = localEnv()
  const origin = "https://desk.example"
  const call = (path, site=origin) => worker.fetch(new Request(origin+path,{
    method:"POST", headers:{Origin:site,"Content-Type":"application/json"},
    body:JSON.stringify({action:"state"})
  }),env)
  assert.equal((await call("/desk")).status,401)
  assert.equal((await call("/desk","https://other.example")).status,403)
  const gate = await worker.fetch(new Request(origin+"/study/"),env)
  assert.match(await gate.text(),/Sign in with GitHub/)
})
