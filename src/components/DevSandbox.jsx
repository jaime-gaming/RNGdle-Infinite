import React, { useEffect, useState } from "react";
import { Coins, FlaskConical, Ticket, X, Zap } from "lucide-react";
import {
  BATTLE_PASS_LEVELS,
  PASS_BOOSTS,
  boostCharges,
  passLevelForXp,
} from "../battle-pass.js";
import { bankedChestCount } from "../chests.js";
import { SKIP_HOLD_LIMIT } from "../tasks.js";
import { useFormatEP } from "../use-settings.jsx";
import { ChestMark } from "./game-icons.jsx";
import "../dev-sandbox.css";

const EP_PRESETS = [
  { label: "+100K", amount: 100_000 },
  { label: "+1M", amount: 1_000_000 },
  { label: "+10M", amount: 10_000_000 },
  { label: "+100M", amount: 100_000_000 },
];

const BPEP_PRESETS = [
  { label: "+500", amount: 500 },
  { label: "+2,500", amount: 2_500 },
  { label: "+15,000", amount: 15_000 },
];

export default function DevSandbox({ progress, onGrant, notify }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const formatEP = useFormatEP();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!import.meta.env?.DEV) return null;

  const grant = async (payload, message) => {
    if (busy || !onGrant) return;
    setBusy(true);
    try {
      const result = await onGrant(payload);
      if (result?.ok) {
        notify?.({
          kind: "done",
          title: "Preview resource added",
          text: message,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const passXp = progress?.battlePass?.xp ?? 0;
  const passLevel = passLevelForXp(passXp);
  const skipTokens = progress?.tasks?.skip?.tokens ?? 0;
  const freeCommon = bankedChestCount(progress?.chests, "chest-common");

  return (
    <div className="dev-sandbox" data-testid="dev-sandbox">
      {open && (
        <aside
          className="dev-sandbox-panel"
          aria-label="Preview resources sandbox"
        >
          <header className="dev-sandbox-head">
            <div>
              <strong>Preview resources</strong>
              <span>Dev preview only · stripped from production</span>
            </div>
            <button
              type="button"
              className="dev-sandbox-close"
              aria-label="Close preview resources panel"
              onClick={() => setOpen(false)}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </header>

          <div className="dev-sandbox-group">
            <div className="dev-sandbox-label">
              <span>
                <Coins size={13} aria-hidden="true" /> EP balance
              </span>
              <small>{formatEP(progress?.balance ?? 0)} EP</small>
            </div>
            <div className="dev-sandbox-row">
              {EP_PRESETS.map((preset) => (
                <button
                  key={preset.amount}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    grant(
                      { ep: preset.amount },
                      `Added ${formatEP(preset.amount)} EP.`,
                    )
                  }
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="dev-sandbox-group">
            <div className="dev-sandbox-label">
              <span>
                <Ticket size={13} aria-hidden="true" /> Pass BPEP
              </span>
              <small>
                Lv. {passLevel}/{BATTLE_PASS_LEVELS} ·{" "}
                {passXp.toLocaleString("en-US")} BPEP
              </small>
            </div>
            <div className="dev-sandbox-row">
              {BPEP_PRESETS.map((preset) => (
                <button
                  key={preset.amount}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    grant(
                      { bpep: preset.amount },
                      `Added ${preset.amount.toLocaleString("en-US")} BPEP.`,
                    )
                  }
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="dev-sandbox-group">
            <div className="dev-sandbox-label">
              <span>
                <ChestMark size={13} aria-hidden="true" /> Free Common Chests
              </span>
              <small>{freeCommon.toLocaleString("en-US")} banked</small>
            </div>
            <div className="dev-sandbox-row">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  grant({ commonChests: 1 }, "Banked 1 free Common Chest.")
                }
              >
                +1 Chest
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  grant({ commonChests: 5 }, "Banked 5 free Common Chests.")
                }
              >
                +5 Chests
              </button>
            </div>
          </div>

          <div className="dev-sandbox-group">
            <div className="dev-sandbox-label">
              <span>Task Skip tokens</span>
              <small>
                {skipTokens}/{SKIP_HOLD_LIMIT} held
              </small>
            </div>
            <div className="dev-sandbox-row">
              <button
                type="button"
                disabled={busy || skipTokens >= SKIP_HOLD_LIMIT}
                onClick={() =>
                  grant({ skipTokens: 1 }, "Added 1 Task Skip token.")
                }
              >
                +1 Skip
              </button>
              <button
                type="button"
                disabled={busy || skipTokens >= SKIP_HOLD_LIMIT}
                onClick={() =>
                  grant(
                    { skipTokens: SKIP_HOLD_LIMIT },
                    `Filled Task Skips to ${SKIP_HOLD_LIMIT}/${SKIP_HOLD_LIMIT}.`,
                  )
                }
              >
                Fill {SKIP_HOLD_LIMIT}/{SKIP_HOLD_LIMIT}
              </button>
            </div>
          </div>

          <div className="dev-sandbox-group">
            <div className="dev-sandbox-label">
              <span>
                <Zap size={13} aria-hidden="true" /> Boost charges
              </span>
            </div>
            <div className="dev-sandbox-row is-wrap">
              {PASS_BOOSTS.map((boost) => {
                const held = boostCharges(
                  progress?.battlePass?.boosts,
                  boost.id,
                );
                return (
                  <button
                    key={boost.id}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      grant(
                        { boostId: boost.id, charges: 1 },
                        `Added 1× ${boost.name} charge.`,
                      )
                    }
                  >
                    +1 {boost.name} ({held})
                  </button>
                );
              })}
            </div>
          </div>

          <p className="dev-sandbox-foot">
            Resources only. No cosmetics, auth or account flags are modified.
          </p>
        </aside>
      )}

      <button
        type="button"
        className="dev-sandbox-pill"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <FlaskConical size={14} aria-hidden="true" />
        <span>Preview resources</span>
      </button>
    </div>
  );
}
