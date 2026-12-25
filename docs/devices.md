# Continue on another device

## Get the shared course

Open [Chapter 4](../courses/rust/chapter-04/00-start.md) in a browser on any device. On each development computer, use Git for the public lessons and tools.

```bash
git clone https://github.com/diegoami/learning_workspace.git
cd learning_workspace
python3 workspace.py check
```

Later, run `git pull --ff-only` before editing. Commit and push only reviewed public changes. Each device has its own ignored local.toml. A Git pull does not update topics already imported into Foliole.

## Continue a review on the same network

Use compatible Foliole builds. Start with disposable libraries on both devices in a separate test group. Linux is experimental and WSL2 discovery is unverified. If a Windows machine cannot discover peers in WSL, try the native Windows build on the same trusted Wi-Fi. Check diagram support before relying on a release build without our fork's fixes.

1. On A, import Chapter 4 once, extract a paragraph from 4.1 and make a cloze. In Foliole settings select **Create Sync Group**.
2. On B, select **Find Sync Group**, request access and approve the expected device on A. For an empty B, accept the group's data. This replaces B's contents. If both have valuable records, back up both first and review the merge option. Avoid overwriting the group.
3. Choose **Sync now**. On B, verify the extract and open Figure 4-2 while A is reachable. Attachments load on demand. Open any material needed offline before leaving.
4. Grade the test cloze once on B and sync again. On A, verify the grade and next due date. Open section 4.2 and check whether your builds also transfer the reading position. Record any mismatch before moving to real data.
5. For actual study, repeat pairing with a separate study group. Keep the sandbox out of it. Sync before switching devices and avoid grading the same card on two disconnected devices.

Keep independent encrypted backups including originals and assets. Desktop Foliole backups omit attachments. A device offline for over 90 days may have to replace its data to rejoin. Preserve unsynced work first. For restore drills, isolate a restored copy from the network and the live group.

## Across different networks

The [fork's sync guide](https://github.com/diegoami/foliole/blob/6bc04e10a3adb255147ef18780b1d60528fe9203/docs/help/en/6-data.md) documents encrypted WebDAV for one Mac and one Android phone. Pair locally first, configure a private WebDAV endpoint on the Mac and compare fingerprints on both screens. Keep credentials out of Git.

For other combinations, sync when reunited or use a single always-on desktop through a private remote desktop connection. The latter requires connectivity and keeps one running copy of Foliole. No relay or remote desktop is provisioned here. Never share a live SQLite directory through a cloud drive.

## Private code and notes

Keep a separate private Git repository for your own exercise solutions and attempt notes. Clone it at the attempts path on each development computer. Pull before starting and push after each session. Use the same concept ID in the commit and Foliole note, for example `rust.ownership.move`. Keep personal sources in private storage with access controls and link them by stable identifiers. Neither private service is configured by this public repository.
