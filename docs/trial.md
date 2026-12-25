# Reference trial on the Foliole fork

[The tested revision](https://github.com/diegoami/foliole/commit/6bc04e10a3adb255147ef18780b1d60528fe9203) includes the three fixes below.

| Issue | Change | What to check on an upgrade |
|---|---|---|
| [#3](https://github.com/diegoami/foliole/issues/3) | [Captioned code blocks](https://github.com/diegoami/foliole/pull/1) | Listing 4-1 keeps indentation and the caption follows the code |
| [#4](https://github.com/diegoami/foliole/issues/4) | [mdBook page cleanup](https://github.com/diegoami/foliole/pull/2) | The chapter opens at its heading and ends without duplicate navigation |
| [#5](https://github.com/diegoami/foliole/issues/5) | [SVG validation](https://github.com/diegoami/foliole/pull/6) | Figure 4-2 renders before and after restart |

In Linux Electron, the prepared Markdown imported with 14, 12 and 20 Rust blocks respectively. The reader displayed five, one and one SVG diagrams before and after restart. A separate conversion check used saved HTML. Live fetching was outside the trial.

Repeat in the sandbox. Make two nested extracts, schedule the child, create a cloze, restart and verify priority and source navigation. At the next due session check the cloze, answer and grade. The original trial simulated the next day. Verify the reading position in section 4.2 after a second restart.

The Rustlings exercise ran outside Foliole with rustc --test. The first attempt failed with E0596 and the corrected binding passed one test. The result was imported manually. This was an integration demonstration.
