# Architecture and ownership

```mermaid
flowchart LR
  P[Public method and app] -->|reviewed Git merge| L[Private lab]
  D[Fictional lessons] --> A[Demo mode]
  L --> B[Practice mode]
  S[Personal lessons] --> B
  B --> E[Attempt files]
  T[Exercises or external tools] -->|observations| B
```

| What | Owner and location |
|---|---|
| Workflow, app source, fictional data and redistributable examples | Public Git repository |
| Subject plans, personal lesson catalog and original exercises | Private Git repository under personal/ |
| Recall, practice evidence, self-assessment and next date | One JSON file per attempt in personal/records/ in private mode. Demo writes only to ignored .local/demo/ |
| Books, credentials, Foliole databases and attachments | Keep outside Git. Store source references and back up separately |

The Python service binds to loopback and serves only the app and selected lesson data. It never executes student code. Run it on a trusted computer. There is no network login or hosted service. Never expose the development server to the Internet. Git transfers saved files between clones. It does not provide live synchronization. Pull before studying, commit and push afterwards. A private Git host can read committed material. Never commit secrets.

## Bring in a public improvement

In the private clone, check `git remote -v`. Only the private origin should have a working push URL. Fetch with `git fetch upstream main`, inspect `git diff HEAD...upstream/main` especially server and browser code, then run `git merge upstream/main` and test both modes. Keep upstream push disabled. Contribute generic fixes from a clean public clone with fictional data. Never open a public pull request from private history.

If the stamp of the latest attempt differs between devices, pull the records before deciding what to practise. Files use unique names so two independent sessions survive a merge. Dates are manually chosen. No Foliole database is read or written by the practice app.
