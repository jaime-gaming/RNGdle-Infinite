import React, { useEffect, useRef, useState } from "react";
import {
  Dices,
  Ellipsis,
  History,
  ListChecks,
  Medal,
  ShoppingBag,
  SlidersHorizontal,
  RefreshCw,
  Ticket,
} from "lucide-react";
import "../mobile-tabbar.css";

export default function MobileTabBar({
  page,
  rebirthVisible,
  rebirthReady,
  tasksReady,
  passReady,
  historyLow = false,
  navigate,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const bar = useRef(null);
  const more = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function outside(event) {
      if (!bar.current?.contains(event.target)) setMenuOpen(false);
    }
    function key(event) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      more.current?.focus();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
  }, [page]);

  const moreItems = [
    {
      id: "pass",
      label: "Pass",
      icon: Ticket,
      ready: passReady,
      go: () => navigate("pass"),
    },
    {
      id: "history",
      label: "History",
      icon: History,
      warning: historyLow,
      go: () => navigate("history"),
    },
    ...(rebirthVisible
      ? [
          {
            id: "rebirth",
            label: "Rebirth",
            icon: RefreshCw,
            ready: rebirthReady,
            go: () => navigate("rebirth"),
          },
        ]
      : []),
    {
      id: "settings",
      label: "Settings",
      icon: SlidersHorizontal,
      go: () => navigate("settings"),
    },
  ];
  const moreActive = moreItems.some((item) => item.id === page);
  const moreReady = passReady || rebirthReady;
  const moreAriaParts = [];
  if (historyLow) moreAriaParts.push("History storage is almost full");
  if (passReady) moreAriaParts.push("Pass rewards ready to claim");
  if (rebirthReady) moreAriaParts.push("a rebirth is ready");
  const moreAriaLabel = moreAriaParts.length
    ? `More, ${moreAriaParts.join(", and ")}`
    : "More";

  function tab(id, label, Icon, go, ready = false) {
    return (
      <button
        key={id}
        type="button"
        className={`${page === id ? "active" : ""} ${ready ? "is-ready" : ""}`}
        aria-current={page === id ? "page" : undefined}
        aria-label={ready ? `${label}, ready` : undefined}
        onClick={go}
      >
        <span className="mobile-tabbar-icon" aria-hidden="true">
          <Icon size={20} />
          {ready && <i className="mobile-tabbar-dot" />}
        </span>
        <span className="mobile-tabbar-label">{label}</span>
      </button>
    );
  }

  return (
    <nav className="mobile-tabbar" aria-label="Mobile navigation" ref={bar}>
      {tab("shop", "Shop", ShoppingBag, () => navigate("shop"))}
      {tab("tasks", "Tasks", ListChecks, () => navigate("tasks"), tasksReady)}
      <button
        type="button"
        className={`mobile-tabbar-roll ${page === "roll" ? "active" : ""}`}
        aria-current={page === "roll" ? "page" : undefined}
        onClick={() => navigate("roll")}
      >
        <span className="mobile-tabbar-disc" aria-hidden="true">
          <Dices size={24} />
        </span>
        <span className="mobile-tabbar-label">Roll</span>
      </button>
      {tab("badges", "Badges", Medal, () => navigate("badges"))}
      <div className="mobile-tabbar-more">
        <button
          ref={more}
          type="button"
          className={`${moreActive || menuOpen ? "active" : ""} ${moreReady ? "is-ready" : ""}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-more-menu"
          aria-label={moreAriaLabel}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="mobile-tabbar-icon" aria-hidden="true">
            <Ellipsis size={20} />
            {moreReady && (
              <i
                className={`mobile-tabbar-dot ${historyLow ? "has-pair" : ""}`}
                aria-hidden="true"
              />
            )}
            {historyLow && (
              <i
                className={`mobile-tabbar-dot is-history-warning ${moreReady ? "is-pair-warning" : ""}`}
                aria-hidden="true"
              />
            )}
          </span>
          <span className="mobile-tabbar-label">More</span>
        </button>
        {menuOpen && (
          <div
            id="mobile-more-menu"
            className="mobile-more-menu"
            role="menu"
            aria-label="More destinations"
          >
            {moreItems.map(({ id, label, icon: Icon, ready, warning, go }) => (
              <button
                key={id}
                type="button"
                role="menuitem"
                className={`${page === id ? "active" : ""} ${warning ? "has-history-warning" : ""}`}
                aria-label={
                  warning ? "History, storage almost full" : undefined
                }
                aria-current={page === id ? "page" : undefined}
                onClick={() => {
                  setMenuOpen(false);
                  go();
                }}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
                {ready && (
                  <i className="mobile-more-ready" aria-label="ready" />
                )}
                {warning && (
                  <i className="mobile-more-warning" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
