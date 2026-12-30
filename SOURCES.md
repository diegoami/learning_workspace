# Kindle highlights → source-linked questions

Run `python3 app/server.py` from the repository root with Python 3.11+. Open the exact address printed in the terminal. If you land on Practice desk, choose **Kindle highlights**. The server listens on 127.0.0.1. When the default port is busy it chooses a free port.

## Import one book

1. Open [Kindle Notebook](https://read.amazon.com/notebook), sign in there and choose a book. Copy the highlights including their location headings. Use **Try an example** for fictional material.
2. Enter the title with edition and keep the author spelling consistent across imports. Optionally paste the book's HTTPS link. Paste the highlights or select a UTF-8 text file. Choose **Preview questions**.
3. Check the quotes, notes and counts. Keep a direct passage link if available under **Source links**. A separate URL can point to related material. The generic Notebook link opens the library. Use the book title, location and quoted text to navigate from there.
4. Edit a draft or select part of a quote and click **Hide selection**. Uncheck anything you do not want. Choose **Save selected**.
5. Recall silently and reveal the answer. **View original highlight** is available before and after the reveal. Rating records the choice and advances to the next question. This release has no spaced repetition or cross-device syncing for Kindle cards.

### Supported clipboard examples

```text
Aqua Markierung | Stelle: 1.044
Optionen
The ferry stops at the north pier.
Notiz: Check this on the island map.

Yellow highlight | Location: 1,044
The last crossing leaves before sunset.
```

Also supported are English headings such as `Highlight (Yellow) - Page 4 | Location 912`, notes with their own matching location immediately after a highlight, and multiline text. Paste one book at a time. The parser ignores the preamble. Check ambiguous headings and incomplete selections in the preview. Raw Kindle HTML, screenshots and automatic account access are outside this importer.

### Drafts and duplicates

Drafts are local. A subject can include a `catalog` in study.json mapping exact highlight text to an object with `prompt`, `answer` and an HTTPS `related` link. Otherwise the app blanks a long word as an editable suggestion. Single words need a question. Duplicate identity uses title, author, position and text. Different excerpts at one location remain distinct. The first accepted version wins. Reimporting does not replace existing notes or questions.

A prepared JSON file can also go straight to preview. It contains a single `source` with id, title, authors array and url, an `extracts` array with id, sourceId, location, text and optional color, note, url and relatedUrl, and one entry in `questions` per extract with extractId, prompt and answer. Only approved cards are saved.

## Data ownership

Approved cards, source details and ratings are in the ignored file `.local/kindle.sqlite3`. The app uses the same local database from either entry point. Close the server before making a private backup. Keep exported notes and question JSON outside Git. Only share synthetic fixtures or reusable course configuration. The service has no login, so keep it on loopback. A Git clone does not include your private database.
