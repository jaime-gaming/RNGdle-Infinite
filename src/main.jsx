import {
  bankedChestCount,
  buildChestDraw,
  buildChestUpgrade,
  chestById,
  rollChestDrop,
} from "./chests.js";
import ChestOpening from "./components/ChestOpening.jsx";
import ChestUpgrade from "./components/ChestUpgrade.jsx";
import React, {
  Suspense,
  lazy,
  useCallback,
  useState,
  useEffect,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ShoppingBag,
  History,
  Medal,
  LogIn,
  CircleHelp,
  ArrowUpRight,
  X,
  Search,
  ChevronRight,
  ArrowLeft,
  SlidersHorizontal,
  ScrollText,
  UserRound,
  Sparkles,
  ListChecks,
  Ticket,
} from "lucide-react";
import { badges, badgeGroups, rarities } from "./badges";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/space-mono/400.css";
import "@fontsource/space-mono/700.css";
import "./styles.css";
import "./experience-polish.css";
import "./ambient.css";
import Emoji from "./components/Emoji";
import RollExperience from "./components/RollExperience";
import { POPULATION, chanceLabels } from "./probability";
import Rebirth from "./components/Rebirth";
const Shop = lazy(() => import("./components/Shop"));
import { useProgress } from "./use-progress";
import { generateChestRolls, prepareRolls } from "./roll-client.js";
import LoadingScreen, { LoadingEmblem } from "./components/LoadingScreen.jsx";
import { shouldShowLoadingScreen } from "./loading-gate.js";
import "./shop.css";
import LocalProfile, { AvatarMark } from "./components/LocalProfile";
import CloudAccount from "./components/CloudAccount.jsx";
import { isAuthReadyForCloud, useFirebaseAuth } from "./use-firebase-auth.js";
const SharedProfile = lazy(() => import("./components/SharedProfile.jsx"));
const CloudProfile = lazy(() => import("./components/CloudProfile.jsx"));
const LegalPage = lazy(() => import("./components/LegalPage.jsx"));
import { shareCardFromLocation } from "./profile-card.js";
import { cloudGameAccess, playGateCopy } from "./auth-gate.js";
import {
  gameAuthorityErrorReference,
  isErrorReference,
} from "./error-codes.js";
import {
  chooseLocalPlay,
  localPlayEnabled,
  LOCAL_PLAY_KEY,
} from "./local-play.js";
import { cloudAccountRequired, firebaseAuth } from "./firebase.js";
import { isCloudQuotaNotice } from "./cloud-quota.js";
import { normalizedProfileName } from "./public-profile.js";
import { useOffline } from "./use-offline";
import { useOnlineStatus, useTabActive } from "./use-online-status.js";
import { retireLegacyDeviceLink } from "./device-link-migration.js";
import OfflineRewards from "./components/OfflineRewards";
const ActivityFeed = lazy(() => import("./components/ActivityFeed"));
const Tasks = lazy(() => import("./components/Tasks"));
const BattlePass = lazy(() => import("./components/BattlePass.jsx"));
import {
  BATTLE_PASS_TEMPORARY_THEMES,
  battlePassSeason,
  passMissionReadyCount,
  passReadyCount,
} from "./battle-pass.js";
import { infiniteBadges } from "./infinite-badges.js";
import { taskSummary } from "./tasks.js";
import { useGameClock } from "./use-game-clock.js";
import FreshStartDialog, { FreshStartFlag } from "./components/FreshStart.jsx";
import AppearanceMenu from "./components/AppearanceMenu.jsx";
import { freshRareBadges, newlyReady } from "./notice-rules.js";
import { badgeMetadata } from "./roll-data.js";
import { HISTORY_LIMIT, HISTORY_WARNING } from "./history-log.js";
const Settings = lazy(() => import("./components/Settings"));
const SaveRecovery = lazy(() => import("./components/SaveRecovery"));
import { SettingsProvider, useSettings } from "./use-settings.jsx";
import { useReadyAlert } from "./use-ready-alert.js";
import {
  NOTIFICATION_ACTION_MESSAGE,
  handleNotificationAction,
  setNotificationRegistration,
} from "./notifications.js";
import { petDrop, petById } from "./pets.js";
import { goalItem } from "./gameplay-loop.js";
import {
  rebirthUnlocked,
  rebirthReady,
  rollbackAvailable,
  ultraRebirthAvailable,
} from "./rebirth.js";
import { gameNow } from "./game-clock.js";
import { skillPetLuck } from "./skills.js";
import { randomUnit } from "./random.js";
import Changelog from "./components/Changelog";
import {
  BadgeMark,
  ChestMark,
  CompanionMark,
  CreatureIcon,
  InfinityMark,
  SkillMark,
  RollMark,
} from "./components/game-icons.jsx";
import Toasts from "./components/Toasts";
import { useToasts } from "./use-toasts.js";
import {
  getAppUpdateState,
  recoverSaveAfterUpdate,
  resumeAppUpdate,
  startAppUpdate,
  stopAppUpdate,
  subscribeAppUpdate,
} from "./app-update.js";
import { restoreVaultIfNeeded } from "./save-vault.js";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import { allTimeTally } from "./profile-stats.js";
import { shareRollToDiscord } from "./discord-webhook.js";
import RebirthNav from "./components/RebirthNav";
import MobileTabBar from "./components/MobileTabBar";
import InstallApp from "./components/InstallApp";
import StatusBanner from "./components/StatusBanner.jsx";
import StatusIndicator from "./components/StatusIndicator.jsx";
import { maintenanceActiveFor, useStatusIssue } from "./use-status-issue.js";
import { useTwoFactor } from "./use-two-factor.js";
import About from "./components/About";
import {
  LATEST_VERSION,
  readSeenVersion,
  hasUnseenVersion,
  markSeen,
} from "./changelog.js";
import {
  pageFromLocation,
  pathForPage,
  pathForProfile,
  pathForSubpage,
  pathForShelfFamily,
  profileNameFromLocation,
  subpageFromLocation,
  settingsSubpageFromLocation,
  familyFromLocation,
  isCurrentPath,
  validPage,
} from "./router.js";
import { SHOP_SECTIONS, auraFamilyById, shelfOfProduct } from "./shop-data.js";

import "./mobile.css";

const THEME_STORAGE_KEY = "rng-theme";

function isValidThemeChoice(value) {
  return [
    "light",
    "dark",
    "system",
    ...BATTLE_PASS_TEMPORARY_THEMES.map((entry) => entry.id),
  ].includes(value);
}

function readSavedTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {}
  if (!saved) {
    try {
      saved = sessionStorage.getItem(THEME_STORAGE_KEY);
    } catch {}
  }
  if (!saved && typeof document !== "undefined" && document.cookie) {
    const match = document.cookie.match(/(?:^|;\s*)rng-theme=([^;]+)/);
    if (match) {
      try {
        saved = decodeURIComponent(match[1]);
      } catch {}
    }
  }
  return isValidThemeChoice(saved) ? saved : "light";
}

