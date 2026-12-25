# First run on WSL2

Use Ubuntu with WSLg for graphical apps, Git, Python 3.11+, a native C++ build toolchain and Node 26.15.1. The Linux Electron trial used a virtual display. WSLg remains unverified. Run these commands in the Linux shell. Keep this checkout and Foliole in sibling directories.

From this repository, inspect the proposed paths before starting anything.

```bash
python3 workspace.py check
```

Missing directories are normal before the first session. To change the storage defaults, create an ignored `local.toml` in the repository root with only the keys you want to change, for example

```toml
study = "~/study/main"
sandbox = "~/study/test"
```

For a new Foliole checkout, use the revision tested with the course.

```bash
mkdir -p ~/development
git clone --branch dev https://github.com/diegoami/foliole.git ~/development/foliole
(
  cd ~/development/foliole || exit 1
  git switch --detach 6bc04e10a3adb255147ef18780b1d60528fe9203
  npm ci
)
python3 workspace.py sandbox
```

For an existing checkout, check its revision with `git -C ~/development/foliole rev-parse HEAD`. Keep your current branch if you have local work. The launcher uses the current checkout and never switches branches.

Exit the Foliole tutorial flow. Click **Import** and select the three numbered 4.x Markdown files in [Chapter 4](../courses/rust/chapter-04/). Keep the SVG files beside them. Check Figure 4-2 and create a disposable highlight. Quit the app completely before switching libraries. Verify the sandbox path with the check command.

Once satisfied, run `python3 workspace.py study` for personal study. Import the sections once into this library. A new empty location opens a new library. If you already have study data, point the study path at that library before starting. Keep a backup before using a newer development build.

## Practice tools

Install Rust through [rustup](https://rustup.rs/). Run `cargo install rustlings` and then `rustlings init` from ~/development for a new set of exercises. From ~/development/rustlings run `rustlings`. Exercise files contain your edits. Keep them separate from a clean upstream checkout.
