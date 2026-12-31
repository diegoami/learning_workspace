import { parse } from "./parser.mjs";
const $ = (id) => document.getElementById(id);
let state, rows, tab;
const fields = {
  prompt: "Question",
  answer: "Answer or recipe",
  why: "How it works",
  hook: "Memory hook",
  practice: "Try it",
  related: "Related reading (HTTPS)",
};
function add(parent, type, text, fn) {
  const node = document.createElement(type);
  node.textContent = text;
  if (fn) node.onclick = () => run(fn, node);
  parent.append(node);
  return node;
}
async function run(fn, node) {
  if (node) node.disabled = true;
  $("status").textContent = "";
  try {
    await fn();
  } catch (e) {
    $("status").textContent = e.message;
  } finally {
    if (node) node.disabled = false;
  }
}
async function api(action, body = {}) {
  const res = await fetch("/desk", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...body }),
  });
  if (res.status === 401) throw Error("Sign in again by reloading this page.");
  if (!res.ok)
    throw Error(
      "Check the input, provider settings and connection. Maximum 80 highlights per batch.",
    );
  return res.json();
}
function preview(data) {
  rows = data.filter((r) => r.text?.trim());
  if (!rows.length || rows.length > 80) throw Error("Choose 1–80 highlights.");
  $("summary").textContent = rows.length + " highlights";
  $("list").replaceChildren();
  for (const r of rows)
    add(
      $("list"),
      "li",
      [r.position, r.text, r.note].filter(Boolean).join(" · "),
    );
  $("preview").hidden = false;
  $("ai").checked = false;
  $("consent").hidden = !state.provider;
  $("provider").textContent =
    " Send titles, locations, highlights and notes to " +
    state.provider +
    " for suggested cards. API charges may apply.";
  $("manual").textContent =
    "Without AI, matching local recipes are suggested. Other drafts need your edits.";
  $("preview").scrollIntoView();
}
const form = $("source");
form.oninput = () => ($("preview").hidden = true);
form.onsubmit = (e) => {
  e.preventDefault();
  const { title, url, text } = Object.fromEntries(new FormData(form));
  run(() => preview(parse(text).map((r) => ({ ...r, title, url }))));
};
$("example").onclick = () => {
  form.elements.title.value = state.example.title;
  form.elements.text.value = state.example.text;
  form.elements.url.value = "";
  form.requestSubmit();
};
$("file").onchange = (e) =>
  run(async () => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    $("preview").hidden = true;
    const text = await file.text();
    if (!file.name.endsWith(".json")) {
      form.elements.text.value = text;
      return;
    }
    const { source, extracts } = JSON.parse(text);
    preview(
      extracts.map((r) => ({
        title: source.title,
        author: source.authors?.join(", "),
        url: r.url || source.url,
        related: r.relatedUrl,
        text: r.text,
        note: r.note,
        color: r.color,
        position: "Location " + r.location,
      })),
    );
  });
$("submit").onclick = () =>
  run(async () => {
    const ai = $("ai").checked;
    const { added } = await api("import", { rows, ai });
    $("preview").hidden = true;
    form.reset();
    await openTab(ai ? "Queue" : "Inbox");
    $("status").textContent =
      added + " added · " + (rows.length - added) + " duplicates";
  }, $("submit"));
