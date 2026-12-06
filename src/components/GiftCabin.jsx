import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Gift, Lock, Check } from "lucide-react";
import {
  WINTER_CABIN_GIFTS,
  WINTER_CABIN_OPENS,
  RNGMAS_END,
} from "../rngmas.js";
import WinterCountdown from "./WinterCountdown.jsx";
import "../cabin.css";
const CabinScene = lazy(() => import("./CabinScene.jsx"));
class CabinSceneBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="cabin-scene-fallback" aria-hidden="true">
        ✦ 🎄 ✦<br />
        Select a cache below.
      </div>
    ) : (
      this.props.children
    );
  }
}

export default function GiftCabin({
  record,
  status,
  pending,
  onOpen,
  onClose,
}) {
  const [selected, setSelected] = useState("ep");
  const [error, setError] = useState("");
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const closeAction = useRef(onClose);
  closeAction.current = onClose;
  const open = status.now >= WINTER_CABIN_OPENS && status.now < RNGMAS_END;
  const claimed = record.cabinGifts ?? [];
  const gift = WINTER_CABIN_GIFTS.find((item) => item.id === selected);
  useEffect(() => {
    const before = document.activeElement;
    closeRef.current?.focus();
    const key = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeAction.current();
      }
      if (e.key === "Tab") {
        const buttons = [
          ...dialogRef.current.querySelectorAll("button:not(:disabled)"),
        ];
        if (!buttons.length) return;
        if (e.shiftKey && document.activeElement === buttons[0]) {
          e.preventDefault();
          buttons.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === buttons.at(-1)) {
          e.preventDefault();
          buttons[0].focus();
        }
      }
    };
    window.addEventListener("keydown", key);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = old;
      before?.focus?.();
    };
  }, []);
  return createPortal(
    <section
      ref={dialogRef}
      className="gift-cabin-full"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cabin-title"
    >
      <CabinSceneBoundary>
        <Suspense
          fallback={
            <div className="cabin-scene-fallback">Preparing the cabin…</div>
          }
        >
          <CabinScene
            selected={selected}
            onSelect={(id) => {
              setSelected(id);
              setError("");
            }}
            claimed={claimed}
          />
        </Suspense>
      </CabinSceneBoundary>
      <div className="cabin-overlay">
        <header className="cabin-header">
          <button ref={closeRef} type="button" onClick={onClose}>
            <ArrowLeft size={17} /> Back to RNGmas
          </button>
          <span>RNGMAS 2026 · DROP DAY 25</span>
        </header>
        <div className="cabin-intro">
          <p>THE SNOW VILLAGE</p>
          <h1 id="cabin-title">The Drop Cabin</h1>
          <span>
            {open
              ? "Three caches, one per profile, paid from the roll table."
              : "The caches unlock on Drop Day, December 25."}
          </span>
        </div>
        <div className="cabin-gift-panel">
          <div className="cabin-panel-heading">
            <div>
              <small>ROLL CACHES</small>
              <h2>Open a drop</h2>
            </div>
            <strong>
              {claimed.length} / {WINTER_CABIN_GIFTS.length}
            </strong>
          </div>
          <p>
            {open
              ? "Pick a cache in the cabin or below, then open it."
              : "The caches unlock on December 25 at 00:00 UTC."}
          </p>
          {!open && status.now < WINTER_CABIN_OPENS && (
            <WinterCountdown until={WINTER_CABIN_OPENS} label="Opens in" />
          )}
          <div className="cabin-gift-options">
            {WINTER_CABIN_GIFTS.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={selected === item.id}
                onClick={() => {
                  setSelected(item.id);
                  setError("");
                }}
              >
                <span className={`cabin-present-icon cabin-present-${item.id}`}>
                  <Gift size={21} />
                </span>
                <span>
                  <strong>{item.name}</strong>
                  <small>
                    {claimed.includes(item.id) ? "Opened" : item.description}
                  </small>
                </span>
                {claimed.includes(item.id) && <Check size={17} />}
              </button>
            ))}
          </div>
          <div className="cabin-gift-action">
            <span>
              {claimed.includes(selected)
                ? "This cache is claimed."
                : gift.description}
            </span>
            <button
              type="button"
              className="primary-button"
              disabled={!open || pending || claimed.includes(selected)}
              onClick={async () => {
                setError("");
                if (!(await onOpen(selected)))
                  setError(
                    "Could not open this cache. Check that your EP, Snowcoin or Surge charge storage is not full and try again.",
                  );
              }}
            >
              {claimed.includes(selected) ? (
                "Cache claimed"
              ) : open ? (
                "Open cache"
              ) : (
                <>
                  <Lock size={15} /> Locked until Drop Day
                </>
              )}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <small>
            Free once per profile · Available until January 2, 00:00 UTC
          </small>
        </div>
      </div>
    </section>,
    document.body,
  );
}
