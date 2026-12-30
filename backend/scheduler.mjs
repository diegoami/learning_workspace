import { fsrs, createEmptyCard } from "ts-fsrs";
export const day = 86400000;
export const defaults = { retention: 90, daily: 20, updated: 0 };
export function validSettings(s) {
  return (
    s &&
    Number.isInteger(s.daily) &&
    s.daily >= 0 &&
    s.daily <= 500 &&
    Number.isInteger(s.retention) &&
    s.retention >= 70 &&
    s.retention <= 97 &&
    Number.isSafeInteger(s.updated) &&
    s.updated > 0
  );
}
// Old events have no mode. Their shared history seeds each independent schedule.
// The event namespace survives old clients and backups without changing card IDs.
export function compare(a, b) {
  return a.at - b.at || (a.event === b.event ? 0 : a.event < b.event ? -1 : 1);
}
export function schedule(reviews, mode, settings = defaults, now = Date.now()) {
  const engine = fsrs({
    request_retention: settings.retention / 100,
    enable_fuzz: false,
    enable_short_term: false,
  });
  const cards = new Map(),
    seen = new Set();
  let introduced = 0;
  function choices(id, at) {
    const date = new Date(at);
    return engine.repeat(cards.get(id) ?? createEmptyCard(date), date);
  }
  for (const r of [...reviews].sort(compare)) {
    const tag = /^fsrs1-([0-3])-/.exec(r.event);
    if (tag && Number(tag[1]) !== mode) continue;
    if (r.event && seen.has(r.event)) continue;
    if (r.event) seen.add(r.event);
    const prev = cards.get(r.id),
      date = new Date(r.at);
    if (!prev && Math.floor(r.at / day) === Math.floor(now / day)) introduced++;
    cards.set(
      r.id,
      engine.next(prev ?? createEmptyCard(date), date, r.score + 1).card,
    );
  }
  return {
    cards,
    remaining: Math.max(0, settings.daily - introduced),
    intervals(id, at) {
      const results = choices(id, at);
      return [1, 2, 3, 4].map(
        (grade) => (results[grade].card.due.getTime() - at) / day,
      );
    },
  };
}
export function label(days) {
  if (days < 1 / 24) return Math.round(days * 1440) + " min";
  if (days < 1) return Math.round(days * 24) + " hr";
  return days + " day" + (days === 1 ? "" : "s");
}
