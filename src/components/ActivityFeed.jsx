import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  History,
  Coins,
  Medal,
  PawPrint,
  ShoppingBag,
  Check,
  RotateCcw,
  Share2,
  Bookmark,
  ChevronDown,
  ChevronRight,
  Gift,
  Hammer,
  ListChecks,
  Send,
  Star,
  Tag,
  TriangleAlert,
  Infinity as InfinityIcon,
} from "lucide-react";
import NumberBox from "./NumberBox";
import { skillById, skillEffectChips } from "../skills.js";
import { badges } from "../badges";
import { formatEP, buildShareTextFromHistory } from "../roll-data";
import {
  HISTORY_LIMIT,
  HISTORY_WARNING,
  historyCycles,
  isEventRecord,
  isOfflineRollEntry,
  removableCount,
} from "../history-log.js";
import { CADENCE_NAME } from "../tasks.js";
import { BOOKMARK_LIMIT } from "../progress.js";
import { productById } from "../shop-data.js";
import { dejaVuIds } from "../deja-vu.js";
import {
  chestById,
  chestHistorySummary,
  describeGrantedReward,
  tierLabel,
} from "../chests.js";
import { ChestMark } from "./game-icons.jsx";
import "../activity.css";
import "../chests.css";

const SLIM_EVENT_TYPES = new Set([
  "task",
  "task-bonus",
  "purchase",
  "equip",
  "boost",
  "pass-reward",
  "pass-mission",
  "pass-upgrade",
  "chest-drop",
  "pet",
  "sale-reward",
  "advent-claim",
  "winter-daily",
  "winter-ornament",
  "winter-cabin",
  "winter-exchange",
  "winter-market",
  "rngween-hourly",
  "rngween-exchange",
  "rngween-world-exchange",
]);

const TIER_ORDER = {
  trash: 0,
  common: 1,
  uncommon: 2,
  rare: 3,
  epic: 4,
  anomaly: 5,
  mythic: 6,
  godly: 7,
};

const ROUTINE_BATCH_TYPES = new Set([
  "task",
  "task-bonus",
  "purchase",
  "equip",
  "boost",
  "pass-mission",
]);

const ROUTINE_BATCH_LABELS = {
  task: "tasks claimed",
  "task-bonus": "task bonuses claimed",
  purchase: "shop purchases",
  equip: "equipment changes",
  boost: "boost activations",
  "pass-mission": "Pass missions completed",
};

function groupDisplayEvents(list, allowGrouping, allowRoutineGrouping = false) {
  if (!allowGrouping) return list.map((event) => ({ kind: "single", event }));
  const items = [];
  let i = 0;
  while (i < list.length) {
    const first = list[i];
    if (isOfflineRollEntry(first)) {
      let j = i + 1;
      while (j < list.length && isOfflineRollEntry(list[j])) {
        j += 1;
      }
      const batch = list.slice(i, j);
      if (batch.length >= 2) {
        let totalEP = 0;
        let totalDraws = 0;
        let best = batch[0];
        for (const row of batch) {
          totalEP += Number(row.ep) || 0;
          totalDraws +=
            Number.isSafeInteger(row.draws) && row.draws > 0 ? row.draws : 1;
          const rankDiff =
            (TIER_ORDER[row.tier] ?? 0) - (TIER_ORDER[best.tier] ?? 0);
          if (
            rankDiff > 0 ||
            (rankDiff === 0 && (row.ep ?? 0) > (best.ep ?? 0))
          ) {
            best = row;
          }
        }
        items.push({
          kind: "offline-group",
          id: `offgrp:${batch[0].id}:${batch.length}`,
          entries: batch,
          totalEP,
          totalDraws,
          best,
          newestAt: batch[0].at,
          oldestAt: batch[batch.length - 1].at,
        });
        i = j;
        continue;
      }
    }
    if (
      allowRoutineGrouping &&
      ROUTINE_BATCH_TYPES.has(first?.type) &&
      !isEventRecord(first)
    ) {
      let j = i + 1;
      while (
        j < list.length &&
        list[j]?.type === first.type &&
        !isEventRecord(list[j])
      ) {
        j += 1;
      }
      const batch = list.slice(i, j);
      if (batch.length >= 2) {
        let totalEP = 0;
        let totalXP = 0;
        for (const row of batch) {
          totalEP += Number(row.ep) || 0;
          totalXP += Number(row.xp) || 0;
        }
        items.push({
          kind: "routine-group",
          id: `rtgrp:${batch[0].id}:${batch.length}`,
          eventType: first.type,
          label: ROUTINE_BATCH_LABELS[first.type] ?? "routine actions",
          entries: batch,
          totalEP,
          totalXP,
          newestAt: batch[0].at,
          oldestAt: batch[batch.length - 1].at,
        });
        i = j;
        continue;
      }
    }
    items.push({ kind: "single", event: first });
    i += 1;
  }
  return items;
}
const byId = new Map(badges.map((b) => [b.canonicalId, b]));
const filters = [
  "All activity",
  "Rolls",
  "Badge unlocks",
  "Pass",
  "Events",
  "Shop",
  "Tasks",
  "Offline",
];

const OLDEST_STEPS = [500, 2500, 5000];
const COMPACT_STORAGE_KEY = "rng-history-compact-v1";
const count = (n) => n.toLocaleString("en-US");
const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);
const shortDate = (at) =>
  at == null
    ? ""
    : new Date(at).toLocaleDateString("en-US", {
        dateStyle: "medium",
        timeZone: "UTC",
      });