function persistSavedTheme(value) {
  if (!isValidThemeChoice(value)) return;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, value);
  } catch {}
  try {
    sessionStorage.setItem(THEME_STORAGE_KEY, value);
  } catch {}
  try {
    if (typeof document !== "undefined") {
      document.cookie = `${THEME_STORAGE_KEY}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
    }
  } catch {}
}

function shopFamilyFromLocation(target) {
  const section = shopSectionFromLocation(target);
  if (section === "chests") {
    const chestSub = familyFromLocation(target, undefined, "chests");
    return chestSub === "odds" ? "odds" : "";
  }
  const family = familyFromLocation(target);
  return auraFamilyById(family) ? family : "";
}

function shopSectionFromLocation(target) {
  if (pageFromLocation(target) !== "shop") return "";

  const named = (name) =>
    SHOP_SECTIONS.some((section) => section.id === name) ? name : "";
  const hash = String(target.hash || "").replace(/^#/, "");
  return named(hash) || named(subpageFromLocation(target));
}

const NO_BADGES = [];
const PASS_SWITCH_RETRIES = 4;
const RARITY_NAME = {
  epic: "Epic",
  anomaly: "Anomaly",
  mythic: "Mythic",
  godly: "Godly",
};
const CLOUD_STATUS_COPY = {
  "checking-auth": "Checking your account",
  loading: "Loading your progress",
  saving: "Saving progress online",
  offline: "Offline — progress saved on this device",
  synced: "Progress backed up",
  "needs-choice": "Choose which progress to keep",
  empty: "No online backup yet",
  error: "Online backup needs attention",
  "signed-out": "Not signed in",
  unconfigured: "Online sign-in unavailable",
  maintenance: "Paused for maintenance",
};

function App() {
  const { settings } = useSettings();
  const [page, setPage] = useState(() => pageFromLocation(location));
  const [settingsSubpage, setSettingsSubpage] = useState(() =>
    settingsSubpageFromLocation(location),
  );

  const [theme, setTheme] = useState(readSavedTheme);
  const selectTheme = useCallback((next) => {
    if (!isValidThemeChoice(next)) return;
    persistSavedTheme(next);
    setTheme(next);
  }, []);
  const [appliedTheme, setAppliedTheme] = useState(
    theme === "system"
      ? matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : theme,
  );
  const [seenVersion, setSeenVersion] = useState(readSeenVersion);
  const [localPlay, setLocalPlay] = useState(localPlayEnabled);
  const [legacyDeviceLinkNotice, setLegacyDeviceLinkNotice] = useState(false);
  const showVersionFlag = hasUnseenVersion(seenVersion);
  const [shopFocus, setShopFocus] = useState(null);
  const [shopSection, setShopSection] = useState(() =>
    shopSectionFromLocation(location),
  );
  const [shopFamily, setShopFamily] = useState(() =>
    shopFamilyFromLocation(location),
  );

  const [pickingGoal, setPickingGoal] = useState(false);
  const taskNow = useGameClock();
  const liveTaskNow = Math.max(taskNow, gameNow());
  const passSeason = battlePassSeason(liveTaskNow);
  const [openingChestId, setOpeningChestId] = useState(null);
  const [completingChest, setCompletingChest] = useState(false);
  const [modal, setModal] = useState(null);
  const [freshStartOpen, setFreshStartOpen] = useState(false);
  const openFreshStart = useCallback(() => setFreshStartOpen(true), []);
  const closeFreshStart = useCallback(() => setFreshStartOpen(false), []);
  const [selectedBadge, setSelectedBadge] = useState(null);

  const [sharedCard, setSharedCard] = useState(() =>
    shareCardFromLocation(location),
  );
  const [profileName, setProfileName] = useState(() =>
    profileNameFromLocation(location),
  );

  const { toasts, notify, dismiss: dismissToast } = useToasts();
  const [appUpdate, setAppUpdate] = useState(getAppUpdateState);

  const [gameDataReady, setGameDataReady] = useState(false);
  useEffect(() => {
    let active = true;
    prepareRolls()
      .catch(() => {})
      .finally(() => {
        if (active) setGameDataReady(true);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const syncLocalPlay = (event) => {
      if (event.key === LOCAL_PLAY_KEY || event.key === null)
        setLocalPlay(localPlayEnabled());
    };
    window.addEventListener("storage", syncLocalPlay);
    return () => window.removeEventListener("storage", syncLocalPlay);
  }, []);
  useEffect(() => {
    const unsubscribe = subscribeAppUpdate(setAppUpdate);
    resumeAppUpdate();
    if (updateSaveRecovery.recovered)
      notify({
        kind: "warning",
        title: "Progress restored",
        text: "Your progress could not be opened after the update. The earlier copy is back; nothing was lost.",
      });
    else if (vaultRecovery.restored)
      notify({
        kind: "warning",
        title: "Progress restored",
        text: "Your saved progress could not be opened, so the backup copy was restored. Nothing was lost.",
      });
    return unsubscribe;
  }, []);

  const [ultraCeremony, setUltraCeremony] = useState(null);
  useEffect(() => {
    if (!ultraCeremony) return;
    const timer = setTimeout(() => setUltraCeremony(null), 2700);
    return () => clearTimeout(timer);
  }, [ultraCeremony]);

  const [rebirthRing, setRebirthRing] = useState(false);
  useEffect(() => {
    if (!rebirthRing) return;
    const timer = setTimeout(() => setRebirthRing(false), 3300);
    return () => clearTimeout(timer);
  }, [rebirthRing]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then((registered) => {
        setNotificationRegistration(registered);
        return navigator.serviceWorker.ready;
      })
      .then((ready) => setNotificationRegistration(ready))
      .catch(() => {});
    const onMessage = (event) => {
      if (event.data?.type !== NOTIFICATION_ACTION_MESSAGE) return;
      handleNotificationAction(event.data.action);
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () =>
      navigator.serviceWorker.removeEventListener("message", onMessage);
  }, []);

  const [arrivalPet, setArrivalPet] = useState(null);
  const auth = useFirebaseAuth();
  const isOnline = useOnlineStatus();
  const isForeground = useTabActive();
  const {
    progress: session,
    warning: progressWarning,
    gameSecurity,
    refreshGameSecurity,
    dispatch,
    epoch,
    cloud,
    retryCloudLoad,
    resolveCloudConflict,
    setPublicProfileVisibility,
    vault,
  } = useProgress({
    userId: auth.user?.id ?? null,
    authReady: isAuthReadyForCloud(auth),
    passwordRequired: auth.user?.passwordRequired ?? false,
    cloudEnabled: auth.configured,
    requireCloudAccount: cloudAccountRequired,
    localPlay,
    localProfileRequired: localPlay && !auth.user,
    online: isOnline,
    tabActive: isForeground,
    deleteAuthUser: auth.deleteAccount,
  });
  const localProfileAtLaunch = useRef(Boolean(session.profile));
  const passSwitch = useRef(0);
  const [passSwitchPending, setPassSwitchPending] = useState(false);
  useEffect(() => {
    if (!passSeason.active || session.battlePass?.seasonId === passSeason.id) {
      setPassSwitchPending(false);
      return;
    }
    const attempt = ++passSwitch.current;
    let retry = null;
    let cancelled = false;
    const handleResult = (result, triesLeft) => {
      if (cancelled || attempt !== passSwitch.current) return;
      if (result?.ok === false) {
        setPassSwitchPending(true);
        schedule(triesLeft, 15000);
      } else {
        setPassSwitchPending(false);
      }
    };
    const trySwitch = (triesLeft = PASS_SWITCH_RETRIES) => {
      void Promise.resolve()
        .then(() => dispatch({ type: "initialize-pass-season" }))
        .then(
          (result) => handleResult(result, triesLeft),
          () => handleResult({ ok: false }, triesLeft),
        );
    };
    const schedule = (triesLeft, delay) => {
      if (cancelled || attempt !== passSwitch.current || triesLeft <= 0) return;
      retry = setTimeout(() => {
        if (!cancelled && attempt === passSwitch.current)
          trySwitch(triesLeft - 1);
      }, delay);
    };
    trySwitch();
    return () => {
      cancelled = true;
      if (retry) clearTimeout(retry);
    };
  }, [
    dispatch,
    passSeason.active,
    passSeason.id,
    session.battlePass?.seasonId,
  ]);
  useEffect(() => {
    if (retireLegacyDeviceLink() && localProfileAtLaunch.current)
      setLegacyDeviceLinkNotice(true);
  }, []);
  const { issue: statusIssue, issues: statusIssues = [] } = useStatusIssue();
  const maintenanceActive = maintenanceActiveFor(
    statusIssues.length ? statusIssues : statusIssue,
  );
  const twoFactor = useTwoFactor(auth);
  const playAccess = cloudGameAccess({
    required: cloudAccountRequired,
    configured: auth.configured,
    authReady: isAuthReadyForCloud(auth),
    userId: auth.user?.id ?? null,
    passwordRequired: auth.user?.passwordRequired ?? false,
    localPlay,
    localProfileRequired: localPlay && !auth.user && !session.profile,
    maintenance: maintenanceActive,
    twoFactorPending: twoFactor.pending,
  });
  const playGate = playGateCopy(playAccess);
  const [gateRequested, setGateRequested] = useState(false);
  useEffect(() => {
    if (!playGate || page !== "roll") setGateRequested(false);
  }, [playGate, page]);
  const localSessionAvailable = localPlay && !auth.user;
  useEffect(() => {
    if (localSessionAvailable && !session.profile && page !== "profile")
      navigate("profile");
  }, [localSessionAvailable, session.profile?.id, page]);
  const cloudSaved = Boolean(
    auth.user &&
    !auth.user.passwordRequired &&
    cloud.ready &&
    cloud.status === "synced",
  );
  const viewingOtherProfile =
    page === "profile" &&
    !sharedCard &&
    Boolean(profileName) &&
    (!session.profile ||
      normalizedProfileName(profileName) !==
        normalizedProfileName(session.profile.username));
  useEffect(() => {
    setModal(null);
    setShopFocus(null);
    setSelectedBadge(null);
    setSearch("");
    setRarity("All rarities");
    setGroup("All sets");
    setSort("Default");
    setPickingGoal(false);
  }, [epoch]);
  async function completeRoll(result, id, cooldownUntil) {
    const prevBestEp = allTimeTally(session).best?.ep ?? 0;
    const wasAlreadySettled =
      session.receipts?.includes(id) ||
      session.history?.some((e) => e.type === "roll" && e.id === id);
    let drop = null;
    try {
      drop = petDrop(
        randomUnit(),
        session.pets,
        skillPetLuck(session.pendingRoll?.skills),
      );
    } catch {}
    let chestDropId = null;
    try {
      const currentSeason = battlePassSeason(gameNow());
      chestDropId = rollChestDrop(randomUnit(), {
        seasonId: currentSeason.id,
        passActive: currentSeason.active,
      });
    } catch {}
    const outcome = await dispatch({
      type: "complete",
      result,
      id,
      cooldownUntil,
      ...(drop ? { petDrop: drop } : {}),
      ...(chestDropId ? { chestDrop: chestDropId } : {}),
    });

    if (outcome.ok && showVersionFlag) {
      markSeen();
      setSeenVersion(LATEST_VERSION);
    }
    if (
      outcome.ok &&
      !wasAlreadySettled &&
      auth.user &&
      !auth.user.passwordRequired &&
      Number.isFinite(result?.totalEP) &&
      result.totalEP > prevBestEp
    ) {
      const profileSnapshot = session.profile;
      Promise.resolve()
        .then(async () => {
          const idToken = await firebaseAuth?.currentUser
            ?.getIdToken()
            .catch(() => null);
          if (!idToken) return;
          await shareRollToDiscord({
            idToken,
            username: profileSnapshot?.username || "Player",
            discordHandle: profileSnapshot?.discordHandle || "",
            showDiscordBadge: Boolean(profileSnapshot?.showDiscordBadge),
            number: result.number,
            tier: result.tier,
            totalEP: result.totalEP,
            badges: result.badges ?? [],
            rolledAt: gameNow(),
            allowClipboardFallback: false,
          });
        })
        .catch(() => {});
    }
    if (outcome.ok && drop) {
      notify({
        kind: "milestone",
        title: "New companion",
        text: `${petById.get(drop).name} joined you and multiplies the EP you bank.`,
        icon: <CreatureIcon pet={drop} size={18} />,
      });
      setArrivalPet(drop);
      clearTimeout(arrivalTimer.current);
      arrivalTimer.current = setTimeout(() => setArrivalPet(null), 5600);
    }
    if (outcome.ok && chestDropId) {
      const droppedChest = chestById.get(chestDropId);
      if (droppedChest) {
        notify({
          kind: "milestone",
          title: droppedChest.seasonal ? "Seasonal chest drop" : "Chest drop",
          text: `${droppedChest.name} banked free in Shop → Chests.`,
          icon: <ChestMark size={18} />,
        });
      }
    }
    if (!outcome.ok) notify({ kind: "error", text: outcome.message });
    return outcome;
  }
  const [search, setSearch] = useState("");
  const [rarity, setRarity] = useState("All rarities");
  const [group, setGroup] = useState("All sets");
  const [sort, setSort] = useState("Default");
  const arrivalTimer = useRef(null);
  const previousFocus = useRef(null);
  const modalRef = useRef(null);

  const historySize = session.history?.length ?? 0;
  const lastHistorySize = useRef(historySize);
  useEffect(() => {
    const before = lastHistorySize.current;
    lastHistorySize.current = historySize;
    const openHistory = {
      label: "Open History",
      onSelect: () => navigate("history"),
    };
    if (before < HISTORY_LIMIT && historySize >= HISTORY_LIMIT)
      notify({
        kind: "warning",
        title: "Entry space is full",
        text: "The oldest unprotected entries now make room for new rolls.",
        action: openHistory,
      });
    else if (before < HISTORY_WARNING && historySize >= HISTORY_WARNING)
      notify({
        kind: "warning",
        title: "Low entry space",
        text: "Open History to bulk delete unprotected old entries.",
        action: openHistory,
      });
  }, [historySize]);

  const readyTasks =
    taskSummary(session.tasks, liveTaskNow).ready +
    passMissionReadyCount(session.battlePass, liveTaskNow);
  const readyPass = passReadyCount(session.battlePass, liveTaskNow);
  const lastReadyTasks = useRef(readyTasks);
  useEffect(() => {
    const rose = newlyReady(lastReadyTasks.current, readyTasks);
    lastReadyTasks.current = readyTasks;
    if (rose > 0 && page !== "tasks")
      notify({
        kind: "milestone",
        title:
          readyTasks === 1
            ? "Task ready to claim"
            : `${readyTasks} tasks ready to claim`,
        text: "The reward waits on the Tasks page.",
        action: { label: "Open Tasks", onSelect: () => navigate("tasks") },
      });
  }, [readyTasks]);
  const lastReadyPass = useRef(readyPass);
  useEffect(() => {
    const rose = newlyReady(lastReadyPass.current, readyPass);
    lastReadyPass.current = readyPass;
    if (rose > 0 && page !== "pass")
      notify({
        kind: "milestone",
        title:
          readyPass === 1
            ? "Pass reward ready to claim"
            : `${readyPass} Pass rewards ready to claim`,
        text: "Your unlocked track reward waits on the Pass page.",
        action: { label: "Open Pass", onSelect: () => navigate("pass") },
      });
  }, [readyPass]);
  const discovered = session.discovered ?? NO_BADGES;
  const lastDiscovered = useRef(discovered);
  useEffect(() => {
    const fresh = freshRareBadges(lastDiscovered.current, discovered, (id) =>
      badgeMetadata.get(id),
    );
    lastDiscovered.current = discovered;
    if (page === "roll" || !fresh.length) return;
    const names = fresh.map((badge) => badge.name);
    notify({
      kind: "milestone",
      title:
        fresh.length === 1
          ? `${RARITY_NAME[fresh[0].rarity]} badge found`
          : `${fresh.length} rare badges found`,
      text: names.join(", "),
      action: { label: "Open Badges", onSelect: () => navigate("badges") },
    });
  }, [discovered]);

  const push = (target, path, section = "") => {
    const here = new URL(path, location.origin).pathname;
    if (here !== location.pathname || location.hash)
      history.pushState({ page: target, section }, "", path);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const navigate = (next, focusProduct = null, shopShelf = "") => {
    const target = validPage(next);
    setSettingsSubpage("");

    if (target !== "shop") setPickingGoal(false);

    setSharedCard(null);
    setProfileName(
      target === "profile" ? (session.profile?.username ?? "") : "",
    );

    const section =
      target === "shop" && SHOP_SECTIONS.some((entry) => entry.id === shopShelf)
        ? shopShelf
        : target === "shop" && goalItem(focusProduct)
          ? shelfOfProduct(goalItem(focusProduct))
          : "";
    setShopFocus(target === "shop" ? focusProduct : null);
    setShopSection(section);
    setShopFamily("");
    setPage(target);
    push(
      target,
      target === "shop" && section
        ? pathForSubpage("shop", section)
        : target === "profile"
          ? pathForProfile(session.profile?.username)
          : pathForPage(target),
      section,
    );
  };
  const openSaveRecovery = () => {
    setSettingsSubpage("save-recovery");
    setPickingGoal(false);
    setSharedCard(null);
    setProfileName("");
    setShopFocus(null);
    setShopSection("");
    setShopFamily("");
    setPage("settings");
    push(
      "settings",
      pathForSubpage("settings", "save-recovery"),
      "save-recovery",
    );
  };
  const openShelf = (id, focus = null) => {
    const section = SHOP_SECTIONS.some((entry) => entry.id === id) ? id : "";
    setShopFocus(focus);
    setShopSection(section);
    setShopFamily("");
    setPage("shop");
    push(
      "shop",
      section ? pathForSubpage("shop", section) : pathForPage("shop"),
      section,
    );
  };
  const openFamily = (id, shelf = "auras") => {
    if (shelf === "chests") {
      const next = id === "odds" ? "odds" : "";
      setShopFocus(null);
      setShopSection("chests");
      setShopFamily(next);
      setPage("shop");
      push("shop", pathForShelfFamily("shop", "chests", next), "chests");
      return;
    }
    const family = auraFamilyById(id) ? id : "";
    setShopFocus(null);
    setShopSection("auras");
    setShopFamily(family);
    setPage("shop");
    push("shop", pathForShelfFamily("shop", "auras", family), "auras");
  };
  useEffect(() => {
    const update = () => {
      setPage(pageFromLocation(location));
      setSettingsSubpage(settingsSubpageFromLocation(location));
      setSharedCard(shareCardFromLocation(location));
      setProfileName(profileNameFromLocation(location));
      setShopSection(shopSectionFromLocation(location));
      setShopFamily(shopFamilyFromLocation(location));
    };
    update();
    const landed = pageFromLocation(location);
    const section = shopSectionFromLocation(location);
    const settingsSection = settingsSubpageFromLocation(location);
    const family = shopFamilyFromLocation(location);

    if (
      location.hash ||
      !isCurrentPath(landed, location) ||
      (landed === "shop" && subpageFromLocation(location) !== section) ||
      (landed === "settings" &&
        subpageFromLocation(location) !== settingsSection) ||
      (section === "auras" && familyFromLocation(location) !== family) ||
      (section === "chests" &&
        familyFromLocation(location, undefined, "chests") !== family)
    )
      history.replaceState(
        { page: landed, section, family },
        "",
        landed === "shop" && section
          ? pathForShelfFamily("shop", section, family)
          : landed === "settings" && settingsSection
            ? pathForSubpage("settings", settingsSection)
            : pathForPage(landed),
      );
    window.addEventListener("popstate", update);
    window.addEventListener("hashchange", update);
    return () => {
      window.removeEventListener("popstate", update);
      window.removeEventListener("hashchange", update);
    };
  }, []);
  const previousProfileRoute = useRef(null);

  useEffect(() => {
    const previous = previousProfileRoute.current;
    previousProfileRoute.current = session.profile;
    if (page !== "profile" || sharedCard) return;
    const requested = profileNameFromLocation(location);
    const renamedOwnRoute =
      previous?.id === session.profile?.id &&
      previous?.username !== session.profile?.username &&
      normalizedProfileName(requested) ===
        normalizedProfileName(previous?.username);
    const requestedIsOwn =
      Boolean(requested) &&
      Boolean(session.profile) &&
      normalizedProfileName(requested) ===
        normalizedProfileName(session.profile.username);
    if (requested && session.profile && !requestedIsOwn && !renamedOwnRoute)
      return;
    if (requested && !session.profile) return;
    const canonical = pathForProfile(session.profile?.username);
    if (location.pathname !== canonical)
      history.replaceState(history.state, "", canonical);
    if (renamedOwnRoute) setProfileName(session.profile.username);
  }, [page, sharedCard, profileName, session.profile?.username]);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const passTheme = BATTLE_PASS_TEMPORARY_THEMES.find(
      (entry) => entry.id === theme,
    );
    const isPassTheme = passSeason.active && Boolean(passTheme);
    const update = () => {
      const resolved = isPassTheme
        ? "dark"
        : theme === "system" || passTheme
          ? media.matches
            ? "dark"
            : "light"
          : theme;
      document.documentElement.dataset.theme = resolved;
      delete document.documentElement.dataset.rngmasTheme;
      if (isPassTheme) document.documentElement.dataset.passTheme = theme;
      else delete document.documentElement.dataset.passTheme;
      if (isPassTheme) {
        document.documentElement.style.setProperty(
          "--season-accent",
          passSeason.accent,
        );
      } else {
        document.documentElement.style.removeProperty("--season-accent");
      }
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute(
          "content",
          isPassTheme ? "#130f0a" : resolved === "dark" ? "#101317" : "#fafafa",
        );
      }
      setAppliedTheme(resolved);
    };
    update();
    persistSavedTheme(theme);
    const onStorage = (event) => {
      if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
      const incoming = readSavedTheme();
      setTheme((current) => (current === incoming ? current : incoming));
    };
    media.addEventListener("change", update);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("storage", onStorage);
    };
  }, [theme, passSeason.index, passSeason.active, passSeason.accent]);
  useEffect(
    () => () => {
      clearTimeout(arrivalTimer.current);
    },
    [],
  );
  useEffect(() => {
    if (!modal) return;
    previousFocus.current = document.activeElement;
    document.body.style.overflow = "hidden";
    modalRef.current?.querySelector("button, input")?.focus();
    const handleKey = (e) => {
      if (e.key === "Escape") setModal(null);
      if (e.key === "Tab") {
        const nodes = [
          ...modalRef.current.querySelectorAll("button, input, a, select"),
        ].filter((el) => !el.disabled);
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKey);
      previousFocus.current?.focus();
    };
  }, [modal]);
  function openBadge(badge, { fromRoll = true } = {}) {
    const catalogueBadge = badges.find((b) => b.name === badge.name);
    setSelectedBadge({
      ...(catalogueBadge || {
        ...badge,
        rarity: badge.rarity[0].toUpperCase() + badge.rarity.slice(1),
        groups: ["No Set"],
      }),

      fromRoll,
    });
    setModal("badge");
  }
  function openAuth() {
    setPage("settings");
    setPickingGoal(false);
    setSharedCard(null);
    setProfileName("");
    setShopFocus(null);
    setShopSection("");
    setShopFamily("");
    setSettingsSubpage("cloud-account");
    push(
      "settings",
      pathForSubpage("settings", "cloud-account"),
      "cloud-account",
    );
  }
  async function continueLocally() {
    if (auth.user || !auth.ready) {
      const result = await auth.signOut();
      if (!result.ok)
        notify({
          kind: "error",
          text: result.message || "Could not finish switching to local play.",
        });
    }
    chooseLocalPlay(true);
    setLocalPlay(true);
    if (!session.profile) navigate("profile");
  }
  const offlineState = useOffline(
    session,
    dispatch,
    (isAuthReadyForCloud(auth) && cloud.ready) || localSessionAvailable,
  );

  useReadyAlert(session.cooldownUntil, {
    blocked:
      !playAccess.allowed ||
      (!isAuthReadyForCloud(auth) && !localSessionAvailable) ||
      (!cloud.ready && !localSessionAvailable) ||
      !!session.pendingRoll ||
      !!session.pendingChest ||
      !!session.offline?.batch,
  });
  const rebirthVisible = rebirthUnlocked(session);

  const tasksReady = readyTasks > 0;
  const passReady = readyPass > 0;

  const rebirthReadyNow =
    rebirthVisible &&
    (rebirthReady(session, gameNow()) ||
      ultraRebirthAvailable(session, gameNow()) ||
      rollbackAvailable(session, gameNow()));

  useEffect(() => {
    if (page === "rebirth" && !rebirthVisible) navigate("roll");
  }, [page, rebirthVisible]);
  const discoveredBadges = badges.filter((b) =>
    (session.discovered ?? []).includes(b.canonicalId),
  );
  const discoveredGroups = [
    ...new Set(discoveredBadges.flatMap((b) => b.groups)),
  ];
  const filteredBadges = discoveredBadges
    .filter(
      (b) =>
        (b.name.toLowerCase().includes(search.toLowerCase()) ||
          b.groups.some((g) =>
            g.toLowerCase().includes(search.toLowerCase()),
          )) &&
        (rarity === "All rarities" || b.rarity === rarity) &&
        (group === "All sets" || b.groups.includes(group)),
    )
    .sort((a, b) =>
      sort === "A–Z"
        ? a.name.localeCompare(b.name)
        : sort === "Rarest first"
          ? rarities.indexOf(b.rarity) - rarities.indexOf(a.rarity)
          : 0,
    );

  const latestSessionRef = useRef(session);
  latestSessionRef.current = session;

  const handleOpenChest = async (chestId, options = {}) => {
    if (openingChestId || session.pendingChest) return;
    const chest = chestById.get(chestId);
    if (!chest) return;
    if (!session.profile) {
      navigate("profile");
      return;
    }
    const useBanked = options?.useBanked === true;
    if (useBanked) {
      if (bankedChestCount(session.chests, chest.id) < 1) {
        notify({
          kind: "warning",
          title: "No free chest available",
          text: `You have no banked ${chest.name}.`,
        });
        return;
      }
    } else if (chest.shopAvailable === false) {
      notify({
        kind: "warning",
        title: "Pass exclusive chest",
        text: `${chest.name} cannot be bought. Earn it from the Battle Pass.`,
      });
      return;
    } else if (session.balance < chest.price) {
      notify({
        kind: "warning",
        title: "Not enough EP",
        text: `You need ${chest.price.toLocaleString("en-US")} EP for a ${chest.name}.`,
      });
      return;
    }
    setOpeningChestId(chestId);
    try {
      const at = Math.ceil(gameNow());
      if (useBanked && chest.upgradable && chest.seasonId) {
        const upgrade = buildChestUpgrade(chest.seasonId, {
          source: "overflow",
          startedAt: at,
        });
        const startResult = await dispatch({
          type: "chest-upgrade-start",
          chestId: chest.id,
          upgrade,
          at,
        });
        if (startResult && startResult.ok === false) {
          throw new Error(
            startResult.message || "Could not start chest upgrade.",
          );
        }
        return;
      }
      const rawRolls = await generateChestRolls(chest.minTier, 1);
      const draw = buildChestDraw(chest.id, rawRolls, {
        owned: session.owned ?? [],
        pets: session.pets ?? [],
        passActive: battlePassSeason(at).active,
        pity: session.chests?.pity ?? null,
      });
      const suffix =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID().slice(0, 8)
          : Math.floor(randomUnit() * 1e9).toString(36);
      dispatch({
        type: "chest-buy",
        id: `chest:${at}:${suffix}`,
        chestId: chest.id,
        useBanked,
        at,
        draw,
      });
    } catch (error) {
      notify({
        kind: "error",
        title: "Could not open chest",
        text: error?.message || "Please try again.",
      });
    } finally {
      setOpeningChestId(null);
    }
  };

  const loading = shouldShowLoadingScreen({
    gameDataReady,
    cloudStatus: cloud.status,
    cloudReady: cloud.ready,
    hasAccount: Boolean(auth.user),
  });

  if (!loading && session.pendingChestUpgrade && !session.pendingChest) {
    const upgrade = session.pendingChestUpgrade;
    const finishUpgrade = async (openImmediately) => {
      if (completingChest) return;
      setCompletingChest(true);
      try {
        const at = Math.ceil(gameNow());
        const completeResult = await dispatch({
          type: "chest-upgrade-complete",
          at,
        });
        if (completeResult && completeResult.ok === false) {
          throw new Error(
            completeResult.message || "Could not finish chest upgrade.",
          );
        }
        if (openImmediately) {
          const finalChest = chestById.get(upgrade.finalChestId);
          if (finalChest) {
            const curSession = latestSessionRef.current;
            const rawRolls = await generateChestRolls(finalChest.minTier, 1);
            const draw = buildChestDraw(finalChest.id, rawRolls, {
              owned: curSession.owned ?? [],
              pets: curSession.pets ?? [],
              passActive: battlePassSeason(at).active,
              pity: curSession.chests?.pity ?? null,
            });
            const suffix =
              typeof crypto !== "undefined" &&
              typeof crypto.randomUUID === "function"
                ? crypto.randomUUID().slice(0, 8)
                : Math.floor(randomUnit() * 1e9).toString(36);
            const buyResult = await dispatch({
              type: "chest-buy",
              id: `chest:${at}:${suffix}`,
              chestId: finalChest.id,
              useBanked: true,
              at: at + 1,
              draw,
            });
            if (buyResult && buyResult.ok === false) {
              throw new Error(buyResult.message || "Could not open chest.");
            }
          }
        }
      } catch (error) {
        notify({
          kind: "error",
          title: "Could not claim chest",
          text: error?.message || "Please try again.",
        });
      } finally {
        setCompletingChest(false);
      }
    };
    return (
      <>
        <main className="chest-fullscreen-root">
          <ChestUpgrade
            pendingUpgrade={upgrade}
            busy={completingChest}
            onTap={() => {
              try {
                dispatch({ type: "chest-upgrade-tap" });
              } catch (error) {
                notify({
                  kind: "error",
                  title: "Tap failed",
                  text: error?.message || "Please try again.",
                });
              }
            }}
            onBank={() => finishUpgrade(false)}
            onOpenNow={() => finishUpgrade(true)}
          />
        </main>
        <Toasts items={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (!loading && session.pendingChest) {
    return (
      <>
        <main className="chest-fullscreen-root">
          <ChestOpening
            pendingChest={session.pendingChest}
            onRevealSlot={(index) => {
              try {
                dispatch({
                  type: "chest-reveal-slot",
                  index,
                  at: Math.ceil(gameNow()),
                });
              } catch (error) {
                notify({
                  kind: "error",
                  title: "Slot reveal failed",
                  text: error?.message || "Please try again.",
                });
              }
            }}
            completing={completingChest}
            onComplete={() => {
              if (completingChest) return;
              setCompletingChest(true);
              try {
                dispatch({
                  type: "chest-complete",
                  at: Math.ceil(gameNow()),
                });
              } catch (error) {
                notify({
                  kind: "error",
                  title: "Could not close chest",
                  text: error?.message || "Please try again.",
                });
              } finally {
                setCompletingChest(false);
              }
            }}
          />
        </main>
        <Toasts items={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <>
      <header className="header">
        <div className="header-left">
          <div className="brand-lockup">
            <button
              className="wordmark"
              aria-label="RNGdle Infinite home"
              onClick={() => navigate("roll")}
            >
              <span className="brand-name">
                <span className="brand-title">
                  RNG<span>dle</span>
                </span>
                <span className="brand-edition">INFINITE</span>
              </span>
            </button>
            <a
              href="https://discord.gg/sY5N9GAkqZ"
              target="_blank"
              rel="noopener noreferrer"
              className="header-discord"
              aria-label="Join the Discord community server"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  fillRule="nonzero"
                  d="M20.33028,4.22781 C18.77672,3.50093 17.11558,2.97267 15.3789,2.67188 C15.16561,3.05749 14.91643,3.57614 14.74463,3.98873 C12.8985,3.71109 11.06934,3.71109 9.25716,3.98873 C9.08539,3.57614 8.83055,3.05749 8.61536,2.67188 C6.87681,2.97267 5.21376,3.50287 3.66019,4.23166 C0.52664,8.96686 -0.32281,13.58445 0.10192,18.13647 C2.18025,19.68852 4.19441,20.63135 6.17457,21.2483 C6.66349,20.57542 7.09953,19.86013 7.47518,19.10627 C6.75975,18.83443 6.07453,18.49896 5.42707,18.1095 C5.59884,17.98224 5.76686,17.8492 5.92918,17.71231 C9.87819,19.55936 14.1689,19.55936 18.07074,17.71231 C18.23497,17.8492 18.40295,17.98224 18.57284,18.1095 C17.92348,18.50086 17.23638,18.83634 16.52096,19.10822 C16.8966,19.86013 17.33077,20.57736 17.82156,21.25021 C19.80363,20.63325 21.81966,19.69046 23.898,18.13647 C24.39635,12.85952 23.04666,8.28434 20.33028,4.22781 Z M8.01318,15.33702 C6.82772,15.33702 5.85555,14.23033 5.85555,12.88265 C5.85555,11.53497 6.80696,10.42636 8.01318,10.42636 C9.21942,10.42636 10.19156,11.53303 10.1708,12.88265 C10.17267,14.23033 9.21942,15.33702 8.01318,15.33702 Z M15.98674,15.33702 C14.80129,15.33702 13.82912,14.23033 13.82912,12.88265 C13.82912,11.53497 14.78049,10.42636 15.98674,10.42636 C17.19295,10.42636 18.16512,11.53303 18.14436,12.88265 C18.14436,14.23033 17.19295,15.33702 15.98674,15.33702 Z"
                />
              </svg>
            </a>
          </div>
          <div className="nav-divider" />
          <nav aria-label="Main navigation">
            {[
              ["shop", "Shop", ShoppingBag],
              ["pass", "Pass", Ticket],
              ["tasks", "Tasks", ListChecks],
              ["badges", "Badges", Medal],
              ["history", "History", History],
            ].map(([destination, label, Icon]) => (
              <button
                key={destination}
                aria-label={
                  destination === "tasks" && tasksReady
                    ? "Tasks, ready to claim"
                    : destination === "pass" && passReady
                      ? "Pass, ready to claim"
                      : destination === "history" &&
                          historySize >= HISTORY_WARNING
                        ? "History, storage almost full"
                        : label
                }
                aria-current={page === destination ? "page" : undefined}
                className={`${page === destination ? "active" : ""} ${destination === "pass" && passSeason.active ? "is-pass-live" : ""} ${destination === "history" && historySize >= HISTORY_WARNING ? "has-history-warning" : ""}`}
                style={
                  destination === "pass" && passSeason.active
                    ? { "--pass-accent": passSeason.accent }
                    : undefined
                }
                onClick={() => navigate(destination)}
              >
                <Icon size={16} />
                <span>{label}</span>
                {((destination === "tasks" && tasksReady) ||
                  (destination === "pass" && passReady)) && (
                  <i className="nav-ready-dot" aria-hidden="true" />
                )}
                {destination === "history" &&
                  historySize >= HISTORY_WARNING && (
                    <i className="nav-history-warning-dot" aria-hidden="true" />
                  )}
              </button>
            ))}
          </nav>
        </div>
        <div className="header-right">
          <StatusIndicator />
          <FreshStartFlag progress={session} onOpen={openFreshStart} />
          {showVersionFlag && (
            <button
              className="version-flag"
              onClick={() => navigate("changelog")}
              aria-label={`New version ${LATEST_VERSION}, see what changed`}
            >
              <span className="version-flag-dot" aria-hidden="true" />
              <span>New Version</span>
            </button>
          )}
          <RebirthNav
            progress={session}
            active={page === "rebirth"}
            onClick={() => navigate("rebirth")}
          />
          <button
            className={`icon-button help-button ${page === "about" ? "active" : ""}`}
            aria-label="How to play"
            aria-current={page === "about" ? "page" : undefined}
            onClick={() => navigate("about")}
          >
            <CircleHelp size={18} />
          </button>
          <button
            className={`icon-button help-button ${page === "settings" ? "active" : ""}`}
            aria-label="Settings"
            aria-current={page === "settings" ? "page" : undefined}
            onClick={() => navigate("settings")}
          >
            <SlidersHorizontal size={18} />
          </button>
          <AppearanceMenu
            theme={theme}
            onTheme={selectTheme}
            passActive={passSeason.active}
          />
          <button
            className="sign-in"
            aria-label={
              auth.user
                ? `Online account${auth.user.email ? `, ${auth.user.email}` : ""}`
                : session.profile
                  ? `Local profile, ${session.profile.username}`
                  : localPlay
                    ? "Choose a local profile name"
                    : "Sign in"
            }
            data-avatar={session.profile?.avatar ? "logo" : "icon"}
            onClick={() => navigate("profile")}
          >
            {session.profile ? (
              <AvatarMark
                avatar={session.profile.avatar}
                size={18}
                label={`${session.profile.username} logo`}
                syncState={
                  auth.user
                    ? cloud.status === "synced"
                      ? "connected"
                      : cloud.status === "saving" || cloud.status === "offline"
                        ? "pending"
                        : cloud.status === "error" ||
                            cloud.status === "needs-choice"
                          ? "error"
                          : ""
                    : ""
                }
                syncLabel={
                  auth.user
                    ? (CLOUD_STATUS_COPY[cloud.status] ??
                      "Progress status unavailable")
                    : ""
                }
              />
            ) : (
              <LogIn size={15} />
            )}
            <span>
              {auth.user
                ? "Profile"
                : session.profile
                  ? "Profile"
                  : localPlay
                    ? "Name profile"
                    : "Sign in"}
            </span>
          </button>
        </div>
      </header>
      <StatusBanner />
      {!loading && (
        <>
          {!isOnline && (
            <div
              className="offline-save-banner"
              role="status"
              data-testid="offline-save-notice"
            >
              {session.profile ? (
                <>
                  <strong>Offline — progress is saved on this device.</strong>{" "}
                  {auth.user?.passwordRequired
                    ? "This Google sign-in needs a linked password before Cloud saves can sync. Your current progress stays on this device."
                    : auth.user
                      ? "Cloud sync will retry when you reconnect; it depends on your network, Firebase services, and quotas."
                      : "This profile is local to this device. Link a Cloud Account when online to use it across devices."}
                </>
              ) : (
                <strong>
                  Offline — choose a profile name before starting. Progress will
                  then be saved locally on this device.
                </strong>
              )}
            </div>
          )}
          {isOnline &&
            auth.user &&
            cloud.status === "offline" &&
            isCloudQuotaNotice(cloud.notice) &&
            page !== "settings" && (
              <div
                className="offline-save-banner"
                role="status"
                data-testid="cloud-quota-notice"
              >
                <span>{cloud.notice}</span>
                <button
                  type="button"
                  className="secondary-button cloud-quota-retry"
                  data-testid="cloud-quota-retry"
                  onClick={retryCloudLoad}
                >
                  Retry now
                </button>
              </div>
            )}
          {auth.configured && !auth.user && (!auth.ready || auth.error) && (
            <div
              className="offline-save-banner cloud-load-fallback"
              role="status"
              data-testid="auth-load-fallback"
            >
              <span>
                {auth.error || "Checking your saved sign-in in the background."}{" "}
                You can start a local game now or try Cloud Account again.
              </span>
              <div className="cloud-load-actions">
                <button
                  type="button"
                  className="secondary-button cloud-quota-retry"
                  onClick={() => void continueLocally()}
                >
                  Continue locally
                </button>
                <button
                  type="button"
                  className="secondary-button cloud-quota-retry"
                  onClick={openAuth}
                >
                  Try sign-in again
                </button>
              </div>
            </div>
          )}
          {auth.user &&
            !auth.user.passwordRequired &&
            !cloud.ready &&
            ["loading", "error"].includes(cloud.status) && (
              <div
                className="offline-save-banner cloud-load-fallback"
                role="status"
                data-testid="cloud-load-fallback"
              >
                <span>
                  {cloud.status === "error"
                    ? cloud.error ||
                      "Cloud progress is unavailable right now. Your online save is safe."
                    : "Cloud progress is checking in the background. You can start locally now."}
                  {cloud.status === "error" &&
                    isErrorReference(cloud.reference) && (
                      <small
                        className="cloud-error-reference"
                        data-testid="cloud-error-reference"
                      >
                        Reference {cloud.reference}
                      </small>
                    )}
                </span>
                <div className="cloud-load-actions">
                  {cloud.status === "error" && (
                    <button
                      type="button"
                      className="secondary-button cloud-quota-retry"
                      onClick={retryCloudLoad}
                    >
                      Try again
                    </button>
                  )}
                  <button
                    type="button"
                    className="secondary-button cloud-quota-retry"
                    onClick={() => void continueLocally()}
                  >
                    Sign out &amp; play locally
                  </button>
                </div>
              </div>
            )}
          {legacyDeviceLinkNotice && session.profile && (
            <div className="device-link-migration-banner" role="status">
              <div>
                <strong>Device linking has changed.</strong> Your previous
                device link is no longer active. Sign in to the same Cloud
                Account on each device to use one backed-up save; if copies
                differ for long enough to matter, the copy with more progress is
                kept automatically.
              </div>
              <div className="device-link-migration-actions">
                <button type="button" onClick={() => navigate("settings")}>
                  Open Cloud Account
                </button>
                <button
                  type="button"
                  className="device-link-migration-dismiss"
                  aria-label="Dismiss device-link update notice"
                  onClick={() => setLegacyDeviceLinkNotice(false)}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
          {auth.user &&
            cloud.status === "needs-choice" &&
            page !== "settings" && (
              <div className="cloud-choice-banner" role="alert">
                <span>
                  This device and your online progress differ. Choose which copy
                  to keep before playing online.
                </span>
                <button type="button" onClick={() => navigate("settings")}>
                  Review saves
                </button>
              </div>
            )}
          {auth.user?.passwordRequired &&
            (page !== "settings" || sharedCard) && (
              <div className="auth-password-banner" role="alert">
                <span>
                  Finish Google sign-in by adding a password. Game actions and
                  online backup stay paused until you do.
                </span>
                <button type="button" onClick={() => navigate("settings")}>
                  Set password
                </button>
              </div>
            )}
          {gameSecurity &&
            ["warning", "pending", "restricted"].includes(
              gameSecurity.status,
            ) && (
              <div
                className="progress-warning game-security-warning"
                role={gameSecurity.status === "warning" ? "status" : "alert"}
                data-testid="game-security-status"
              >
                <span>{gameSecurity.message}</span>
                {(gameSecurity.status !== "warning" ||
                  isErrorReference(gameSecurity.reference)) && (
                  <small
                    className="game-security-reference"
                    data-testid="game-security-reference"
                  >
                    Reference{" "}
                    {isErrorReference(gameSecurity.reference)
                      ? gameSecurity.reference
                      : gameAuthorityErrorReference(
                          gameSecurity.status === "restricted"
                            ? "cloud-restricted"
                            : "restriction-pending",
                        )}
                  </small>
                )}
                {(gameSecurity.status === "pending" ||
                  (gameSecurity.status === "warning" &&
                    isErrorReference(gameSecurity.reference))) &&
                  auth.user &&
                  !localPlay && (
                    <button
                      type="button"
                      className="secondary-button"
                      data-testid="game-security-recheck"
                      onClick={() => void refreshGameSecurity()}
                    >
                      {gameSecurity.status === "pending"
                        ? "Check Cloud access again"
                        : "Check Cloud again"}
                    </button>
                  )}
                {gameSecurity.status === "restricted" &&
                  auth.user &&
                  !localPlay && (
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => void continueLocally()}
                    >
                      Continue locally
                    </button>
                  )}
              </div>
            )}
          {progressWarning && (
            <div className="progress-warning" role="status">
              {progressWarning}
            </div>
          )}
        </>
      )}
      <main
        aria-busy={loading}
        className={page === "roll" ? "home-main" : "content-main"}
      >
        {loading ? (
          <LoadingScreen />
        ) : playGate && gateRequested && page === "roll" ? (
          <section
            className="play-gate"
            aria-labelledby="play-gate-title"
            data-testid="play-gate"
            data-reason={playGate.reason}
          >
            <span className="play-gate-mark" aria-hidden="true">
              <InfinityMark size={44} />
            </span>
            <p className="eyebrow">YOUR NEXT ROLL</p>
            <h1 id="play-gate-title">{playGate.title}</h1>
            <p className="play-gate-detail">{playGate.detail}</p>
            <p className="play-gate-message">{playGate.message}</p>
            <div className="play-gate-actions">
              {playGate.reason !== "checking" && (
                <button
                  type="button"
                  className="primary-button"
                  onClick={openAuth}
                  data-testid="play-gate-signin"
                >
                  <LogIn size={15} aria-hidden="true" /> Sign in or create an
                  account
                </button>
              )}
              {playGate.reason === "sign-in-unavailable" && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => void continueLocally()}
                >
                  Continue locally
                </button>
              )}
              {["sign-in-unavailable", "local-profile-required"].includes(
                playGate.reason,
              ) && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => navigate("profile")}
                >
                  Choose a local profile
                </button>
              )}
              {playGate.reason !== "checking" && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setGateRequested(false)}
                >
                  Keep browsing
                </button>
              )}
            </div>
            <p className="play-gate-note">
              Any progress already on this device stays safe.
            </p>
          </section>
        ) : (
          <Suspense
            fallback={
              <div className="page-loading" role="status" aria-live="polite">
                <LoadingEmblem />
                <span className="sr-only">Loading</span>
              </div>
            }
          >
            <div
              className="roll-view"
              hidden={page !== "roll"}
              style={
                page !== "roll" ? { display: "none" } : { display: "contents" }
              }
            >
              <RollExperience
                key={epoch}
                {...{ openBadge, notify, session }}
                cloudSaved={cloudSaved}
                onShareDiscord={
                  auth.user && !auth.user.passwordRequired
                    ? async (shared) => {
                        const idToken = await firebaseAuth?.currentUser
                          ?.getIdToken()
                          .catch(() => null);
                        const outcome = await shareRollToDiscord({
                          idToken,
                          username: session.profile?.username || "Player",
                          discordHandle: session.profile?.discordHandle || "",
                          showDiscordBadge: Boolean(
                            session.profile?.showDiscordBadge,
                          ),
                          number: Number(shared?.number ?? 0),
                          tier: shared?.tier || "common",
                          totalEP: shared?.totalEP ?? 0,
                          badges: shared?.badges ?? [],
                          rolledAt: gameNow(),
                          allowClipboardFallback: true,
                        });
                        if (outcome.mode === "webhook") {
                          notify({
                            kind: "done",
                            title: "Shared to Discord",
                            text: "Your roll was posted to the Discord highlights feed.",
                          });
                        } else if (outcome.mode === "rate-limited") {
                          notify({
                            kind: "warning",
                            text:
                              outcome.error ||
                              "Wait a moment before sharing another roll to Discord.",
                          });
                        } else if (outcome.ok && outcome.mode === "copied") {
                          notify({
                            kind: "info",
                            title: "Copied for Discord",
                            text: "Discord text copied to your clipboard.",
                          });
                        } else {
                          notify({
                            kind: "error",
                            text: "Could not share this roll to Discord right now.",
                          });
                        }
                        return outcome;
                      }
                    : null
                }
                active={
                  playAccess.allowed &&
                  (isAuthReadyForCloud(auth) || localSessionAvailable) &&
                  (cloud.ready || localSessionAvailable) &&
                  page === "roll" &&
                  !modal &&
                  !offlineState.busy &&
                  !session.offline?.batch
                }
                theme={appliedTheme}
                navigate={navigate}
                onComplete={completeRoll}
                onDraw={() => dispatch({ type: "draw" })}
                onRefreshAccess={refreshGameSecurity}
                onPlayLocally={continueLocally}
                openSignup={openAuth}
                rollGated={Boolean(playGate)}
                rollGateReason={playGate?.reason ?? ""}
                onRequestAccount={() => setGateRequested(true)}
                aura={session.equipped}
                arrivalPet={arrivalPet}
              >
                <button
                  className="discover-link"
                  onClick={() => navigate("badges")}
                >
                  <span className="mini-badges" aria-hidden="true">
                    <RollMark size={16} />
                    <BadgeMark size={16} />
                    <CompanionMark size={16} />
                    <SkillMark size={16} />
                  </span>
                  <span>
                    Every number has a story.{" "}
                    <strong>Discover the badges</strong>
                  </span>
                  <ChevronRight size={14} />
                </button>
              </RollExperience>
            </div>
            {page === "history" && (
              <ActivityFeed
                key={epoch}
                progress={session}
                cloudUser={!!auth.user}
                getIdToken={() =>
                  firebaseAuth?.currentUser?.getIdToken() ??
                  Promise.resolve(null)
                }
                navigate={navigate}
                openSignup={openAuth}
                openBadge={openBadge}
                notify={notify}
                onAction={dispatch}
              />
            )}
            {page === "settings" && (
              <>
                <button
                  className="back-link"
                  onClick={() =>
                    settingsSubpage ? navigate("settings") : navigate("roll")
                  }
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  {settingsSubpage ? "Back to Settings" : "Back to rolling"}
                </button>
                <div className="page-heading">
                  <div className="page-icon">
                    <SlidersHorizontal size={25} />
                  </div>
                  <div>
                    <h1>
                      {settingsSubpage === "save-recovery"
                        ? "Restore save"
                        : settingsSubpage === "cloud-account"
                          ? "Cloud Account"
                          : "Settings"}
                    </h1>
                    <p>
                      {settingsSubpage === "save-recovery"
                        ? "Choose an earlier saved copy for this device."
                        : settingsSubpage === "cloud-account"
                          ? "Sign-in, online backup and account security."
                          : "Alerts, presentation and gameplay conveniences."}
                    </p>
                  </div>
                </div>
                {settingsSubpage === "save-recovery" ? (
                  <SaveRecovery vault={vault} notify={notify} />
                ) : (
                  <>
                    {settingsSubpage === "cloud-account" ? (
                      <CloudAccount
                        auth={auth}
                        cloud={cloud}
                        profile={session.profile}
                        localPlay={localPlay}
                        twoFactor={twoFactor}
                        onContinueLocal={continueLocally}
                        onAction={dispatch}
                        onRetryCloud={retryCloudLoad}
                        onResolveCloudConflict={resolveCloudConflict}
                      />
                    ) : (
                      <Settings
                        notify={notify}
                        progress={session}
                        onAction={dispatch}
                        onOpenRecovery={openSaveRecovery}
                        navigate={navigate}
                        vault={vault}
                        appUpdate={appUpdate}
                        onStartUpdate={startAppUpdate}
                        onStopUpdate={stopAppUpdate}
                        onOpenAccount={openAuth}
                      />
                    )}
                  </>
                )}
              </>
            )}
            {page === "about" && (
              <>
                <button className="back-link" onClick={() => navigate("roll")}>
                  <ArrowLeft size={14} /> Back to rolling
                </button>
                <div className="page-heading">
                  <div className="page-icon">
                    <CircleHelp size={25} />
                  </div>
                  <div>
                    <h1>How to play</h1>
                    <p>What the game is, and what it never does.</p>
                  </div>
                </div>
                <About navigate={navigate} progress={session} />
              </>
            )}
            {(page === "privacy" || page === "tos") && (
              <LegalPage page={page} navigate={navigate} />
            )}
            {page === "changelog" && (
              <div className="changelog-shell">
                <button className="back-link" onClick={() => navigate("roll")}>
                  <ArrowLeft size={14} /> Back to rolling
                </button>
                <div className="page-heading">
                  <div className="page-icon">
                    <ScrollText size={25} />
                  </div>
                  <div>
                    <h1>Changelog</h1>
                    <p>What changed, and when.</p>
                  </div>
                </div>
                <Changelog
                  onSeen={() => setSeenVersion(LATEST_VERSION)}
                  onBadge={(badge) => openBadge(badge, { fromRoll: false })}
                />
              </div>
            )}
            {page === "profile" && (
              <>
                <button className="back-link" onClick={() => navigate("roll")}>
                  <ArrowLeft size={14} /> Back to rolling
                </button>
                <div className="page-heading">
                  <div
                    className={`page-icon ${session.profile?.avatar && !sharedCard && !viewingOtherProfile ? "has-logo" : ""}`}
                  >
                    {session.profile?.avatar &&
                    !sharedCard &&
                    !viewingOtherProfile ? (
                      <AvatarMark
                        avatar={session.profile.avatar}
                        size={46}
                        label={`${session.profile.username} logo`}
                      />
                    ) : (
                      <UserRound size={25} />
                    )}
                  </div>
                  <div>
                    <h1>Profile</h1>
                    <p>
                      {sharedCard
                        ? "A record someone shared with you."
                        : viewingOtherProfile
                          ? `Viewing ${profileName}'s public profile.`
                          : auth.user
                            ? "Your game profile and progress on this device."
                            : session.profile
                              ? "Your profile, saved on this device."
                              : localPlay
                                ? "Choose your local profile name to continue."
                                : "Choose how you want to play."}
                    </p>
                  </div>
                </div>
                <div className="profile-page">
                  {sharedCard ? (
                    <SharedProfile
                      card={sharedCard}
                      onContinue={() => navigate("roll")}
                      onOwnProfile={
                        session.profile ? () => navigate("profile") : null
                      }
                    />
                  ) : viewingOtherProfile ? (
                    <CloudProfile
                      username={profileName}
                      onContinue={() => navigate("roll")}
                      onOwnProfile={
                        session.profile ? () => navigate("profile") : null
                      }
                    />
                  ) : (
                    <>
                      {auth.ready &&
                        !auth.user &&
                        !session.profile &&
                        !localPlay && (
                          <section
                            className="panel"
                            aria-label="Choose where to save"
                          >
                            <h2>Play on this device</h2>
                            <p>
                              Keep your progress locally, or open Cloud Account
                              for an online backup.
                            </p>
                            <button
                              className="secondary-button"
                              onClick={() => void continueLocally()}
                            >
                              Continue locally
                            </button>
                          </section>
                        )}
                      {(!cloudAccountRequired ||
                        session.profile ||
                        (localPlay && !auth.user)) &&
                        !auth.user?.passwordRequired && (
                          <LocalProfile
                            key={epoch}
                            profile={session.profile}
                            progress={session}
                            onAction={dispatch}
                            getIdToken={() =>
                              firebaseAuth?.currentUser?.getIdToken() ??
                              Promise.resolve(null)
                            }
                            onContinue={() => navigate("roll")}
                            onOpenCloudAccount={openAuth}
                            onProfileDeleted={() => {
                              setProfileName("");
                              history.replaceState(
                                history.state,
                                "",
                                pathForProfile(""),
                              );
                            }}
                            cloudAccount={auth.user}
                            preserveGuestProgress={localPlay}
                            canContinue={
                              playAccess.allowed &&
                              (cloud.ready ||
                                maintenanceActive ||
                                localSessionAvailable)
                            }
                            canEdit={
                              playAccess.allowed &&
                              (cloud.ready ||
                                maintenanceActive ||
                                localSessionAvailable)
                            }
                            onlinePaused={maintenanceActive}
                            profileLinkAvailable={cloud.publicProfileAvailable}
                            publicProfileEnabled={cloud.publicProfileEnabled}
                            cloudProfileIdentity={cloud.profileIdentity}
                            onSetPublicProfile={setPublicProfileVisibility}
                          />
                        )}
                      {(auth.user?.passwordRequired || !auth.user) && (
                        <section className="panel cloud-account-pointer">
                          <h2>Cloud Account</h2>
                          <p>
                            {auth.user?.passwordRequired
                              ? "Finish setting up your Cloud Account to resume online backup."
                              : "Sign in or create your Cloud Account to back up this progress online."}
                          </p>
                          <button
                            type="button"
                            className="primary-button"
                            onClick={openAuth}
                          >
                            Open Cloud Account
                          </button>
                        </section>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
            {page === "rebirth" && rebirthVisible && (
              <>
                <button className="back-link" onClick={() => navigate("roll")}>
                  <ArrowLeft size={14} /> Back to rolling
                </button>
                <div className="page-heading">
                  <div className="page-icon">
                    <Sparkles size={25} />
                  </div>
                  <div>
                    <h1>Rebirth</h1>
                    <p>
                      Start the run over; your account and aura collection stay.
                    </p>
                  </div>
                </div>
                <Rebirth
                  key={epoch}
                  progress={session}
                  onAction={dispatch}
                  onDone={(message, meta) => {
                    navigate("roll");
                    notify({
                      kind: "milestone",
                      title: "Rebirth complete",
                      text: message ?? "The new cycle has started.",
                    });
                    if (meta?.rollback) setUltraCeremony("rollback");
                    else if (meta?.ultra) setUltraCeremony("prestige");
                    else setRebirthRing(true);
                  }}
                />
              </>
            )}
            {page === "pass" && (
              <ErrorBoundary>
                <button className="back-link" onClick={() => navigate("roll")}>
                  <ArrowLeft size={14} /> Back to rolling
                </button>
                <div className="page-heading">
                  <div className="page-icon">
                    <Ticket size={25} />
                  </div>
                  <div>
                    <h1>Battle Pass</h1>
                    <p>30 levels with an optional premium track, paid in EP.</p>
                  </div>
                </div>
                {passSwitchPending && (
                  <div className="pass-season-status" role="status">
                    <span
                      className="pass-season-status-icon"
                      aria-hidden="true"
                    >
                      <Ticket size={16} />
                    </span>
                    <p>
                      <strong>The Pass is taking a moment to refresh.</strong>
                      Your progress is safe; rewards will appear here shortly.
                    </p>
                  </div>
                )}
                <BattlePass
                  key={epoch}
                  progress={session}
                  cloudUser={!!auth.user}
                  now={liveTaskNow}
                  onAction={dispatch}
                  notify={notify}
                  openSignup={openAuth}
                  navigate={navigate}
                />
              </ErrorBoundary>
            )}
            {page === "tasks" && (
              <ErrorBoundary>
                <button className="back-link" onClick={() => navigate("roll")}>
                  <ArrowLeft size={14} /> Back to rolling
                </button>
                <div className="page-heading">
                  <div className="page-icon">
                    <ListChecks size={25} />
                  </div>
                  <div>
                    <h1>Tasks</h1>
                    <p>
                      Daily and weekly tasks pay EP; online rolls and pass
                      missions earn BPEP during the season.
                    </p>
                  </div>
                </div>
                <Tasks
                  key={epoch}
                  progress={session}
                  cloudUser={!!auth.user}
                  now={liveTaskNow}
                  onAction={dispatch}
                  notify={notify}
                  openSignup={openAuth}
                  navigate={navigate}
                  canRoll={
                    playAccess.allowed &&
                    (isAuthReadyForCloud(auth) || localSessionAvailable) &&
                    (cloud.ready || localSessionAvailable) &&
                    !modal &&
                    !offlineState.busy &&
                    !session.offline?.batch
                  }
                />
              </ErrorBoundary>
            )}
            {page === "shop" && (
              <Shop
                key={`${epoch}:${shopSection}:${shopFamily}`}
                progress={session}
                cloudUser={!!auth.user}
                section={shopSection}
                family={shopFamily}
                onOpenShelf={openShelf}
                onOpenFamily={openFamily}
                focusProduct={shopFocus}
                onAction={dispatch}
                openSignup={() =>
                  session.profile ? openAuth() : navigate("profile")
                }
                onOpenChest={handleOpenChest}
                openingChestId={openingChestId}
                navigate={navigate}
                notify={notify}
                pickingGoal={pickingGoal}
                onPickingGoal={setPickingGoal}
              />
            )}
            {page === "badges" && (
              <ErrorBoundary>
                <button className="back-link" onClick={() => navigate("roll")}>
                  <ArrowLeft size={14} /> Back to rolling
                </button>
                <div className="page-heading">
                  <div className="page-icon">
                    <Medal size={25} />
                  </div>
                  <div>
                    <h1>The badge collection</h1>
                    <p>Discover badges by rolling numbers.</p>
                  </div>
                </div>
                <div className="catalogue-intro">
                  <span>
                    <strong>
                      {discoveredBadges.length} / {badges.length}
                    </strong>{" "}
                    badges discovered
                  </span>
                  <span>
                    {badgeGroups.length} sets{" "}
                    <span className="dot-separator">·</span> 6 rarities
                  </span>
                </div>
                <div className="collection-progress">
                  <progress
                    className="collection-progress-bar"
                    aria-label="Badge collection progress"
                    aria-valuetext={`${discoveredBadges.length} of ${badges.length} badges discovered`}
                    value={discoveredBadges.length}
                    max={badges.length}
                  />
                  <span className="collection-progress-label">
                    {discoveredBadges.length === badges.length
                      ? "Collection complete"
                      : `${((discoveredBadges.length / badges.length) * 100).toFixed(1)}% complete`}
                  </span>
                </div>
                {!!session.rebirths && (
                  <p className="rebirth-count">
                    Rebirths: {session.rebirths.toLocaleString("en-US")}
                  </p>
                )}
                <div className="filters">
                  <label className="search-field">
                    <Search size={17} />
                    <input
                      aria-label="Search badges"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search badges or sets…"
                    />
                    {search && (
                      <button
                        aria-label="Clear search"
                        onClick={() => setSearch("")}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </label>
                  <select
                    aria-label="Filter by set"
                    value={group}
                    onChange={(e) => setGroup(e.target.value)}
                  >
                    {["All sets", ...discoveredGroups].map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort badges"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    {["Default", "A–Z", "Rarest first"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="rarity-filters">
                  {["All rarities", ...rarities].map((r) => (
                    <button
                      key={r}
                      className={`${rarity === r ? "active" : ""} ${r.toLowerCase()}`}
                      onClick={() => setRarity(r)}
                    >
                      {r !== "All rarities" && <span className="rarity-dot" />}
                      {r}
                    </button>
                  ))}
                </div>
                <div className="results-heading">
                  <span>{filteredBadges.length} badges</span>
                  {(search ||
                    rarity !== "All rarities" ||
                    group !== "All sets") && (
                    <button
                      onClick={() => {
                        setSearch("");
                        setRarity("All rarities");
                        setGroup("All sets");
                      }}
                    >
                      Reset filters
                    </button>
                  )}
                  <span>Click a badge to take a closer look</span>
                </div>
                <div className="badge-grid">
                  {filteredBadges.map((b) => (
                    <button
                      className={`badge-card ${b.rarity.toLowerCase()}`}
                      key={b.name}
                      onClick={() => openBadge(b)}
                    >
                      <div className="badge-card-top">
                        <span className="badge-emoji">
                          <Emoji text={b.emoji} />
                        </span>
                        <ArrowUpRight size={15} />
                      </div>
                      <h2>{b.name}</h2>
                      <p>{b.groups[0]}</p>
                      <span className="rarity-label">
                        <span className="rarity-dot" />
                        {b.rarity}
                      </span>
                    </button>
                  ))}
                </div>
                {!filteredBadges.length && (
                  <div className="empty-state">
                    <Search size={30} />
                    <h2>
                      {discoveredBadges.length
                        ? "No badges found"
                        : "No badges discovered yet"}
                    </h2>
                    <p>
                      {discoveredBadges.length
                        ? "Try a different name, rarity, or badge set."
                        : "Complete a roll to discover your first badges. Undiscovered badges stay hidden."}
                    </p>
                    <button
                      className="secondary-button"
                      onClick={() => {
                        if (!discoveredBadges.length) {
                          navigate("roll");
                          return;
                        }
                        setSearch("");
                        setRarity("All rarities");
                        setGroup("All sets");
                      }}
                    >
                      {discoveredBadges.length
                        ? "Clear filters"
                        : "Start rolling"}
                    </button>
                  </div>
                )}
                <p className="source-note">
                  Original badge references from{" "}
                  <a
                    href="https://rng.cubityfir.st/badges"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    RNGdle Tools <ArrowUpRight size={12} />
                  </a>
                  . Includes {infiniteBadges.length} Infinite-exclusive badges.
                  Only your discovered badges are shown.{" "}
                  {auth.user
                    ? "Your collection is backed up online."
                    : session.profile
                      ? "Your collection is saved on this device."
                      : discoveredBadges.length > 0
                        ? "Guest collection is temporary. Name a local profile to keep it."
                        : null}
                </p>
              </ErrorBoundary>
            )}
          </Suspense>
        )}
      </main>
      <footer>
        <span>
          RNGdle <span className="footer-infinity">∞</span> Infinite
        </span>
        <span className="footer-center">
          Just a number. A whole lot of possibility.
        </span>
        <div>
          <a
            href="https://discord.gg/sY5N9GAkqZ"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-discord"
            aria-label="Join the Discord community"
          >
            Discord
          </a>
          <a
            href="https://www.rngdle.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-real-game"
          >
            Real game <ArrowUpRight size={12} />
          </a>
          <button onClick={() => navigate("changelog")}>Changelog</button>
          <button onClick={() => navigate("settings")}>Settings</button>
          <button onClick={() => navigate("about")}>How to play</button>
        </div>
      </footer>
      {!loading && (
        <>
          {page === "roll" && <InstallApp notify={notify} />}
          <MobileTabBar
            page={page}
            rebirthVisible={rebirthVisible}
            rebirthReady={rebirthReadyNow}
            tasksReady={tasksReady}
            passReady={passReady}
            historyLow={historySize >= HISTORY_WARNING}
            navigate={navigate}
          />
          <FreshStartDialog
            progress={session}
            open={freshStartOpen}
            onClose={closeFreshStart}
            onAutoOpen={openFreshStart}
            onAction={dispatch}
            notify={notify}
            paused={!!modal}
          />
          {modal && (
            <div
              className="modal-overlay"
              onClick={(e) => {
                if (e.target === e.currentTarget) setModal(null);
              }}
            >
              <section
                className="modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
                ref={modalRef}
              >
                <button
                  className="modal-close icon-button"
                  aria-label="Close dialog"
                  onClick={() => setModal(null)}
                >
                  <X size={20} />
                </button>
                {modal === "badge" && selectedBadge && (
                  <>
                    <div
                      className={`large-badge ${selectedBadge.rarity.toLowerCase()}`}
                    >
                      <Emoji text={selectedBadge.emoji} />
                    </div>
                    <p
                      className={`rarity-label centered ${selectedBadge.rarity.toLowerCase()}`}
                    >
                      <span className="rarity-dot" />
                      {selectedBadge.rarity}
                    </p>
                    <h2 id="modal-title">{selectedBadge.name}</h2>
                    <p>
                      {selectedBadge.description ||
                        "A little detail that makes a number extraordinary."}
                    </p>
                    <div className="badge-details">
                      <div>
                        <span>Badge set</span>
                        <strong>{selectedBadge.groups.join(" · ")}</strong>
                      </div>
                      <div>
                        <span>Rarity</span>
                        <strong>{selectedBadge.rarity}</strong>
                      </div>
                      <div>
                        <span>EP value</span>
                        <strong>
                          {selectedBadge.ep?.toLocaleString("en-US") ?? "—"} EP
                        </strong>
                      </div>
                      <div>
                        <span>Chance per roll</span>
                        <strong
                          title={
                            selectedBadge.matchingNumbers != null
                              ? `${selectedBadge.matchingNumbers.toLocaleString("en-US")} of ${POPULATION.toLocaleString("en-US")} possible numbers earn this badge, including superseded badges.`
                              : undefined
                          }
                        >
                          {selectedBadge.matchingNumbers != null
                            ? chanceLabels(selectedBadge.matchingNumbers)
                                .percent
                            : "—"}
                          {selectedBadge.matchingNumbers != null && (
                            <small className="chance-frequency">
                              {
                                chanceLabels(selectedBadge.matchingNumbers)
                                  .frequency
                              }
                            </small>
                          )}
                        </strong>
                      </div>
                      <div>
                        <span>Collection status</span>
                        <strong>
                          {session.discovered.includes(
                            selectedBadge.canonicalId,
                          )
                            ? "Discovered"
                            : !selectedBadge.fromRoll
                              ? "Not discovered yet"
                              : session.rebirths
                                ? "Not yet rediscovered"
                                : "Earned in this roll"}
                        </strong>
                      </div>
                    </div>
                    {selectedBadge.matchingNumbers != null && (
                      <p className="chance-outcomes">
                        {chanceLabels(selectedBadge.matchingNumbers).outcomes}{" "}
                        earn this badge, including superseded badges.
                      </p>
                    )}
                    <p className="detail-note">
                      Only the highest-EP badge in a family scores. Other family
                      badges are still earned, but add 0 EP. Each roll is
                      independent; “1 in” is not a guarantee or a pity counter.
                    </p>
                  </>
                )}
              </section>
            </div>
          )}
          <OfflineRewards
            progress={session}
            status={offlineState}
            onDismiss={() => dispatch({ type: "offline-dismiss" })}
            onHistory={() => navigate("history")}
            mode={settings.offlineSummary}
          />
          <Toasts items={toasts} onDismiss={dismissToast} />

          {ultraCeremony && (
            <div className="ultra-ceremony" aria-hidden="true">
              <span className="ultra-ceremony-rays" />
              <span className="ultra-ceremony-mark">
                <InfinityMark size={64} />
              </span>
              <strong className="ultra-ceremony-title">
                {ultraCeremony === "rollback"
                  ? "ROLLBACK"
                  : `PRESTIGE ${session.ultraRebirths}`}
              </strong>
              <span className="ultra-ceremony-sub">
                {ultraCeremony === "rollback"
                  ? "the last stage — the run starts again, the account never does"
                  : "the run starts again — the account never does"}
              </span>
              <span className="ultra-ceremony-confetti">
                {Array.from({ length: 12 }, (_, index) => (
                  <i key={index} />
                ))}
              </span>
            </div>
          )}

          {rebirthRing && (
            <div className="rebirth-ceremony" aria-hidden="true">
              <span className="rebirth-ceremony-flash" />
              <span className="rebirth-ceremony-rays" />
              <span className="rebirth-ceremony-shock" />
              <span className="rebirth-ceremony-circle" />
              <strong className="rebirth-ceremony-title">
                REBIRTH {session.rebirths}
              </strong>
              <span className="rebirth-ceremony-sub">a new cycle begins</span>
              <span className="rebirth-ceremony-confetti">
                {Array.from({ length: 12 }, (_, index) => (
                  <i key={index} />
                ))}
              </span>
            </div>
          )}
        </>
      )}
    </>
  );
}

const updateSaveRecovery = recoverSaveAfterUpdate();

const vaultRecovery = updateSaveRecovery?.recovered
  ? { restored: false }
  : restoreVaultIfNeeded();

try {
  window.addEventListener("error", (e) => {
    console.error("[RNGdle] window error:", e.message, e.error);
  });
  window.addEventListener("unhandledrejection", (e) => {
    console.error("[RNGdle] unhandled rejection:", e.reason);
  });
} catch {}

const rootEl = document.getElementById("root");
if (!rootEl) {
  console.error("[RNGdle] #root not found - blank page prevented");
} else {
  const mountApp = () => {
    createRoot(rootEl).render(
      <ErrorBoundary>
        <SettingsProvider>
          <App />
        </SettingsProvider>
      </ErrorBoundary>,
    );
  };
  if (import.meta.env?.DEV && import.meta.env?.MODE !== "test") {
    import("./preview-seed.js")
      .then((module) => module.applyPreviewAccountResources())
      .catch((error) => {
        console.warn("[preview-seed] failed to load preview seeder", error);
      })
      .finally(mountApp);
  } else {
    mountApp();
  }
}
