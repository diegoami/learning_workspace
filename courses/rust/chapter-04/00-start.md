# Rust ownership in three sessions

Keep the diagrams beside the Markdown files. Import the three numbered sections as separate Foliole topics. This study copy removes website controls, labels Rust fences and uses local diagram paths. If an image does not display in the reader, open the matching SVG alongside it. The material includes deliberate compiler errors. Predict the result before trying an example.

## Session 1 · Who owns the string?

Read 4.1 through Figure 4-4. Extract the example containing “let s2 = s1” as a child topic. Create a recall item asking which binding can still be used. Schedule the extract for tomorrow and bookmark the next paragraph. Close and reopen the reader, then check whether the item leads back to the passage.

Try this in a fresh Rust playground or Cargo project.

```rust
fn main() {
    let first = String::from("Ferris");
    let second = first;
    println!("{first} {second}");
}
```

Predict the compiler diagnostic. Change one line to let both names print without cloning. Explain which binding owns the allocation.

## Session 2 · Who can change the value?

Before opening 4.2, solve yesterday’s example again without hints. Then extract the rule for mutable references. Write a function that appends an exclamation mark to a borrowed String. Call it twice on the same variable and print the result. Explain why two successive calls work.

## Session 3 · Why borrow a slice?

Read 4.3. Write a function taking &str and returning the first word as a borrowed &str. Test an empty input, a single word and “café noir”. Explain why clearing the original String before the last use of the returned slice would be a problem.

## Review log

Record recall and programming separately. After a week, attempt a fresh variation without looking at the book.

| Concept | Explained unaided | Code passed | Hint needed | Next review |
|---|---|---|---|---|
| Move | | | | |
| Mutable borrow | | | | |
| Slice | | | | |

## Check after attempting

The first example uses a moved binding, producing E0382. Borrow with let second = &first. For the second exercise use a parameter of type &mut String and call push('!'). Each call can finish borrowing before the next starts. For the third exercise try split_whitespace().next().unwrap_or(""). The slice must remain valid while it is used.
