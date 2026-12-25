# Learning workspace

Start with [Rust ownership in three sessions](courses/rust/chapter-04/00-start.md). The first goal is to predict what happens to a moved String, explain why and fix a program that uses the old binding.

| I want to… | Where to go |
|---|---|
| Continue on another device | [Device setup and sync test](docs/devices.md) |
| Set up the reader on WSL2 | [First run](docs/setup.md) |
| Trace a reading passage to a practical exercise | [Study workflow](docs/workflow.md) |
| Find the owner and location of each record | [Storage and recovery](docs/storage.md) |
| Find app repositories, tested revisions and path defaults | [Workspace catalog](workspace.toml) |
| Check the results from the fork | [Chapter 4 trial](docs/trial.md) |

## Architecture

```mermaid
flowchart TD
  G["This repository • guides, catalog and reusable course materials"] -->|select a chapter| F["Foliole"]
  W["External books, articles and documentation"] -->|import| F
  F <-->|Foliole LAN sync| B["Foliole on another device"]
  F -->|topics, extracts, cards and scheduling| D[("Foliole SQLite")]
  F -->|attachments| A["Local assets"]
  F -->|export| M["Markdown mirror"]
  G -->|exercise link| R["Rustlings and Rust compiler"]
  R -->|local attempts| P["Practice files and test results"]
  P -->|manual study note| F
  M -.->|planned read access| S["Strata • proposed Rust companion"]
  P -.->|planned assessment| S
  S -.-> T[("Proposed Strata SQLite")]
```

**Git tracks the system design and reusable lessons.** Foliole sync groups carry personal study data between paired devices. Keep private code and backups separate from this public repository. Foliole runs independently of this checkout. The catalog links to separate repositories so you can upgrade one app without moving any study data.

## Add a subject

1. Add a guide under `courses/<subject>/` with a concrete outcome, reading links, recall prompts and a task that demonstrates the skill.
2. Add a course entry in `workspace.toml`. Use stable concept IDs and public source URLs. Include redistribution terms for any copied materials.
3. Run `python3 workspace.py check`. Review staged files for private notes, credentials and restricted content before pushing.

The [Rust Book](https://github.com/rust-lang/book) excerpts and diagrams are adapted under the [included MIT license](courses/rust/chapter-04/LICENSE-MIT). Each section links to its source. Other applications retain their own licenses.