function context(parent, r) {
  const d = add(parent, "details", "");
  add(d, "summary", [r.title, r.position].filter(Boolean).join(" · "));
  add(d, "blockquote", r.text);
  if (r.note) add(d, "p", r.note);
  for (const [name, url] of [
    ["Source ↗", r.url],
    ["Related reading ↗", r.related],
  ])
    if (url) {
      const a = add(d, "a", name + "  ");
      a.href = url;
      a.target = "_blank";
      a.rel = "noreferrer";
    }
}
function pending(r) {
  return ["failed", "pending"].includes(r.status);
}
async function decide(rows) {
  const { changed } = await api("decide", { rows });
  await openTab(tab);
  $("status").textContent = changed + " updated";
}
const edits = new Map();
function inbox() {
  const box = $("drafts");
  box.replaceChildren();
  const list = state.items.filter(pending);
  if (!list.length)
    add(box, "p", "No drafts waiting. Check the queue or add a source.");
  const complete = (d) =>
    Object.keys(fields).every((k) => k === "related" || d[k]?.trim());
  const batch = [];
  for (const r of list) {
    const a = add(box, "article", "");
    add(a, "small", r.position || "Note");
    add(a, "blockquote", r.text);
    if (r.note) add(a, "p", r.note);
    if (r.status === "failed")
      add(
        a,
        "p",
        (r.failure || "Generation failed.") + " Edit here or retry in Queue.",
      );
    const d = edits.get(r.id) || {
      id: r.id,
      status: "accepted",
      ...r.choices[0],
      related: r.related,
      selected: 0,
    };
    edits.set(r.id, d);
    batch.push(d);
    const inputs = {};
    function fill() {
      for (const key in inputs) inputs[key].value = d[key] || "";
    }
    r.choices.forEach((c, i) => {
      if (!c.prompt) return;
      const l = add(a, "label", "");
      const radio = add(l, "input", "");
      radio.type = "radio";
      radio.name = r.id;
      radio.checked = i === d.selected;
      l.append(c.prompt);
      radio.onchange = () => {
        Object.assign(d, c, { selected: i });
        fill();
      };
    });
    const sel = (inputs.kind = add(a, "select", ""));
    for (const k of [
      "Recipe",
      "Concept",
      "Technique",
      "Pattern",
      "Pitfall",
      "Decision",
    ])
      add(sel, "option", k);
    sel.onchange = () => (d.kind = sel.value);
    for (const [k, v] of Object.entries(fields)) {
      const input = (inputs[k] = add(
        add(a, "label", v),
        k === "related" ? "input" : "textarea",
        "",
      ));
      if (k === "answer") input.rows = 4;
      input.oninput = () => (d[k] = input.value);
    }
    fill();
    const buttons = add(a, "div", "");
    buttons.className = "row";
    add(buttons, "button", "Accept", () => {
      if (!complete(d))
        throw Error(
          "Fill in the question, answer, explanation, hook and exercise.",
        );
      return decide([d]);
    });
    add(buttons, "button", "Skip", () =>
      decide([{ id: r.id, status: "skipped" }]),
    ).className = "light";
  }
  $("batch").hidden = !list.length;
  $("batch").onclick = () =>
    run(() => {
      const valid = batch.filter(complete);
      if (!valid.length) throw Error("No complete drafts yet.");
      return decide(valid.slice(0, 80));
    }, $("batch"));
}
function queue() {
  const box = $("jobs");
  box.replaceChildren();
  $("stats").textContent =
    state.items.filter((r) => r.status === "queued").length +
    " queued · " +
    state.items.filter(r => r.status === "failed").length +
    " failed · " + state.items.filter(r => r.status === "pending").length + " pending";
  for (const r of state.items) {
    const a = add(box, "article", "");
    add(a, "small", r.status);
    if (r.status === "failed" && r.failure) add(a, "p", r.failure);
    context(a, r);
    if (r.status === "skipped")
      add(a, "button", "Restore", () =>
        decide([{ id: r.id, status: "pending" }]),
      );
    if (pending(r))
      add(a, "button", "Review", async () => {
        await openTab("Inbox");
        $("drafts").children[
          state.items.filter(pending).findIndex((x) => x.id === r.id)
        ]?.scrollIntoView();
      });
    if (r.status === "failed" && state.provider)
      add(a, "button", "Retry with " + state.provider, async () => {
        await api("retry", { id: r.id });
        edits.delete(r.id);
        await openTab("Queue");
      });
  }
}
function practice() {
  const box = $("study");
  box.replaceChildren();
  const r = state.items.find((i) => i.id === state.queue[0]);
  if (!r) {
    add(box, "h1", "Nothing due right now");
    add(
      box,
      "p",
      "Check Progress for upcoming reviews, or accept new cards in Inbox.",
    );
    return;
  }
  const c = r.choices[0];
  add(box, "h1", c.prompt);
  const reveal = add(box, "button", "Reveal answer", () => {
    reveal.hidden = true;
    solution.hidden = false;
  });
  const solution = add(box, "article", "");
  solution.hidden = true;
  add(solution, "small", c.kind);
  add(solution, "pre", c.answer);
  for (const k of ["why", "hook", "practice"]) {
    add(solution, "strong", fields[k]);
    add(solution, "p", c[k]);
  }
  const buttons = add(solution, "div", "");
  buttons.className = "row";
  const event = "fsrs1-0-" + crypto.randomUUID();
  ["Again", "Hard", "Good", "Easy"].forEach((g, score) =>
    add(buttons, "button", g + " · " + r.intervals[score], async () => {
      state = await api("rate", { id: r.id, score, event });
      render();
    }),
  );
  context(box, r);
}
function render() {
  $("name").textContent = state.name;
  $("count").textContent = state.queue.length + " ready";
  for (const s of document.querySelectorAll("main>section"))
    s.hidden = s.id !== tab;
  for (const b of document.querySelectorAll("nav button"))
    b.setAttribute("aria-pressed", String(tab === b.dataset.tab));
  if (tab === "Queue") queue();
  if (tab === "Inbox") inbox();
  if (tab === "Practice") practice();
  if (tab === "Progress") {
    const box = $("progress");
    box.replaceChildren();
    const deck = state.items.filter((r) => r.status === "accepted");
    add(
      box,
      "p",
      deck.length +
        " cards · " +
        state.reviews +
        (state.reviews === 1 ? " rating" : " ratings") +
        " · FSRS · 20 new per day",
    );
    for (const r of deck) {
      const a = add(box, "article", "");
      add(a, "small", r.due ? new Date(r.due).toLocaleString() : "New");
      add(a, "p", r.choices[0].prompt);
      context(a, r);
    }
  }
}
async function openTab(name) {
  state = await api("state");
  tab =
    name ||
    (state.queue.length
      ? "Practice"
      : state.items.some(pending)
        ? "Inbox"
        : "Sources");
  render();
  window.scrollTo(0, 0);
}
for (const b of document.querySelectorAll("nav button"))
  b.onclick = () => run(() => openTab(b.dataset.tab), b);
setInterval(() => {
  if (tab === "Queue" && !document.hidden)
    run(async () => {
      const s = await api("state");
      if (tab === "Queue") {
        state = s;
        render();
      }
    });
}, 5000);
run(() => openTab());
