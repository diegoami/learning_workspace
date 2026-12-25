# Data locations and recovery

The [catalog](../workspace.toml) gives Linux defaults. Run `python3 workspace.py check` to see overrides. These are intended locations, not claims about an existing installation. No backup job is installed.

| Data | Authoritative location | How to recover |
|---|---|---|
| Architecture, workflow, reusable lessons | This Git repository | Clone or restore the repository archive |
| Reader code and fixes | [Foliole fork](https://github.com/diegoami/foliole), based on [upstream](https://github.com/campfirium/foliole) | Check out the tested commit from the catalog |
| Public source material | Course URLs and versioned, licensed excerpts | Retain edition and source links with each chapter |
| Private originals, downloads and licensed books | ~/learning/resources | Back up permitted copies privately. Use a bibliographic reference in Git |
| Topics, annotations, cards, schedules and grades | Study library under Data/foliole.db | Foliole owns writes. Restore the whole library including Data, Assets and any sidecars |
| Indexes, feed state and other managed files | Data/foliole-index.db, Data/foliole-feed.db and other library folders | Include the entire library in each snapshot |
| Images and attachments | Assets/ inside the library | Keep together with the database |
| Derived Markdown | Mirror/ inside the library | Regenerate through Foliole. The mirror alone cannot restore scheduling |
| Test imports and simulated reviews | ~/learning/foliole-sandbox | Disposable. Keep sample profiles separate from personal study |
| Exercise solutions and private results | ~/development/rustlings and ~/learning/attempts | Save personal edits and attempt notes outside the umbrella repository |
| Future assessment data | ~/learning/strata/strata.db | Planned. Define migrations and a restore test before using real records |
| Local snapshots | ~/learning-backups | Keep a second encrypted copy outside the WSL distribution |

See [device setup](devices.md) for private replication and the Chapter 4 handoff test. Desktop backups omit attachments.

## Recovery drill

1. Close Foliole completely. Copy the full study directory into a dated snapshot outside the live library. Include private sources, practice files and local path settings in your protected backup set.
2. Copy the completed snapshot off the machine. Keep credentials and recovery keys outside Git. A local WSL directory alone cannot survive loss of the distribution.
3. Disconnect the test environment from the network before opening a restored copy that may retain sync membership. Never reconnect a restored test profile to the live group. Restore a copy into an empty, separate directory. Set only the sandbox path in local.toml to that copy, check the paths and launch the sandbox.
4. Verify a known topic, a diagram, a child extract, its cloze and the next review date. Record the date of the successful drill privately. Restore the usual sandbox path before further testing.

Keep live SQLite files on the Linux filesystem. Avoid syncing live database folders with cloud drives. The ignore rules are a precaution. Review staged content for private information before committing.
