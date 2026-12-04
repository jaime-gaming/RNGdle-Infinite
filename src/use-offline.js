import { useEffect, useRef, useState } from "react";
import {
  markPresenceHidden,
  presenceLockName,
  removePresence,
  writePresence,
} from "./offline.js";
import { watchTabActivity } from "./tab-activity.js";

export function useOffline(progress, dispatch, enabled = true) {
  const action = useRef(dispatch);
  action.current = dispatch;
  const runner = useRef(() => {});
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const profileId = progress.profile?.id,
    owned = progress.owned.includes("offline-roller");
  useEffect(() => {
    if (!enabled || !profileId || !owned) {
      setBusy(false);
      setError("");
      return;
    }
    const tabId = crypto.randomUUID();
    let startedAt = Date.now();
    let cancelled = false,
      running = false,
      again = false,
      checkNext = true,
      active = true,
      activated = false,
      suppressNextAbsence = false,
      leftPage = false;
    let releaseTabLock = null;
    const acquireTabLock = () => {
      if (releaseTabLock) return;
      startedAt = Date.now();
      const tabLock = new Promise((resolve) => {
        releaseTabLock = resolve;
      });
      void navigator.locks
        ?.request?.(
          presenceLockName(profileId, tabId, startedAt),
          () => tabLock,
        )
        .catch(() => {});
    };
    const releaseOpenTab = () => {
      releaseTabLock?.();
      releaseTabLock = null;
    };
    acquireTabLock();
    window.addEventListener("pageshow", acquireTabLock);
    const presence = (visible) => {
      try {
        if (visible) writePresence(profileId, tabId, Date.now(), true);
        else markPresenceHidden(profileId, tabId);
      } catch {}
    };
    const sync = async (visible = true) => {
      if (cancelled) return;
      if (running) {
        if (visible) again = true;
        return;
      }
      running = true;
      if (visible) {
        setBusy(true);
        setError("");
      }
      try {
        let result = await action.current({
          type: "offline-sync",
          tabId,
          startedAt,
          visible,
          checkAbsence: checkNext && !suppressNextAbsence,
        });
        if (!result.ok) throw new Error(result.message);
        if (!visible) {
          checkNext = true;
          return;
        }
        checkNext = false;
        suppressNextAbsence = false;
        activated = true;
        while (!cancelled && result.offlineRemaining > 0 && active) {
          result = await action.current({ type: "offline-settle" });
          if (!result.ok) throw new Error(result.message);

          if (result.offlineRemaining === 0) {
            result = await action.current({
              type: "offline-sync",
              tabId,
              startedAt,
              visible: true,
              checkAbsence: true,
            });
            if (!result.ok) throw new Error(result.message);
          }
        }
      } catch (e) {
        checkNext = true;
        if (!cancelled && visible) setError(e.message);
      } finally {
        running = false;
        if (!cancelled) {
          setBusy(false);
          if (again) {
            again = false;
            queueMicrotask(() => {
              if (active) sync(true);
            });
          }
        }
      }
    };
    const onLeave = () => {
      leftPage = true;
      suppressNextAbsence = false;
      active = false;
      presence(false);
      sync(false);
      releaseOpenTab();
    };
    const stop = watchTabActivity((isActive) => {
      if (isActive === active) return;
      active = isActive;
      presence(isActive);
      if (isActive) {
        if (activated && !leftPage) suppressNextAbsence = true;
        leftPage = false;
        checkNext = true;
        sync(true);
      } else if (activated) sync(false);
    });
    window.addEventListener("pagehide", onLeave);
    window.addEventListener("beforeunload", onLeave);
    presence(active);
    if (active) {
      checkNext = true;
      sync(true);
    }
    const heartbeat = setInterval(() => {
      if (!active) return;
      presence(true);
      sync(true);
    }, 15000);
    runner.current = () => {
      if (active) {
        checkNext = true;
        sync(true);
      } else presence(false);
    };
    return () => {
      cancelled = true;
      clearInterval(heartbeat);
      stop();
      releaseOpenTab();
      window.removeEventListener("pageshow", acquireTabLock);
      window.removeEventListener("pagehide", onLeave);
      window.removeEventListener("beforeunload", onLeave);
      removePresence(profileId, tabId);
    };
  }, [profileId, owned, enabled]);
  return { busy, error, retry: () => runner.current() };
}
