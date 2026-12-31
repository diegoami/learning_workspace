# Learning workspace
**[Reading desk web app](STUDY.md)** · Run `npm ci` and `npm start` with Node.js 24+ for Sources, Queue, Inbox, Practice and Progress.


## Kindle highlights

Run `python3 app/server.py` and open the printed address. Choose **Kindle highlights** to [import a book, review draft questions and return to the original passage](SOURCES.md). Approved cards and ratings stay in ignored local SQLite storage.

Turn a passage into something you can do. Fork this project to adapt the method or try the included practice app with invented data.

## Try a five-minute lesson

Run `python3 app/server.py` with Python 3.11+ and open the printed address. No account, external service or dependencies are needed. Read one rule about an imaginary ferry, paraphrase it, answer from memory and apply it to a new case. Check your reasoning and set a return date. Refresh to see the saved attempt.

[Study process](docs/process.md) · [Architecture and data ownership](docs/architecture.md) · [Optional Rust and Foliole walkthrough](FOLIOLE.md)

## Make it yours

A public fork works for improving this method and sharing fictional lessons. GitHub [keeps forks of public projects public](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-permissions-and-visibility-of-forks). For personal work create a separate **empty private** repository, then use a fresh clone. Replace YOUR_NAME and verify the destination before adding personal data.

```bash
git clone --single-branch https://github.com/diegoami/learning_workspace.git my-lab
cd my-lab
git remote rename origin upstream
git remote set-url --push upstream DISABLED
git remote add origin https://github.com/YOUR_NAME/my-lab.git
git config remote.pushDefault origin
git push -u origin main
```

Copy demo/lessons.json to personal/lessons.json in the private copy and adapt it. The public ignore rules exclude personal/ as a precaution. Remove that one exclusion **only in the private copy** and run `python3 app/server.py --personal`. Commit lessons and individual learning records selectively. See [the update procedure](docs/architecture.md) before merging template changes.

The original Rust chapter is a reusable licensed example. No study history is bundled. Foliole is an optional reading tool. The practice app works independently.