function BadgeList({ ids, openBadge }) {
  return (
    <div className="activity-badges">
      {ids.map((id) => {
        const badge = byId.get(id);
        return (
          badge && (
            <button
              key={id}
              className={`badge-pill ${badge.rarity.toLowerCase()}`}
              onClick={() => openBadge(badge)}
            >
              {badge.name}
            </button>
          )
        );
      })}
    </div>
  );
}
export default function ActivityFeed({
  progress,
  cloudUser = false,
  getIdToken = null,
  navigate,
  openSignup,
  openBadge,
  notify,
  onAction,
}) {
  const [filter, setFilter] = useState("All activity"),
    [limit, setLimit] = useState(50);
  const [expandedGroups, setExpandedGroups] = useState(() => ({}));
  const [compact, setCompact] = useState(() => {
    try {
      return localStorage.getItem(COMPACT_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const toggleCompact = () => {
    setCompact((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COMPACT_STORAGE_KEY, next ? "1" : "0");
      } catch {}
      return next;
    });
  };
  const [query, setQuery] = useState(""),
    [tier, setTier] = useState("all");

  const [pruneOpen, setPruneOpen] = useState(false),
    [pending, setPending] = useState(null),
    [pruning, setPruning] = useState(false),
    [pruneError, setPruneError] = useState("");
  const lens = progress.owned.includes("archive-lens");
  const history = progress.history ?? [];
  const repeats = useMemo(() => dejaVuIds(history), [history]);

  const bookmarks = progress.bookmarks ?? [];
  const cycles = useMemo(
    () => historyCycles(history, bookmarks),
    [history, bookmarks],
  );
  const removable = useMemo(
    () => removableCount(history, bookmarks),
    [history, bookmarks],
  );
  const spaceFull = history.length >= HISTORY_LIMIT;
  const lowSpace = history.length >= HISTORY_WARNING;

  useEffect(() => {
    if (!lowSpace) {
      setPruneOpen(false);
      setPending(null);
    }
  }, [lowSpace]);
  const events = useMemo(
    () =>
      history
        .filter(
          (e) =>
            filter === "All activity" ||
            (filter === "Rolls" && e.type === "roll") ||
            (filter === "Déjà Vu" && e.type === "roll" && repeats.has(e.id)) ||
            (filter === "Offline" && isOfflineRollEntry(e)) ||
            (filter === "Events" && isEventRecord(e)) ||
            (filter === "Rebirths" &&
              ["rebirth", "ultra-rebirth", "rollback", "fresh-start"].includes(
                e.type,
              )) ||
            (filter === "Bookmarks" &&
              e.type === "roll" &&
              bookmarks.includes(e.id)) ||
            (filter === "Badge unlocks" && e.type === "unlock") ||
            (filter === "Shop" &&
              [
                "purchase",
                "equip",
                "chest-open",
                "chest-drop",
                "rngween-exchange",
                "rngween-purchase",
                "rngween-world-purchase",
                "rngween-world-exchange",
                "rngween-forged-key",
                "rngween-farewell",
                "winter-exchange",
                "winter-market",
                "pass-upgrade",
              ].includes(e.type)) ||
            (filter === "Tasks" &&
              [
                "task",
                "task-bonus",
                "rngween-mission",
                "rngween-hourly",
                "rngween-finale",
                "winter-daily",
              ].includes(e.type)) ||
            (filter === "Pass" &&
              ([
                "pass-reward",
                "pass-mission",
                "pass-upgrade",
                "boost",
              ].includes(e.type) ||
                ((e.type === "chest-open" || e.type === "chest-drop") &&
                  Boolean(chestById.get(e.chestId)?.seasonal)))),
        )
        .filter(
          (e) =>
            !lens ||
            ((!query.trim() || String(e.number ?? "").includes(query.trim())) &&
              (tier === "all" || (e.type === "roll" && e.tier === tier))),
        )
        .slice()
        .sort((a, b) => a.at - b.at)
        .reverse(),
    [history, filter, query, tier, lens, bookmarks, repeats],
  );
  useEffect(() => {
    if (filter === "Déjà Vu" && repeats.size === 0) setFilter("All activity");
  }, [filter, repeats]);
  async function toggleBookmark(event) {
    const result = await onAction?.({ type: "bookmark", id: event.id });
    if (result && !result.ok && result.message)
      notify?.({ kind: "error", text: result.message });
  }

  const allowBatching = !query.trim() && tier === "all" && filter !== "Offline";
  const allowRoutineBatching = allowBatching && filter === "All activity";
  const groupedEvents = useMemo(
    () => groupDisplayEvents(events, allowBatching, allowRoutineBatching),
    [events, allowBatching, allowRoutineBatching],
  );
  const offlineRemovable = useMemo(
    () =>
      history.filter(
        (entry) => isOfflineRollEntry(entry) && !bookmarks.includes(entry.id),
      ).length,
    [history, bookmarks],
  );
  const compactLogRemovable = useMemo(
    () =>
      history.filter(
        (entry) =>
          [
            "task",
            "task-bonus",
            "purchase",
            "equip",
            "boost",
            "chest-drop",
            "offline-summary",
          ].includes(entry?.type) && !isEventRecord(entry),
      ).length,
    [history],
  );

  async function confirmPrune() {
    if (!pending) return;
    setPruning(true);
    setPruneError("");
    const outcome = await onAction?.(pending.action);
    setPruning(false);
    if (!outcome?.ok) {
      setPruneError(outcome?.message ?? "Nothing was deleted.");
      return;
    }
    setPending(null);
    notify?.({
      kind: "done",
      text: `Deleted ${count(outcome.removed ?? 0)} entries. Bookmarked rolls, event records, and rebirth markers were kept.`,
    });
  }
  return (
    <>
      <button className="back-link" onClick={() => navigate("roll")}>
        <ArrowLeft size={14} /> Back to rolling
      </button>
      <div className="page-heading">
        <div className="page-icon">
          <History size={25} />
        </div>
        <div>
          <h1>Your activity</h1>
          <p>
            Every completed roll, new discovery, companion, and shop purchase.
          </p>
        </div>
      </div>
      {!cloudUser &&
        !progress.profile &&
        (progress.history?.length ?? 0) > 0 && (
          <div className="guest-save-notice">
            <p>
              Guest activity is temporary. Name a profile to keep this session.
            </p>
            <button className="secondary-button" onClick={openSignup}>
              Name profile
            </button>
          </div>
        )}
      <div className="activity-summary">
        <span>
          <Coins size={16} /> <strong>{formatEP(progress.balance)} EP</strong>{" "}
          available
        </span>
        <span>
          {history
            .filter((event) => event.type === "roll")
            .reduce(
              (total, event) =>
                total +
                (Number.isSafeInteger(event.draws) && event.draws > 0
                  ? event.draws
                  : 1),
              0,
            )
            .toLocaleString("en-US")}{" "}
          recorded rolls
        </span>
        <span>
          {count(history.length)} of {count(HISTORY_LIMIT)} entries kept
        </span>
        {removable > 0 && !lowSpace && (
          <button
            type="button"
            className="secondary-button activity-manage-btn"
            aria-expanded={pruneOpen}
            aria-controls="history-prune"
            onClick={() => {
              setPruneOpen((open) => !open);
              setPending(null);
              setPruneError("");
            }}
          >
            {pruneOpen ? "Close cleanup" : "Clean up"}
          </button>
        )}
      </div>
      {lowSpace && (
        <section
          className={`history-space ${spaceFull ? "is-full" : ""}`}
          role="status"
          aria-labelledby="history-space-title"
        >
          <div>
            <h2 id="history-space-title">
              <TriangleAlert size={16} aria-hidden="true" />
              {spaceFull ? "Entry space is full" : "Low entry space"}
            </h2>
            <p>
              {spaceFull
                ? `The log holds ${count(HISTORY_LIMIT)} entries. New rolls push out the oldest entries that are not bookmarked or event records; rebirth markers stay. Bulk delete to choose what goes.`
                : `${count(history.length)} of ${count(HISTORY_LIMIT)} entries kept. Bulk delete clears a finished rebirth or your oldest entries. Bookmarked rolls, event records and rebirth markers stay.`}
            </p>
          </div>
          <button
            className="secondary-button"
            aria-expanded={pruneOpen}
            aria-controls="history-prune"
            onClick={() => {
              setPruneOpen((open) => !open);
              setPending(null);
              setPruneError("");
            }}
          >
            {pruneOpen ? "Hide bulk delete" : "Bulk delete"}
          </button>
        </section>
      )}
      {pruneOpen && (
        <section
          className="history-prune"
          id="history-prune"
          aria-labelledby="history-prune-title"
        >
          <h2 id="history-prune-title">Bulk delete</h2>
          <p>
            Rebirth markers, bookmarked rolls and event records are never
            removed. Profile and Rebirth figures keep counting what leaves this
            log, so clearing history never lowers them; your balance, all-time
            EP and rebirths stay as they are.
          </p>
          <h3>Finished rebirths</h3>
          {cycles.finished.length ? (
            <ul className="history-prune-cycles">
              {cycles.finished.map((cycle) => (
                <li key={cycle.marker}>
                  <div>
                    <strong>{cycle.label}</strong>
                    <span>
                      {cycle.entries
                        ? `${count(cycle.entries)} entries`
                        : "Nothing to delete"}
                      {cycle.kept
                        ? ` · ${count(cycle.kept)} protected records kept`
                        : ""}
                      {cycle.started != null
                        ? ` · ${shortDate(cycle.started)} to ${shortDate(cycle.ended)}`
                        : ""}
                    </span>
                  </div>
                  <button
                    className="danger-button"
                    disabled={!cycle.entries || pruning}
                    aria-label={`Delete ${count(cycle.entries)} entries from the cycle ${lowerFirst(cycle.label)}`}
                    onClick={() =>
                      setPending({
                        action: {
                          type: "history-prune",
                          mode: "cycle",
                          marker: cycle.marker,
                        },
                        count: cycle.entries,
                        what: `from the cycle ${lowerFirst(cycle.label)}`,
                      })
                    }
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="history-prune-empty">
              No rebirth has finished yet, so there is no whole cycle to clear.
            </p>
          )}
          <p className="history-prune-current">
            The cycle in play holds {count(cycles.current.entries)} removable
            entries. Clear it a little at a time below.
          </p>
          <h3>Quick category cleanup</h3>
          <div className="history-prune-steps">
            <button
              type="button"
              className="secondary-button"
              disabled={!offlineRemovable || pruning}
              onClick={() =>
                setPending({
                  action: { type: "history-prune", mode: "offline" },
                  count: offlineRemovable,
                  what: "of unbookmarked offline rolls (totals stay archived)",
                })
              }
            >
              Offline rolls ({count(offlineRemovable)})
            </button>
            <button
              type="button"
              className="secondary-button"
              disabled={!compactLogRemovable || pruning}
              onClick={() =>
                setPending({
                  action: { type: "history-prune", mode: "logs" },
                  count: compactLogRemovable,
                  what: "of task, boost & shop logs",
                })
              }
            >
              Task &amp; shop logs ({count(compactLogRemovable)})
            </button>
          </div>
          <h3>Oldest entries</h3>
          <div className="history-prune-steps">
            {OLDEST_STEPS.map((size) => (
              <button
                key={size}
                className="secondary-button"
                disabled={!removable || pruning}
                onClick={() =>
                  setPending({
                    action: {
                      type: "history-prune",
                      mode: "oldest",
                      count: size,
                    },
                    count: Math.min(size, removable),
                    what: "from the oldest",
                  })
                }
              >
                Delete oldest {count(size)}
              </button>
            ))}
            <button
              type="button"
              className="secondary-button"
              disabled={!removable || pruning}
              onClick={() =>
                setPending({
                  action: {
                    type: "history-prune",
                    mode: "oldest",
                    count: removable,
                  },
                  count: removable,
                  what: "across all unprotected entries",
                })
              }
            >
              All unprotected ({count(removable)})
            </button>
          </div>
          {pending && (
            <div
              className="history-prune-confirm"
              role="group"
              aria-label="Confirm deletion"
            >
              <p>
                Delete {count(pending.count)} entries {pending.what}? Bookmarked
                rolls, event records, and rebirth markers stay. This cannot be
                undone.
              </p>
              {pruneError && <p role="alert">{pruneError}</p>}
              <div className="history-prune-actions">
                <button
                  className="secondary-button"
                  disabled={pruning}
                  onClick={() => {
                    setPending(null);
                    setPruneError("");
                  }}
                >
                  Cancel
                </button>
                <button
                  className="danger-button"
                  disabled={pruning}
                  onClick={confirmPrune}
                >
                  {pruning
                    ? "Deleting…"
                    : `Delete ${count(pending.count)} entries`}
                </button>
              </div>
            </div>
          )}
        </section>
      )}
      <div
        className="activity-filters"
        role="group"
        aria-label="Activity filters"
      >
        {[
          ...filters,
          "Bookmarks",
          ...(repeats.size ? ["Déjà Vu"] : []),
          ...(progress.rebirths ? ["Rebirths"] : []),
        ].map((name) => (
          <button
            key={name}
            aria-pressed={filter === name}
            onClick={() => {
              setFilter(name);
              setLimit(50);
            }}
          >
            {name === "Bookmarks" && bookmarks.length
              ? `Bookmarks (${bookmarks.length}/${BOOKMARK_LIMIT})`
              : name}
          </button>
        ))}
      </div>
      {lens ? (
        <div className="archive-controls">
          <label>
            Search a rolled number
            <input
              type="search"
              inputMode="numeric"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(50);
              }}
              placeholder="e.g. 1337"
            />
          </label>
          <label>
            Roll tier
            <select
              aria-label="Roll tier"
              value={tier}
              onChange={(e) => {
                setTier(e.target.value);
                setLimit(50);
              }}
            >
              <option value="all">All tiers</option>
              {[
                "trash",
                "common",
                "uncommon",
                "rare",
                "epic",
                "anomaly",
                "mythic",
                "godly",
              ].map((t) => (
                <option key={t} value={t}>
                  {t.toUpperCase()}
                </option>
              ))}
            </select>
          </label>
          {(query || tier !== "all") && (
            <button
              className="secondary-button"
              onClick={() => {
                setQuery("");
                setTier("all");
                setLimit(50);
              }}
            >
              Clear archive filters
            </button>
          )}
        </div>
      ) : (
        <p className="archive-upsell">
          Need to find a specific roll?{" "}
          <button onClick={() => navigate("shop")}>
            Unlock Archive Lens in the shop
          </button>
          . Your full feed is always free.
        </p>
      )}
      <div className="activity-note-row">
        <p className="activity-note">
          Newest first · The log keeps up to {count(HISTORY_LIMIT)} entries, and
          bookmarked rolls, event records, and rebirth markers are never
          removed. Activity is recorded from this update onward; older rolls
          cannot be reconstructed.
        </p>
        <button
          type="button"
          className={`secondary-button activity-compact-toggle${compact ? " is-active" : ""}`}
          aria-pressed={compact}
          onClick={toggleCompact}
        >
          {compact ? "Comfortable rows" : "Compact rows"}
        </button>
      </div>
      {!events.length ? (
        <section className="activity-empty">
          <History size={30} />
          <h2>{history.length ? "No matching activity" : "No rolls yet"}</h2>
          <p>
            {history.length
              ? "Try another activity filter."
              : "Complete a roll to see your number, EP, and badge discoveries here."}
          </p>
          {!history.length && (
            <button className="primary-button" onClick={() => navigate("roll")}>
              Let’s roll
            </button>
          )}
        </section>
      ) : (
        <ol className={`activity-feed${compact ? " is-compact" : ""}`}>
          {groupedEvents.slice(0, limit).map((item) => {
            if (item.kind === "offline-group") {
              const open = Boolean(expandedGroups[item.id]);
              return (
                <li
                  key={item.id}
                  className={`activity-offline-group${open ? " is-open" : ""}`}
                >
                  <button
                    type="button"
                    className="activity-offline-toggle"
                    aria-expanded={open}
                    onClick={() =>
                      setExpandedGroups((prev) => ({
                        ...prev,
                        [item.id]: !prev[item.id],
                      }))
                    }
                  >
                    <span
                      className="activity-offline-chevron"
                      aria-hidden="true"
                    >
                      {open ? (
                        <ChevronDown size={15} />
                      ) : (
                        <ChevronRight size={15} />
                      )}
                    </span>
                    <span className="activity-offline-copy">
                      <strong>
                        {count(item.entries.length)} offline rolls
                        {item.totalDraws > item.entries.length
                          ? ` (${count(item.totalDraws)} draws)`
                          : ""}
                      </strong>
                      <span className="activity-offline-meta">
                        Best:{" "}
                        <em>
                          {item.best.number.toLocaleString("en-US")} (
                          {tierLabel(item.best.tier)})
                        </em>{" "}
                        · <strong>+{formatEP(item.totalEP)} EP</strong> ·{" "}
                        {shortDate(item.oldestAt)}
                      </span>
                    </span>
                    <span className="activity-offline-action">
                      {open ? "Collapse" : "Expand"}
                    </span>
                  </button>
                  {open && (
                    <ol className="activity-offline-list">
                      {item.entries.map((entry) => (
                        <li key={entry.id} className="activity-offline-row">
                          <span
                            className={`activity-tier-tag tier-${entry.tier}`}
                          >
                            {tierLabel(entry.tier)}
                          </span>
                          <strong className="activity-offline-num">
                            {entry.number.toLocaleString("en-US")}
                          </strong>
                          <span className="activity-credit">
                            +{formatEP(entry.ep)} EP
                          </span>
                          <span className="activity-offline-badges">
                            {entry.badges?.length ?? 0} badges
                          </span>
                          <span className="activity-offline-btns">
                            <button
                              type="button"
                              className={`activity-bookmark ${
                                bookmarks.includes(entry.id) ? "is-saved" : ""
                              }`}
                              onClick={() => toggleBookmark(entry)}
                              aria-label={`Bookmark roll ${entry.number}`}
                            >
                              <Bookmark
                                size={13}
                                fill={
                                  bookmarks.includes(entry.id)
                                    ? "currentColor"
                                    : "none"
                                }
                              />
                            </button>
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            }
            if (item.kind === "routine-group") {
              const open = Boolean(expandedGroups[item.id]);
              return (
                <li
                  key={item.id}
                  className={`activity-offline-group activity-routine-group${open ? " is-open" : ""}`}
                >
                  <button
                    type="button"
                    className="activity-offline-head"
                    aria-expanded={open}
                    onClick={() =>
                      setExpandedGroups((prev) => ({
                        ...prev,
                        [item.id]: !prev[item.id],
                      }))
                    }
                  >
                    <span
                      className="activity-offline-chevron"
                      aria-hidden="true"
                    >
                      {open ? (
                        <ChevronDown size={15} />
                      ) : (
                        <ChevronRight size={15} />
                      )}
                    </span>
                    <span className="activity-offline-copy">
                      <strong>
                        {count(item.entries.length)} {item.label}
                      </strong>
                      <span className="activity-offline-meta">
                        {item.totalEP > 0 ? (
                          <>
                            <strong>
                              {item.eventType === "purchase" ? "−" : "+"}
                              {formatEP(item.totalEP)} EP
                            </strong>{" "}
                            ·{" "}
                          </>
                        ) : null}
                        {item.totalXP > 0 ? (
                          <>
                            <strong>+{count(item.totalXP)} BPEP</strong> ·{" "}
                          </>
                        ) : null}
                        {shortDate(item.newestAt)}
                      </span>
                    </span>
                    <span className="activity-offline-action">
                      {open ? "Collapse" : "Expand"}
                    </span>
                  </button>
                  {open && (
                    <ol className="activity-offline-list">
                      {item.entries.map((entry) => (
                        <li key={entry.id} className="activity-offline-row">
                          <strong className="activity-offline-num">
                            {entry.name ?? item.eventType}
                          </strong>
                          {entry.ep ? (
                            <span className="activity-credit">
                              {item.eventType === "purchase" ? "−" : "+"}
                              {formatEP(entry.ep)} EP
                            </span>
                          ) : entry.xp ? (
                            <span className="activity-credit">
                              +{count(entry.xp)} BPEP
                            </span>
                          ) : null}
                          <span className="activity-offline-badges">
                            {shortDate(entry.at)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            }
            const event = item.event;
            const isSlim = SLIM_EVENT_TYPES.has(event.type);
            return (
              <React.Fragment key={event.id}>
                {(event.type === "rebirth" ||
                  event.type === "ultra-rebirth" ||
                  event.type === "rollback" ||
                  event.type === "fresh-start") && (
                  <li className="activity-divider">
                    <span className="activity-divider-label">
                      {event.type === "rollback"
                        ? "Rollback"
                        : event.type === "fresh-start"
                          ? "Fresh start"
                          : event.type === "ultra-rebirth"
                            ? `Prestige ${event.count}`
                            : `Rebirth ${event.count}`}
                    </span>
                  </li>
                )}
                <li
                  className={`activity-event${isSlim ? " is-slim-row" : ""}`}
                  data-event-type={event.type}
                >
                  <div className={`activity-icon event-${event.type}`}>
                    {event.type === "roll" ||
                    event.type === "rngween-farewell" ? (
                      <Coins size={19} />
                    ) : event.type === "unlock" ? (
                      <Medal size={19} />
                    ) : [
                        "purchase",
                        "rngween-exchange",
                        "rngween-purchase",
                        "rngween-world-purchase",
                        "rngween-world-exchange",
                        "pass-upgrade",
                      ].includes(event.type) ? (
                      <ShoppingBag size={19} />
                    ) : event.type === "chest-open" ||
                      event.type === "chest-drop" ? (
                      <ChestMark size={19} />
                    ) : [
                        "advent-claim",
                        "winter-cabin",
                        "winter-ornament",
                      ].includes(event.type) ? (
                      <Gift size={19} />
                    ) : event.type === "winter-daily" ? (
                      <ListChecks size={19} />
                    ) : event.type === "winter-exchange" ? (
                      <Coins size={19} />
                    ) : event.type === "winter-market" ? (
                      <ShoppingBag size={19} />
                    ) : event.type === "golem-smash" ? (
                      <Hammer size={19} />
                    ) : ["golem-reward", "winter-reward"].includes(
                        event.type,
                      ) ? (
                      <Star size={19} />
                    ) : event.type === "sale-reward" ||
                      event.type === "pass-reward" ||
                      event.type === "boost" ? (
                      <Tag size={19} />
                    ) : event.type === "pet" ? (
                      <PawPrint size={19} />
                    ) : event.type === "rebirth" ||
                      event.type === "fresh-start" ? (
                      <RotateCcw size={19} />
                    ) : event.type === "ultra-rebirth" ||
                      event.type === "rollback" ? (
                      <InfinityIcon size={19} />
                    ) : [
                        "task",
                        "rngween-mission",
                        "rngween-hourly",
                        "rngween-finale",
                        "pass-mission",
                      ].includes(event.type) ? (
                      <ListChecks size={19} />
                    ) : (
                      <Check size={19} />
                    )}
                  </div>
                  <article>
                    <div className="activity-event-heading">
                      <h2>
                        {event.type === "roll"
                          ? isOfflineRollEntry(event)
                            ? "Offline roll completed"
                            : event.flywheel === "boost"
                              ? "Flywheel roll completed"
                              : "Roll completed"
                          : event.type === "unlock"
                            ? `${event.badges.length} new badge${event.badges.length === 1 ? "" : "s"} unlocked`
                            : [
                                  "purchase",
                                  "rngween-purchase",
                                  "rngween-world-purchase",
                                ].includes(event.type)
                              ? `Purchased ${event.name}`
                              : event.type === "rngween-farewell"
                                ? "RNGween farewell"
                                : event.type === "rngween-forged-key"
                                  ? "Forged Valley Challenge Key"
                                  : event.type === "rngween-world-exchange"
                                    ? `Traded World points for ${event.ep !== undefined ? `${count(event.ep)} EP` : `${count(event.pumpkoins)} Pumpkoins`}`
                                    : event.type === "rngween-exchange"
                                      ? `Exchanged EP for ${count(event.pumpkoins)} Pumpkoins`
                                      : event.type === "pet"
                                        ? `Found ${event.name} on a roll`
                                        : event.type === "rebirth"
                                          ? `Rebirth ${event.count}`
                                          : event.type === "ultra-rebirth"
                                            ? `Prestige ${event.count}`
                                            : event.type === "rollback"
                                              ? "Rollback"
                                              : [
                                                    "task",
                                                    "rngween-mission",
                                                    "rngween-hourly",
                                                  ].includes(event.type)
                                                ? `Task claimed · ${event.name}`
                                                : event.type === "pass-mission"
                                                  ? `Pass mission · ${event.name}`
                                                  : event.type === "pass-reward"
                                                    ? `Pass reward · ${event.name}`
                                                    : event.type === "boost"
                                                      ? `Boost activated · ${event.name}`
                                                      : event.type ===
                                                          "pass-upgrade"
                                                        ? `Premium track · ${event.name}`
                                                        : event.type ===
                                                            "rngween-finale"
                                                          ? `Event keepsake · ${event.name}`
                                                          : event.type ===
                                                              "sale-reward"
                                                            ? event.stamps >= 25
                                                              ? "Sale reward · Blackout 2026 unlocked"
                                                              : `Sale stamp ${event.stamps} of 25`
                                                            : event.type ===
                                                                "chest-open"
                                                              ? `Opened ${chestById.get(event.chestId)?.name ?? "Chest"}`
                                                              : event.type ===
                                                                  "chest-drop"
                                                                ? `Found ${chestById.get(event.chestId)?.name ?? event.name ?? "Chest"} on a roll`
                                                                : event.type ===
                                                                    "advent-claim"
                                                                  ? `Advent door ${event.day}`
                                                                  : event.type ===
                                                                      "winter-cabin"
                                                                    ? "Gift cabin opened"
                                                                    : event.type ===
                                                                        "winter-daily"
                                                                      ? `Winter daily · ${event.name}`
                                                                      : event.type ===
                                                                          "winter-ornament"
                                                                        ? "Winter tree milestone"
                                                                        : event.type ===
                                                                            "golem-smash"
                                                                          ? `Golem Smash · ${event.tier}`
                                                                          : event.type ===
                                                                              "golem-reward"
                                                                            ? `Golem reward · ${event.name}`
                                                                            : event.type ===
                                                                                "winter-reward"
                                                                              ? `Winter reward · ${event.name}`
                                                                              : event.type ===
                                                                                  "winter-exchange"
                                                                                ? "Snowcoin exchange"
                                                                                : event.type ===
                                                                                    "winter-market"
                                                                                  ? "Lantern market purchase"
                                                                                  : `Equipped ${event.name}`}
                      </h2>
                      <time dateTime={new Date(event.at).toISOString()}>
                        {new Date(event.at).toLocaleString("en-US", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "UTC",
                        })}
                      </time>
                    </div>
                    {event.type === "roll" ? (
                      <>
                        <div className="activity-roll">
                          <NumberBox
                            compact
                            value={event.number}
                            tier={event.tier}
                            dejaVu={repeats.has(event.id)}
                            aria-label={`Historical roll ${event.number}`}
                          />
                          <div>
                            <strong className="activity-credit">
                              +{formatEP(event.ep)} EP
                            </strong>
                            <span>
                              {event.tier.toUpperCase()} · {event.badges.length}{" "}
                              badges earned
                              {event.draws > 1
                                ? ` · best of ${event.draws} draws`
                                : ""}
                              {event.walletBonus
                                ? ` · +${formatEP(event.walletBonus)} EP extra`
                                : ""}
                              {event.bpep
                                ? ` · +${count(event.bpep)} BPEP`
                                : ""}
                              {event.passEP
                                ? ` · +${formatEP(event.passEP)} EP from the completed pass`
                                : ""}
                            </span>
                            {!!event.skills?.length && (
                              <span className="activity-skills">
                                {event.skills.map((id) => {
                                  const skill = skillById.get(id);
                                  if (!skill) return null;

                                  return (
                                    <span className="activity-skill" key={id}>
                                      <strong>{skill.name}</strong>
                                      {skillEffectChips(skill)[0]}
                                    </span>
                                  );
                                })}
                              </span>
                            )}
                            <div className="activity-actions">
                              <button
                                type="button"
                                className={`activity-bookmark ${
                                  bookmarks.includes(event.id) ? "is-saved" : ""
                                }`}
                                onClick={() => toggleBookmark(event)}
                                aria-pressed={bookmarks.includes(event.id)}
                                aria-label={
                                  bookmarks.includes(event.id)
                                    ? `Remove bookmark from roll ${event.number}`
                                    : `Bookmark roll ${event.number}`
                                }
                                title={
                                  bookmarks.includes(event.id)
                                    ? "Remove bookmark"
                                    : `Keep this roll handy (up to ${BOOKMARK_LIMIT})`
                                }
                              >
                                <Bookmark
                                  size={15}
                                  aria-hidden="true"
                                  fill={
                                    bookmarks.includes(event.id)
                                      ? "currentColor"
                                      : "none"
                                  }
                                />
                              </button>
                            </div>
                          </div>
                        </div>
                        <details>
                          <summary>View earned badges</summary>
                          <BadgeList ids={event.badges} openBadge={openBadge} />
                        </details>
                      </>
                    ) : event.type === "unlock" ? (
                      <>
                        <p>
                          First discovered with roll{" "}
                          <strong>{event.number}</strong>.
                        </p>
                        <BadgeList ids={event.badges} openBadge={openBadge} />
                      </>
                    ) : event.type === "pet" ? (
                      <p>
                        A new companion joined your collection from a lucky
                        roll.
                      </p>
                    ) : event.type === "rebirth" ? (
                      <p>
                        New cycle started
                        {event.skill
                          ? ` · ${skillById.get(event.skill)?.name} unlocked`
                          : ""}
                        . The collection, every purchase, the companions and the
                        wallet reset; the history, the rebirths and every
                        permanent bonus were kept, and the cycle began with{" "}
                        {formatEP(event.grant ?? 0)} EP.
                      </p>
                    ) : event.type === "ultra-rebirth" ? (
                      <p>
                        The run started over from the top of the ladder: the
                        collection, every purchase, the companions and the
                        wallet reset
                        {event.ladder
                          ? `, and the ${event.ladder}-rung rebirth ladder went back to its first rung`
                          : ""}
                        . History and permanent bonuses stayed, the cycle began
                        with {formatEP(event.grant ?? 0)} EP, and the permanent
                        wallet bonus grew by 10 points.
                      </p>
                    ) : event.type === "rollback" ? (
                      <p>
                        The Rollback started the run over from zero: the
                        collection, every purchase, the companions and the
                        wallet reset
                        {event.ladder
                          ? `, the ${event.ladder}-rung rebirth ladder went back to its first rung`
                          : ""}
                        {event.prestiges
                          ? ` and the ${event.prestiges} prestige${event.prestiges === 1 ? "" : "s"} with their +10% each were handed back`
                          : ""}
                        . History, auras and Rollback bonuses stayed, the cycle
                        began with {formatEP(event.grant ?? 0)} EP, and the
                        permanent wallet bonus grew by 25%. The Rollback can be
                        taken again once three prestiges are done.
                      </p>
                    ) : event.type === "fresh-start" ? (
                      <p>
                        A fresh start, by choice. The old run reached{" "}
                        {event.before?.ultraRebirths ?? 0} prestiges,{" "}
                        {event.before?.rebirths ?? 0} rebirths and{" "}
                        {formatEP(event.before?.totalEarned ?? 0)} EP earned
                        over {formatEP(event.before?.rolls ?? 0)} rolls.
                        Everything but the profile and the auras went back to
                        zero.
                      </p>
                    ) : event.type === "task" ? (
                      <p className="activity-transaction">
                        <strong>+{formatEP(event.ep)} EP</strong> ·{" "}
                        {CADENCE_NAME[event.cadence]} task, paid into your
                        wallet
                      </p>
                    ) : event.type === "pass-mission" ? (
                      <p className="activity-transaction">
                        <strong>+{count(event.bpep)} BPEP</strong> · season pass
                        progress
                        {event.ep
                          ? ` · +${formatEP(event.ep)} EP from the completed pass`
                          : ""}
                      </p>
                    ) : event.type === "pass-reward" ? (
                      <p className="activity-transaction">
                        {event.ep ? (
                          <strong>+{formatEP(event.ep)} EP</strong>
                        ) : event.chestId ? (
                          <strong>
                            {chestById.get(event.chestId)?.name ??
                              event.name ??
                              "Seasonal chest"}
                          </strong>
                        ) : (
                          <strong>
                            {productById.get(event.productId)?.kind ===
                            "pet-variant"
                              ? "Permanent companion variant"
                              : "Permanent aura"}
                          </strong>
                        )}{" "}
                        · level {event.level} {event.track} track
                      </p>
                    ) : event.type === "boost" ? (
                      <p className="activity-transaction">
                        <strong>{event.name}</strong> · consumable pass boost,
                        banked EP multiplied for {event.minutes} minutes
                      </p>
                    ) : event.type === "pass-upgrade" ? (
                      <p className="activity-transaction">
                        <strong>-{formatEP(event.ep)} EP</strong> · optional
                        premium track, no real money
                      </p>
                    ) : event.type === "chest-drop" ? (
                      <p className="activity-transaction">
                        <strong>Free drop</strong> · banked in Shop &rarr;
                        Chests
                      </p>
                    ) : event.type === "chest-open" ? (
                      <>
                        <p className="activity-transaction">
                          <strong>
                            {event.price > 0
                              ? `−${formatEP(event.price)} EP`
                              : "Free"}
                          </strong>
                          {(() => {
                            const sum = chestHistorySummary(event);
                            const parts = [];
                            if (sum.totalEP > 0)
                              parts.push(`+${formatEP(sum.totalEP)} EP`);
                            if (sum.totalBPEP > 0)
                              parts.push(
                                `+${sum.totalBPEP.toLocaleString("en-US")} BPEP`,
                              );
                            if (sum.boosts > 0)
                              parts.push(
                                `+${sum.boosts} boost${sum.boosts === 1 ? "" : "s"}`,
                              );
                            if (sum.skips > 0)
                              parts.push(
                                `+${sum.skips} Task Skip${sum.skips === 1 ? "" : "s"}`,
                              );
                            if (sum.bonusChests.length)
                              parts.push(
                                sum.bonusChests
                                  .map((name) => `Bonus ${name}`)
                                  .join(", "),
                              );
                            if (sum.pets.length)
                              parts.push(sum.pets.join(", "));
                            if (sum.auras.length)
                              parts.push(sum.auras.join(", "));
                            return parts.length
                              ? ` · ${parts.join(" · ")}`
                              : "";
                          })()}
                        </p>
                        <div className="activity-chest-slots">
                          {Number.isInteger(event.number) && event.granted ? (
                            <span
                              className={`activity-chest-pill is-tier-${event.tier}`}
                              title={
                                describeGrantedReward(event.granted, formatEP)
                                  .label
                              }
                            >
                              <span>
                                {Number(event.number).toLocaleString("en-US")}
                              </span>
                              <span>{tierLabel(event.tier)}</span>
                            </span>
                          ) : (
                            (event.slots ?? []).map((slot, idx) => (
                              <span
                                key={idx}
                                className={`activity-chest-pill is-tier-${slot.tier}`}
                                title={
                                  describeGrantedReward(slot.granted, formatEP)
                                    .label
                                }
                              >
                                <span>
                                  {Number(slot.number).toLocaleString("en-US")}
                                </span>
                                <span>{tierLabel(slot.tier)}</span>
                              </span>
                            ))
                          )}
                        </div>
                      </>
                    ) : event.type === "winter-daily" ? (
                      <p className="activity-transaction">
                        {event.ep ? `+${formatEP(event.ep)} EP` : ""}
                        {event.ep && event.coins ? " · " : ""}
                        {event.coins ? `+${event.coins} Snowcoins` : ""}
                      </p>
                    ) : event.type === "winter-ornament" ? (
                      <p className="activity-transaction">
                        {event.ep ? `+${formatEP(event.ep)} EP` : ""}
                        {event.ep && event.coins ? " · " : ""}
                        {event.coins ? `+${event.coins} Snowcoins` : ""}
                      </p>
                    ) : event.type === "advent-claim" ? (
                      <p className="activity-transaction">
                        {event.ep ? (
                          <>
                            <strong>+{formatEP(event.ep)} EP</strong> · advent
                            door {event.day}
                          </>
                        ) : (
                          <>
                            <strong>Permanent aura</strong> · advent door{" "}
                            {event.day} · kept forever
                          </>
                        )}
                      </p>
                    ) : event.type === "winter-cabin" ? (
                      <p className="activity-transaction">
                        {event.giftId === "ep"
                          ? "+100,000 EP"
                          : event.giftId === "coins"
                            ? "+25 Snowcoins"
                            : event.giftId === "boost"
                              ? "+1 Surge charge"
                              : "+100,000 EP · 25 Snowcoins · 1 Surge charge"}
                      </p>
                    ) : event.type === "winter-exchange" ? (
                      <p className="activity-transaction">
                        −{formatEP(event.ep)} EP · +{event.coins} Snowcoins
                      </p>
                    ) : event.type === "winter-market" ? (
                      <p className="activity-transaction">
                        −{event.coins} Snowcoins · Winter stall reward
                      </p>
                    ) : event.type === "golem-smash" ? (
                      <p className="activity-transaction">
                        <strong>−{formatEP(event.ep)} EP</strong> · ×
                        {event.multiplier} · {formatEP(event.damage)} damage
                      </p>
                    ) : ["golem-reward", "winter-reward"].includes(
                        event.type,
                      ) ? (
                      <p className="activity-transaction">
                        <strong>Permanent aura</strong> · {event.name} · kept
                        forever
                      </p>
                    ) : event.type === "sale-reward" ? (
                      <p className="activity-transaction">
                        {event.stamps >= 25 ? (
                          <>
                            <strong>25 of 25 sale stamps</strong> · the limited
                            skin is yours, kept through every reset
                          </>
                        ) : (
                          <>
                            <strong>Sale stamp {event.stamps} of 25</strong> ·
                            one per 100,000 EP spent while the sale day is on
                          </>
                        )}
                      </p>
                    ) : (
                      <p className="activity-transaction">
                        {event.type === "rngween-finale" ? (
                          <>
                            <strong>Permanent cosmetic</strong> · Kept in your
                            legacy collection
                          </>
                        ) : event.type === "purchase" ? (
                          <>
                            <strong>−{formatEP(event.ep)} EP</strong> · Kept
                            until your next rebirth
                          </>
                        ) : event.type === "rngween-exchange" ? (
                          <>
                            <strong>−{formatEP(event.ep)} EP</strong> · +
                            {count(event.pumpkoins)} Pumpkoins · one-way
                            exchange
                          </>
                        ) : event.type === "rngween-hourly" ? (
                          <>
                            <strong>+{count(event.pumpkoins)} Pumpkoins</strong>{" "}
                            · {event.name} · hourly commission
                          </>
                        ) : event.type === "rngween-mission" ? (
                          <>
                            <strong>+{count(event.pumpkoins)} Pumpkoins</strong>{" "}
                            · Halloween mission reward · aura kept forever
                          </>
                        ) : event.type === "rngween-farewell" ? (
                          <>
                            <strong>+{formatEP(event.ep)} EP</strong> ·{" "}
                            {count(event.pumpkoins)} unspent Pumpkoins turned
                            into a small goodbye
                          </>
                        ) : event.type === "rngween-forged-key" ? (
                          <>
                            Four World fragments · Free · never consumed on
                            entry
                          </>
                        ) : event.type === "rngween-world-purchase" ? (
                          <>
                            <strong>−{count(event.points)} World points</strong>{" "}
                            · Expires after November 3
                          </>
                        ) : event.type === "rngween-world-exchange" ? (
                          <>
                            <strong>−{count(event.points)} World points</strong>{" "}
                            ·{" "}
                            {event.ep !== undefined
                              ? "Added to your EP balance"
                              : "Added to your Pumpkoins"}
                          </>
                        ) : event.type === "rngween-purchase" ? (
                          <>
                            <strong>−{count(event.pumpkoins)} Pumpkoins</strong>{" "}
                            ·{" "}
                            {event.productId === "pumpkin-familiar" ||
                            event.productId === "midnight-harvest" ||
                            event.productId === "rngween-world-key"
                              ? "Expires after November 3"
                              : "Permanent aura"}
                          </>
                        ) : (
                          <>Free equipment change · No EP spent</>
                        )}
                      </p>
                    )}
                  </article>
                </li>
              </React.Fragment>
            );
          })}
        </ol>
      )}
      {groupedEvents.length > limit && (
        <button
          className="secondary-button activity-more"
          onClick={() => setLimit((n) => n + 50)}
        >
          Load more activity ({groupedEvents.length - limit} remaining)
        </button>
      )}
    </>
  );
}
