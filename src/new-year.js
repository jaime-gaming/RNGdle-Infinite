// New Year's Eve: the last day of the RNGmas window runs an hourly world event.
//
// The player does nothing to earn it: while the clock is inside an hour slot on
// 31 December UTC, every roll banks the slot's multiplier on top of their own
// boosts. Each slot is a different banner and a different strength, so the day
// has a rhythm instead of one flat buff, and the banner above the header always
// says which one is live and what the next one is.

export const NEW_YEAR_EVE = Date.UTC(2026, 11, 31);
export const NEW_YEAR_END = NEW_YEAR_EVE + 24 * 60 * 60 * 1000;
export const NEW_YEAR_HOUR_MS = 60 * 60 * 1000;

// One entry per UTC hour. The multiplier climbs through the day and peaks at
// midnight, which is the moment the banner is counting down to.
export const NEW_YEAR_HOURS = [
  { hour: 0, name: "Countdown opening", mult: 1.5, accent: "#7dd3fc" },
  { hour: 1, name: "Icicle drift", mult: 1.5, accent: "#7dd3fc" },
  { hour: 2, name: "Frost surge", mult: 1.75, accent: "#a5f3fc" },
  { hour: 3, name: "Snowblind", mult: 1.75, accent: "#a5f3fc" },
  { hour: 4, name: "Ember hour", mult: 2, accent: "#fb923c" },
  { hour: 5, name: "Coal rain", mult: 2, accent: "#fb923c" },
  { hour: 6, name: "Dawn odds", mult: 2.25, accent: "#fde68a" },
  { hour: 7, name: "Gold rush", mult: 2.25, accent: "#fde68a" },
  { hour: 8, name: "Lantern run", mult: 2.5, accent: "#fbbf24" },
  { hour: 9, name: "Market spike", mult: 2.5, accent: "#fbbf24" },
  { hour: 10, name: "Midday surge", mult: 2.75, accent: "#f0abfc" },
  { hour: 11, name: "Overdrive", mult: 2.75, accent: "#f0abfc" },
  { hour: 12, name: "Noon cascade", mult: 3, accent: "#c4b5fd" },
  { hour: 13, name: "Reroll storm", mult: 3, accent: "#c4b5fd" },
  { hour: 14, name: "Prism hour", mult: 3.25, accent: "#a78bfa" },
  { hour: 15, name: "Wild digits", mult: 3.25, accent: "#a78bfa" },
  { hour: 16, name: "Dusk push", mult: 3.5, accent: "#818cf8" },
  { hour: 17, name: "Lantern blaze", mult: 3.5, accent: "#818cf8" },
  { hour: 18, name: "Final sprint", mult: 4, accent: "#f472b6" },
  { hour: 19, name: "Last light", mult: 4, accent: "#f472b6" },
  { hour: 20, name: "Golem echo", mult: 4.5, accent: "#f87171" },
  { hour: 21, name: "Cascade", mult: 4.5, accent: "#f87171" },
  { hour: 22, name: "Shattered odds", mult: 5, accent: "#fbbf24" },
  { hour: 23, name: "Midnight drop", mult: 5, accent: "#fde047" },
];

const HOUR_BY_NUMBER = new Map(
  NEW_YEAR_HOURS.map((entry) => [entry.hour, entry]),
);

const hourIndexAt = (at) => Math.floor((at - NEW_YEAR_EVE) / NEW_YEAR_HOUR_MS);

// Everything the banner and the roll logic need about "right now". Outside the
// day every field is null/0 so callers can branch on `active` alone.
export function newYearHour(at) {
  if (!Number.isFinite(at) || at < NEW_YEAR_EVE || at >= NEW_YEAR_END) {
    return {
      active: false,
      hour: null,
      entry: null,
      startsAt: null,
      endsAt: null,
      endsInMs: 0,
      next: null,
      nextAt: null,
      mult: 1,
    };
  }
  const index = hourIndexAt(at);
  const entry = HOUR_BY_NUMBER.get(index) ?? NEW_YEAR_HOURS.at(-1);
  const startsAt = NEW_YEAR_EVE + index * NEW_YEAR_HOUR_MS;
  const endsAt = Math.min(startsAt + NEW_YEAR_HOUR_MS, NEW_YEAR_END);
  const next =
    index + 1 < NEW_YEAR_HOURS.length ? NEW_YEAR_HOURS[index + 1] : null;
  return {
    active: true,
    hour: index,
    entry,
    startsAt,
    endsAt,
    endsInMs: Math.max(0, endsAt - at),
    next,
    nextAt: next ? endsAt : null,
    mult: entry.mult,
  };
}

// The multiplier a roll banks. A roll credited after the hour closed keeps the
// rate it was rolled at, so a slow save never loses an event it earned.
export function newYearMultiplier(at, rolledAt = at) {
  const slot = newYearHour(Number.isFinite(rolledAt) ? rolledAt : at);
  return slot.active ? slot.mult : 1;
}

export function newYearStartsInMs(at) {
  return Number.isFinite(at) ? Math.max(0, NEW_YEAR_EVE - at) : 0;
}

export function newYearIsToday(at) {
  return Number.isFinite(at) && at >= NEW_YEAR_EVE && at < NEW_YEAR_END;
}

// The banner shows the day before the event as a teaser, mirroring how the
// RNGmas notice starts talking before its own start date.
export function newYearVisible(at, leadMs = 24 * 60 * 60 * 1000) {
  return (
    Number.isFinite(at) && at >= NEW_YEAR_EVE - leadMs && at < NEW_YEAR_END
  );
}
