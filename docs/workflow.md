# From a passage to an independent solution

Use [Chapter 4](../courses/rust/chapter-04/00-start.md) as the example. Follow the same sequence for a new subject.

1. **Set a goal.** Choose one outcome, such as fixing a moved-value error without cloning the String. Use the concept ID `rust.ownership.move` in the exercise note.
2. **Capture.** Import the source into the study library. Keep the URL or book edition and a section identifier. Store private source files under the resources path.
3. **Read and extract.** Select the paragraph and code that explain the move. Highlight them, open the child topic, then highlight a shorter rule inside it. Keep enough context to tell which type the rule concerns.
4. **Schedule.** Postpone the child topic by one day. Set its priority and create a cloze about which binding remains usable. In Flow, recall before revealing and grade the answer honestly.
5. **Practise.** Run Rustlings move_semantics1 for the related mutability exercise. Then try printing the original String after moving it. Distinguish E0596 (mutability) from E0382 (moved value).
6. **Record evidence.** Save a private attempt record using the template below. Manually add a short result note in Foliole. If you needed a hint, retry on a new example after a delay.
7. **Revisit.** Use Go to parent to recover the source. When recall succeeds and code fails, assign a new coding task. A correct cloze alone does not demonstrate programming skill.

## Private attempt template

Copy into ~/learning/attempts. Use an actual attempt date and the exercise version. Never count the reference trial as personal progress.

```text
Date and concept ID
Source URL and section
Exercise and revision
Prediction before running
Compiler diagnostic or test result
Hints or solution consulted
What I can now explain
Next independent task and date
```

## Planned integration

Strata could read the Markdown mirror and compiler outcomes, joining them through concept IDs. Verify how Foliole exports IDs and handles moved or renamed files before automating this. Keep Foliole in charge of review scheduling. Any future write-back should use a supported interface.
