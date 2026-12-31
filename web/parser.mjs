export function parse(text) {
  const rows = [];
  let current, part;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const match =
      /^(.*?)(highlight|markierung|notiz|note)\b.*?\b(location|stelle|position|page|seite)\s*:?\s*([\d.,]+(?:\s*[-–]\s*[\d.,]+)?)(?:\s*\|\s*(?:location|stelle)\s*:?\s*([\d.,]+))?/i.exec(
        line,
      );
    if (match) {
      const [, color, type, unit, n, pageLoc] = match;
      const position =
        (!pageLoc && /page|seite/i.test(unit) ? "Page " : "Location ") +
        (pageLoc || n).replace(/[.,\s]/g, "");
      if (/notiz|note/i.test(type) && current?.position === position) {
        part = "note";
        continue;
      }
      current = { position, color: color.trim(), text: "", note: "" };
      rows.push(current);
      part = "text";
    } else if (current && !/^(Optionen|Options)$/i.test(line)) {
      if (/^(Notiz|Note):/i.test(line)) {
        part = "note";
        current.note = line.slice(line.indexOf(":") + 1).trim();
      } else current[part] += (current[part] ? "\n" : "") + raw;
    }
  }
  return (
    rows.length ? rows : text.split(/\r?\n\s*\n/).map((text) => ({ text }))
  ).filter((r) => r.text.trim());
}
