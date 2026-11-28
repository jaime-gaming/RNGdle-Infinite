// RNGmas 2026: winter event — advent calendar, village map, weekly chapters.
// REMOVE-RNGMAS: delete this file (and src/rngmas.js, src/rngmas.css,
// src/rngmas-auras.css, src/components/RngmasDecor.jsx, src/components/WinterMotif.jsx,
// src/components/WinterCountdown.jsx, src/components/WinterFestival.jsx,
// src/components/WinterTasks.jsx, src/winter-festival.js, src/winter-rotation.js,
// src/use-rngmas.js) when the RNGmas/Christmas event ends.
import WinterEventHeader from "./WinterEventHeader.jsx";
import WinterEventGuide from "./WinterEventGuide.jsx";
import WinterCountdown from "./WinterCountdown.jsx";
import PetIcon from "./PetIcon.jsx";
import WinterFestival from "./WinterFestival.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Coins,
  Clock3,
  Gift,
  Hammer,
  Lock,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Star,
  X,
  Zap,
} from "lucide-react";
import {
  ACTIVE_WINTER_MARKET,
  winterChapterCount,
  SNOWCOIN_EXCHANGE_EP,
  SNOWCOIN_EXCHANGE_CAP,
  ADVENT_DAYS,
  ADVENT_DOORS,
  ADVENT_FINALE,
  GOLEM_SMASH_COST,
  RNGMAS_COSMETICS_BY_ID,
  RNGMAS_TEMPORARY_THEMES,
  RNGMAS_WEEKS,
  RNGMAS_DAY_MS,
  RNGMAS_START,
  adventClaimableDays,
  adventDoorAt,
  adventFinaleAt,
  adventRewardFor,
  rngmasDateLabel,
  rngmasRangeLabel,
} from "../rngmas.js";
import { passBoostById } from "../battle-pass.js";
import { formatEP } from "../roll-data.js";
import { waitText } from "../tasks.js";
import { useModalDialog } from "../use-modal-dialog.js";
import { useRngmasStatus } from "../use-rngmas.js";
import { WINTER_GATHERINGS, winterFestivalCount } from "../winter-festival.js";
import { WINTER_ROTATIONS, winterSchedule } from "../winter-rotation.js";
import NumberBox from "./NumberBox";
import WinterMotif from "./WinterMotif.jsx";
import "../rngmas.css";
import "../winter-missions.css";

function whenLine(status) {
  if (status.active)
    return `Activo ahora · termina en ${waitText(status.endsInMs)} (UTC)`;
  return `${rngmasDateLabel(status.start, {
    year: "numeric",
  })} · empieza en ${waitText(status.startsInMs)} (UTC)`;
}

export function RngmasEventNotice({ progress, onOpenShelf, navigate }) {
  const status = useRngmasStatus();
  const [open, setOpen] = useState(false);
  const dialog = useModalDialog(open);
  const record = progress?.rngmas ?? null;
  const opened = record?.claimed?.length ?? 0;
  const defeated = Object.values(record?.golems ?? {}).filter(
    (entry) => entry.defeated,
  ).length;
  const finale = record?.finale === true;
  if (!status.shown) return null;
  return (
    <>
      <button
        type="button"
        className={`rngmas-flag winter-event ${status.active ? "is-live" : "is-soon"}`}
        data-testid="rngmas-event-button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <span className="rngmas-flag-art" aria-hidden="true">
          <Gift size={24} />
          <i>2026</i>
        </span>
        <span className="rngmas-flag-tag">
          <Snowflake size={13} aria-hidden="true" />
          Evento
        </span>
        <span className="rngmas-flag-copy">
          <strong>RNGmas 2026</strong>
          <small>
            {status.active
              ? `${opened} / ${ADVENT_DAYS} puertas · ${defeated} / ${RNGMAS_WEEKS.length} capítulos`
              : `Calendario de adviento, actividades semanales y tema invernal · ${whenLine(status)}`}
          </small>
        </span>
        <span className="rngmas-flag-when" aria-hidden="true">
          <Clock3 size={13} />
          <WinterCountdown
            until={status.active ? status.end : status.start}
            label={status.active ? "Termina en" : "Empieza en"}
          />
        </span>
      </button>
      <dialog
        className="rngmas-dialog winter-event"
        ref={dialog}
        aria-labelledby="rngmas-dialog-title"
        aria-describedby="rngmas-dialog-when"
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        data-testid="rngmas-event-dialog"
      >
        <button
          type="button"
          className="rngmas-dialog-close icon-button"
          aria-label="Cerrar la explicación del evento"
          onClick={() => setOpen(false)}
        >
          <X size={18} />
        </button>
        <WinterEventHeader status={status} titleId="rngmas-dialog-title" />
        <p className="rngmas-when" id="rngmas-dialog-when">
          {rngmasRangeLabel()} ·{" "}
          {status.active ? "activo ahora" : "empieza pronto"} · todos los
          tiempos en UTC
        </p>

        <WinterEventGuide status={status} />
        <section className="rngmas-block">
          <h3>
            <CalendarDays size={14} aria-hidden="true" /> Calendario de adviento
          </h3>
          <p>
            Se abre una puerta nueva cada día desde el 1 de diciembre. Réclamala
            antes de la medianoche UTC o se pierde para siempre. La última
            puerta tiene el aura Gingerbread, y el 25 de diciembre se abre la
            estrella de RNGmas.
          </p>
        </section>

        <section className="rngmas-block">
          <h3>
            <ShoppingBag size={14} aria-hidden="true" /> La ruta invernal
          </h3>
          <p>
            Cada capítulo tiene una actividad diferente: el mercado navideño, el
            intercambio de Snowcoins, Golem Smash, el taller de regalos y la
            cuenta de regresión de Año Nuevo. Completa y reclama cada actividad
            durante su semana para conseguir un aura permanente, Snowcoins y un
            paquete de mejoras distinto.
          </p>
          <p className="rngmas-note">
            Del 1 al 8 de diciembre, prepara un golpe para{" "}
            {formatEP(GOLEM_SMASH_COST)} EP, luego lanza normalmente. El número
            que saques es el daño. Sin multiplicadores críticos. Los golpes
            preparados sobreviven a recargas.
          </p>
        </section>

        <section className="rngmas-block">
          <h3>
            <Sparkles size={14} aria-hidden="true" /> El aspecto invernal
          </h3>
          <p>
            Del 1 de diciembre al 2 de enero UTC, el menú de Apariencia ofrece{" "}
            {RNGMAS_TEMPORARY_THEMES.map((entry) => entry.label).join(" y ")},
            con nieve cayendo por los bordes de la página. Se retira del menú al
            terminar la temporada y vuelve al tema oscuro habitual.
          </p>
        </section>

        <section className="rngmas-block">
          <h3>
            <Star size={14} aria-hidden="true" /> Actividades semanales
          </h3>
          <ul className="rngmas-week-list">
            {RNGMAS_WEEKS.map((week) => {
              const aura = RNGMAS_COSMETICS_BY_ID.get(week.reward);
              return (
                <li key={week.id}>
                  <span
                    className="aura-swatch"
                    aria-hidden="true"
                    style={{
                      "--swatch-a": aura.swatch[0],
                      "--swatch-b": aura.swatch[1],
                    }}
                  />
                  <span>
                    <strong>{week.name}</strong>
                    <small>
                      {rngmasDateLabel(week.start)} –{" "}
                      {rngmasDateLabel(week.end)}
                    </small>
                  </span>
                  <em>{aura.name}</em>
                </li>
              );
            })}
          </ul>
        </section>

        <p className="rngmas-fine">
          El evento combina misiones, mini-eventos, un calendario y cosméticos.
          Nunca toca el sorteo, las tablas de puntuación, los valores de
          insignias ni los enfriamientos. Cada aura que ganes es permanente, así
          que una reencarnación, un prestigio, un Rollback o un reinicio nunca
          podrán quitártela.
        </p>
        <div className="rngmas-dialog-actions">
          {onOpenShelf && (
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                setOpen(false);
                onOpenShelf("rngmas");
              }}
            >
              <CalendarDays size={15} /> Abrir RNGmas
            </button>
          )}
          {navigate && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setOpen(false);
                navigate("shop");
              }}
            >
              Volver a la tienda
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}

function doorRewardLabel(door) {
  const reward = adventRewardFor(door.day);
  if (!reward) return "??";
  if (reward.ep) return formatEP(reward.ep);
  return reward.item?.name ?? "Aura";
}

const CONFETTI_COLORS = [
  "#15803d",
  "#991b1b",
  "#d97706",
  "#fbbf24",
  "#7dd3fc",
  "#c084fc",
];

function villageEventState(festival, event, now) {
  const count = winterFestivalCount(festival, event);
  const claimed = event.start
    ? Boolean(festival.live?.[event.id]?.claimed)
    : Boolean(festival.claimed?.includes(event.id));
  const open = now >= event.start && now < event.end;
  return { count, claimed, open };
}

function ClaimConfetti({ active, onEnd }) {
  if (!active) return null;
  const [pieces, setPieces] = useState(
    Array.from({ length: 44 }, (_, index) => index),
  );
  useEffect(() => {
    const timer = setTimeout(() => {
      setPieces([]);
      onEnd?.();
    }, 1700);
    return () => clearTimeout(timer);
  }, [onEnd]);
  const prefersReduced =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || pieces.length === 0) return null;
  return (
    <div className="rngmas-confetti" aria-hidden="true">
      {pieces.map((index) => {
        const side = index % 2 === 0 ? -1 : 1;
        return (
          <span
            key={index}
            className="rngmas-confetti-piece"
            style={{
              left: `${50 + side * (14 + (index % 6) * 10)}vw`,
              background: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
              "--dx": `${side * (22 + (index % 9) * 14)}vw`,
              "--dy": `${-30 - (index % 11) * 18}vh`,
              "--r": `${((index % 13) - 6) * 60}deg`,
              "--s": `${0.6 + (index % 5) * 0.15}`,
              delay: `${index * 10}ms`,
            }}
          />
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Snow ambience                                                     */
/* ------------------------------------------------------------------ */

const SNOW_COLORS = ["#ffffff", "#e2e8f0", "#cbd5e1"];

function RngmasSnow({ count = 26 }) {
  const [flakes] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 12,
      duration: 10 + Math.random() * 10,
      size: 3 + Math.random() * 6,
      color: SNOW_COLORS[Math.floor(Math.random() * SNOW_COLORS.length)],
    })),
  );
  const prefersReduced =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return null;
  return (
    <div className="rngmas-snow" aria-hidden="true">
      {flakes.map((flake) => (
        <div
          key={flake.id}
          className="rngmas-snow-flake"
          style={{
            left: `${flake.left}vw`,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            background: flake.color,
            "--dx": `${(Math.random() - 0.5) * 60}vw`,
            "animation-delay": `${flake.delay}s`,
            "animation-duration": `${flake.duration}s`,
            opacity: Math.random() * 0.6 + 0.2,
          }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Unlock toast                                                      */
/* ------------------------------------------------------------------ */

function UnlockToast({ active, title, subtitle, onEnd }) {
  if (!active) return null;
  const [showing, setShowing] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowing(false);
      setTimeout(() => onEnd?.(), 400);
    }, 3000);
    return () => clearTimeout(timer);
  }, [onEnd]);
  if (!showing) return null;
  return (
    <div
      className="rngmas-unlock-toast"
      role="status"
      aria-label="Desbloqueado"
    >
      <span className="rngmas-unlock-toast-icon" aria-hidden="true">
        ★
      </span>
      <div className="rngmas-unlock-toast-copy">
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Village now / live activity                                       */
/* ------------------------------------------------------------------ */

export function VillageNow({
  progress,
  status,
  onAction,
  pending,
  onCelebrate,
}) {
  const festival = progress.rngmas.festival;
  const now = status.now;
  const events = [...WINTER_GATHERINGS, ...WINTER_ROTATIONS];
  const schedule = winterSchedule(events, now);
  const current = schedule.active[0];
  const upcoming = schedule.upcoming[0];
  if (!current && !upcoming) return null;

  const currentState = current
    ? villageEventState(festival, current, now)
    : null;
  const ready = Boolean(
    currentState &&
    currentState.open &&
    currentState.count >= current.goal &&
    !currentState.claimed,
  );
  const claimableNow = ready && !pending;

  const upcomingLabel = upcoming
    ? `Próxima: ${upcoming.name} · ${rngmasDateLabel(upcoming.start)} UTC`
    : "";

  return (
    <section className="village-now winter-event" aria-label="El pueblo ahora">
      <div className="rngmas-section-heading">
        <div>
          <Snowflake size={15} aria-hidden="true" />
          <h3>El pueblo ahora</h3>
          <p>
            Una actividad del pueblo está abierta cada día. La actividad actual
            cuenta con tu próxima tirada online principal; las tiradas de
            habilidades extra y las tiradas fuera de línea no cuentan.
          </p>
        </div>
        <span className="rngmas-section-stat" aria-hidden="true">
          {current
            ? `Hasta ${rngmasDateLabel(current.end)} UTC`
            : "Sin actividad abierta"}
        </span>
      </div>

      {current && (
        <article className="village-card">
          <div className="village-motif">
            <WinterMotif
              motif={current.motif ?? "parcel"}
              size={48}
              aria-hidden="true"
            />
          </div>
          <div className="village-body">
            <div className="village-top">
              <strong>{current.name}</strong>
              <span className="village-state">
                {currentState.claimed
                  ? "Reclamado"
                  : ready
                    ? "Listo para reclamar"
                    : currentState.open
                      ? "Abierto"
                      : "Cerrado"}
              </span>
            </div>
            <p className="village-blurb">{current.description}</p>
            <label className="village-progress-label">
              {currentState.count} / {current.goal}
            </label>
            <progress
              className="village-progress"
              max={current.goal}
              value={currentState.count}
              aria-label={`${current.name} progreso`}
            />
            <div className="village-actions">
              <WinterCountdown
                until={current.end}
                label="Cierra en"
                className="village-countdown"
              />
              {claimableNow && (
                <button
                  type="button"
                  className="primary-button village-claim"
                  onClick={() => {
                    onAction(
                      {
                        type: "winter-special-claim",
                        id: current.id,
                      },
                      `${current.name} reclamado.`,
                    );
                    onCelebrate?.();
                  }}
                >
                  Reclamar {current.name.split(" ")[0]}
                </button>
              )}
              {!claimableNow && currentState.open && (
                <button className="secondary-button" disabled>
                  Completa la actividad para reclamar
                </button>
              )}
            </div>
          </div>
        </article>
      )}

      {upcoming && upcomingLabel && (
        <p className="village-upcoming">
          <Clock3 size={13} aria-hidden="true" />
          <span>{upcomingLabel}</span>
        </p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Advent trail: 25 doors, one unlocks per day                       */
/* ------------------------------------------------------------------ */

function dayUnlocked(day, now) {
  const open = RNGMAS_START + (day - 1) * RNGMAS_DAY_MS;
  return now >= open;
}

export function AdventTrail({ record, status, onClaim, pending }) {
  const now = status.now;
  const claimed = new Set(record?.claimed ?? []);
  const claimable = useMemo(
    () => new Set(adventClaimableDays(record, now)),
    [record, now],
  );
  const opened = claimed.size;
  const finaleClaimed = record?.finale === true;
  const unlockedDays = Math.min(
    ADVENT_DAYS,
    Math.max(0, Math.floor((now - RNGMAS_START) / RNGMAS_DAY_MS) + 1),
  );

  const [toast, setToast] = useState(null);

  return (
    <section
      className="rngmas-advent-trail"
      aria-label="Calendario de adviento"
    >
      <div className="rngmas-section-heading">
        <div>
          <h3>
            <CalendarDays size={16} aria-hidden="true" />
            Calendario de adviento
          </h3>
          <p>
            Una puerta se desbloquea cada día desde el 1 de diciembre. Réclamala
            antes de la medianoche UTC o se pierde para siempre.
          </p>
        </div>
        <span className="rngmas-section-stat">
          {opened} / {ADVENT_DAYS} abiertas
          {finaleClaimed ? " · estrella reclamada" : ""}
        </span>
      </div>

      {!status.over && (
        <div className="rngmas-trail-summary">
          <span className="rngmas-trail-stat">
            <strong>{unlockedDays}</strong>
            <small>puertas desbloqueadas</small>
          </span>
          <span className="rngmas-trail-stat">
            <strong>{opened}</strong>
            <small>puertas abiertas</small>
          </span>
          <span className="rngmas-trail-stat">
            <strong>{Math.max(0, unlockedDays - opened)}</strong>
            <small>esperando ser abiertas</small>
          </span>
        </div>
      )}

      {!status.over && (
        <WinterCountdown
          until={
            status.upcoming
              ? status.start
              : Math.floor(now / RNGMAS_DAY_MS) * RNGMAS_DAY_MS + RNGMAS_DAY_MS
          }
          label={
            status.upcoming
              ? "La primera puerta se abre en"
              : "Reseteo UTC diario en"
          }
          className="advent-trail-countdown"
        />
      )}

      <div className="advent-trail-grid">
        {ADVENT_DOORS.map((door) => {
          const isUnlocked = doorUnlocked(door.day, now);
          const isClaimed = claimed.has(door.day);
          const canClaim = claimable.has(door.day);
          const state = adventDoorAt(door.day, now);
          const reward = adventRewardFor(door.day);
          const isMissed = state.missed && !isClaimed;
          return (
            <button
              type="button"
              key={door.day}
              className={`advent-door-card ${
                isClaimed ? "is-claimed" : ""
              } ${canClaim ? "is-open" : ""} ${isMissed ? "is-missed" : ""} ${
                !isUnlocked ? "" : "is-unlocked"
              }`}
              disabled={!isUnlocked || !canClaim || pending}
              onClick={() => {
                if (canClaim && !isClaimed) {
                  const openedAlready = claimed.size;
                  void onClaim(door.day).then((success) => {
                    if (success) {
                      setToast({
                        title: `Puerta ${door.day} abierta`,
                        subtitle: doorRewardLabel(door),
                      });
                    }
                  });
                }
              }}
              aria-label={
                "Puerta de adviento " +
                door.day +
                (isClaimed
                  ? ", abierta"
                  : canClaim
                    ? ", abierta ahora"
                    : isMissed
                      ? ", perdida"
                      : ", bloqueada hasta " + rngmasDateLabel(state.open))
              }
            >
              <div className="advent-door-seal">
                <span className="advent-door-number">{door.day}</span>
                {isClaimed ? (
                  <Check size={14} />
                ) : canClaim ? (
                  <Gift size={14} />
                ) : (
                  <Lock size={12} />
                )}
                <div className="advent-door-open-flap" aria-hidden="true" />
                <div className="advent-door-glow" aria-hidden="true" />
              </div>
              <span className="advent-door-reward">
                {isClaimed || canClaim
                  ? doorRewardLabel(door)
                  : isUnlocked
                    ? "?"
                    : "???"}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className={`advent-star ${finaleClaimed ? "is-claimed" : ""} ${
          finale.openNow && !finaleClaimed ? "is-open" : ""
        }`}
        disabled={!finale.openNow || finaleClaimed || pending}
        onClick={() => {
          void onClaim(ADVENT_FINALE.day).then((success) => {
            if (success) {
              setToast({
                title: "Estrella de RNGmas",
                subtitle: "Aura limitada reclamada.",
              });
            }
          });
        }}
        aria-label={
          "Estrella del día de Navidad" +
          (finaleClaimed
            ? ", reclamada"
            : finale.openNow
              ? ", abierta ahora"
              : finale.missed
                ? ", perdida"
                : ", abre el 25 de diciembre")
        }
        data-testid="advent-star"
      >
        <span className="advent-star-art" aria-hidden="true">
          <Star size={26} />
        </span>
        <span className="advent-star-copy">
          <strong>Día de Navidad · Estrella de RNGmas</strong>
          <small>
            {finaleClaimed
              ? "La estrella es tuya. Para siempre."
              : finale.openNow
                ? "Abre la estrella y reclama la aura limitada."
                : finale.missed
                  ? "Perdida · esta puerta se cerró a medianoche UTC."
                  : "Se abre el 25 de diciembre · " +
                    waitText(Math.max(0, finale.open - now))}
          </small>
        </span>
        <span className="advent-star-aura" aria-hidden="true">
          <NumberBox
            value="25"
            tier="rare"
            aura="rngmas-star"
            compact
            className="advent-star-number"
          />
        </span>
      </button>

      {toast && (
        <UnlockToast
          active
          title={toast.title}
          subtitle={toast.subtitle}
          onEnd={() => setToast(null)}
        />
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Village map: weekly locations unlock progressively                */
/* ------------------------------------------------------------------ */

const VILLAGE_NODES = [
  {
    id: "trail",
    label: "Calendario de adviento",
    icon: <CalendarDays size={22} aria-hidden="true" />,
    art: <Gift size={26} aria-hidden="true" />,
    unlockDay: 1,
    zone: "trail",
  },
  {
    id: "chapter-1",
    label: "Golem Smash",
    icon: <Hammer size={22} aria-hidden="true" />,
    art: <WinterMotif motif="tree" size={26} aria-hidden="true" />,
    unlockDay: 1,
    zone: "chapters",
  },
  {
    id: "chapter-2",
    label: "Mercado navideño",
    icon: <ShoppingBag size={22} aria-hidden="true" />,
    art: <WinterMotif motif="parcel" size={26} aria-hidden="true" />,
    unlockDay: 8,
    zone: "chapters",
  },
  {
    id: "chapter-3",
    label: "Intercambio de Snowcoins",
    icon: <Coins size={22} aria-hidden="true" />,
    art: <WinterMotif motif="bell" size={26} aria-hidden="true" />,
    unlockDay: 15,
    zone: "chapters",
  },
  {
    id: "chapter-4",
    label: "Taller de regalos",
    icon: <Gift size={22} aria-hidden="true" />,
    art: <WinterMotif motif="lantern" size={26} aria-hidden="true" />,
    unlockDay: 22,
    zone: "chapters",
  },
  {
    id: "chapter-5",
    label: "Cuenta de Año Nuevo",
    icon: <Clock3 size={22} aria-hidden="true" />,
    art: <WinterMotif motif="star" size={26} aria-hidden="true" />,
    unlockDay: 29,
    zone: "chapters",
  },
];

export function VillageMap({ progress, status, onNavigate }) {
  const now = status.now;
  const record = progress.rngmas;
  const unlockedDays = Math.min(
    ADVENT_DAYS,
    Math.max(0, Math.floor((now - RNGMAS_START) / RNGMAS_DAY_MS) + 1),
  );

  return (
    <section className="rngmas-village-map" aria-label="Mapa del pueblo">
      {VILLAGE_NODES.map((node) => {
        const isUnlocked = unlockedDays >= node.unlockDay;
        let state = "";
        let collected = false;
        if (node.id === "trail") {
          const opened = record.claimed?.length ?? 0;
          state = `${opened} / ${ADVENT_DAYS}`;
          collected = record.finale === true;
        } else {
          const week = RNGMAS_WEEKS.find(
            (w) => `chapter-${w.index}` === node.id,
          );
          if (week) {
            const defeated = record.golems?.[week.id]?.defeated ?? false;
            collected = defeated;
            const count = winterChapterCount(record, week);
            state = defeated
              ? "Reclamado"
              : count >= week.goal
                ? "Listo para reclamar"
                : `${formatEP(count)} / ${formatEP(week.goal)}`;
          }
        }
        return (
          <button
            type="button"
            key={node.id}
            className={`village-node ${
              isUnlocked ? "is-unlocked" : ""
            } ${collected ? "is-complete" : ""}`}
            disabled={!isUnlocked}
            onClick={isUnlocked ? () => onNavigate?.(node.zone) : undefined}
            aria-label={`${node.label}: ${state}`}
          >
            <div className="village-node-art">{node.art}</div>
            <div className="village-node-unlock-ring" aria-hidden="true" />
            <span className="village-node-title">{node.label}</span>
            <span className="village-node-state" data-state={state}>
              {state}
            </span>
          </button>
        );
      })}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Golem scene                                                       */
/* ------------------------------------------------------------------ */

function WinterGolem({ record, goal }) {
  return (
    <div
      className="winter-golem-scene"
      data-armed={record.armed}
      data-finished={record.damage >= goal}
      aria-hidden="true"
    >
      <svg
        key={`${record.strikes}:${record.lastNumber}`}
        data-hit={record.lastNumber != null}
        viewBox="0 0 240 180"
        fill="none"
      >
        <ellipse
          cx="120"
          cy="166"
          rx="74"
          ry="7"
          fill="currentColor"
          opacity=".12"
        />
        <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path
            d="m80 65-22 9-12 50 22 6 18-33m74-32 22 9 12 50-22 6-18-33"
            fill="var(--surface)"
          />
          <path
            d="m84 58 14-22h44l14 22 7 70-22 16H99l-22-16Z"
            fill="var(--surface)"
          />
          <path
            d="m89 138-5 24h28l4-18m35-6 5 24h-28l-4-18"
            fill="var(--surface)"
          />
          <path d="m98 36-8-11 19 4 11-15 11 15 19-4-8 11M94 65h17m18 0h17" />
          <path
            d="m120 83 15 18-15 23-15-23Z"
            className="winter-golem-heart"
            fill="currentColor"
          />
          <path d="m90 83 9 12-8 16m59-28-9 12 8 16m-47-60h36" opacity=".5" />
        </g>
        <path
          d="m54 48 3-7 3 7 7 3-7 3-3 7-3-7-7-3Zm130-23 2-5 2 5 5 2-5 2-2 5-2-5-5-2Z"
          fill="currentColor"
          opacity=".6"
        />
      </svg>
      <span>
        {record.damage >= goal
          ? "Golem derrotado · reclama tu recompensa"
          : record.armed
            ? "Golpe preparado · tu próximo número cae aquí"
            : `${formatEP(Math.max(0, goal - record.damage))} de daño restante`}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Golem Smash weekly chapter                                        */
/* ------------------------------------------------------------------ */

export function GolemSmash({ progress, status, onSmash, onClaim, pending }) {
  const week = status.week;
  if (!week) return null;
  const record = progress.rngmas.golems[week.id];
  const isGolem = week.metric === "damage";
  const count = winterChapterCount(progress.rngmas, week);
  const ready = count >= week.goal;
  const aura = RNGMAS_COSMETICS_BY_ID.get(week.reward);
  return (
    <section aria-label="Actividad semanal de invierno">
      <ul className="winter-missions">
        <li
          className="winter-mission"
          data-state={
            record.defeated ? "collected" : ready ? "claimable" : "open"
          }
          style={{ "--treat-a": aura.swatch[0], "--treat-b": aura.swatch[1] }}
        >
          <WinterCountdown until={week.end} label="El capítulo cierra en" />
          <div className="winter-mission-top">
            <span>
              Capítulo {week.index} · {rngmasDateLabel(week.start)} –{" "}
              {rngmasDateLabel(week.end)} UTC
            </span>
            <span>
              {record.defeated
                ? "Reclamado"
                : ready
                  ? "Listo para reclamar"
                  : "En progreso"}
            </span>
          </div>
          {isGolem && <WinterGolem record={record} goal={week.goal} />}
          <div className="winter-mission-preview" aria-hidden="true">
            <NumberBox
              value={record.lastNumber ?? "2026"}
              tier="rare"
              aura={aura.id}
              compact
            />
          </div>
          <h3>{week.name}</h3>
          <p>{week.blurb}</p>
          <div className="winter-mission-meter">
            <span>
              {formatEP(count)} / {formatEP(week.goal)}{" "}
              {isGolem
                ? "daño"
                : week.metric === "purchases"
                  ? "puestos"
                  : week.metric === "exchanged"
                    ? "Snowcoins intercambiados"
                    : "tiradas"}
            </span>
            <progress
              max={week.goal}
              value={count}
              aria-label={`${week.name} progreso`}
            />
          </div>
          {isGolem && !ready && !record.defeated && (
            <>
              <p className="rngmas-note">
                Un golpe preparado usa tu próxima tirada normal: de 0 a
                1,000,000 de daño, con un promedio de 500,000. Sin
                multiplicadores ni golpes críticos. Unos 50 golpes (5,000,000
                EP) de media. Las habilidades y las tiradas fuera de línea no
                añaden daño.
              </p>
              {record.lastNumber != null && (
                <p role="status">
                  Último golpe: <strong>{formatEP(record.lastNumber)}</strong>{" "}
                  de daño · {record.strikes} golpes
                </p>
              )}
              {record.armed ? (
                <p role="status">
                  Golpe preparado.{" "}
                  <a href={import.meta.env.BASE_URL}>Ve a Tirar</a> para
                  aterrizarlo. Guardado entre recargas; aterrándolo antes de que
                  termine este capítulo.
                </p>
              ) : (
                <button
                  className="secondary-button"
                  disabled={
                    pending ||
                    progress.balance < GOLEM_SMASH_COST ||
                    !!progress.pendingRoll
                  }
                  onClick={onSmash}
                >
                  Preparar golpe · {formatEP(GOLEM_SMASH_COST)} EP
                </button>
              )}
            </>
          )}
          <p className="winter-mission-reward">
            <Gift size={14} aria-hidden="true" />{" "}
            <strong>
              {aura.name}
              {week.ep ? ` + ${formatEP(week.ep)} EP` : ""}
            </strong>{" "}
            · {week.coins} Snowcoins + {week.charges}{" "}
            {passBoostById(week.boost).name} cargas
          </p>
          <button
            className={ready ? "primary-button" : "secondary-button"}
            disabled={pending || !ready || record.defeated}
            onClick={onClaim}
          >
            {record.defeated
              ? "En tu colección"
              : ready
                ? `Reclamar ${aura.name}`
                : "Completa la actividad para reclamar"}
          </button>
        </li>
        <li className="winter-mission">
          <h3>Reglas de esta semana</h3>
          <p>{weekRulesText}</p>
          <p>
            El calendario es independiente: cada puerta debe reclamarse en su
            propio día UTC.
          </p>
        </li>
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Snowcoins market and exchange                                     */
/* ------------------------------------------------------------------ */

export function WinterEconomy({
  progress,
  status,
  onAction,
  pending,
  zone = "all",
}) {
  const [amount, setAmount] = useState("10");
  if (status.over) return null;
  const record = progress.rngmas;
  const index = status.week?.index ?? 0;
  const exchanged = record.snowcoinsExchanged ?? 0;
  const count = Number(amount);
  return (
    <section
      className="advent-calendar"
      aria-label="Snowcoins y puestos invernales"
    >
      {zone === "all" && (
        <div className="rngmas-section-heading">
          <div>
            <h3>
              Snowcoins · {(record.snowcoins ?? 0).toLocaleString("en-US")}
            </h3>
            <p>
              Una Snowcoin por tirada online principal, incluida Auto-Tirada.
              Ninguna moneda de resultados extra de habilidades o tiradas fuera
              de línea. Gasta antes del 2 de enero UTC; las monedas no tienen
              cambio por EP.
            </p>
          </div>
        </div>
      )}
      <div className="winter-market-layout">
        {zone !== "exchange" && (
          <div className="winter-market">
            <h3>Mercado navideño</h3>
            <WinterCountdown
              until={index < 2 ? RNGMAS_WEEKS[1].start : status.end}
              label={index < 2 ? "El mercado abre en" : "El mercado cierra en"}
            />
            <p>
              {index < 2
                ? "Abre el 8 de diciembre UTC."
                : "Abierto hasta el 2 de enero UTC. Cada oferta se puede comprar una vez. Las cargas se quedan en tu inventario después del evento."}
            </p>
            <div
              className="winter-stamps"
              aria-label={`${record.marketPurchases?.length ?? 0} de ${ACTIVE_WINTER_MARKET.length} puestos visitados`}
            >
              {ACTIVE_WINTER_MARKET.map((item, index) => (
                <span
                  key={item.id}
                  data-earned={(record.marketPurchases ?? []).includes(item.id)}
                >
                  <Check size={15} aria-hidden="true" />
                  {index + 1}
                </span>
              ))}
              <p>
                Visita tres puestos durante el Capítulo 2 para recolectar
                Emberlight. Cada oferta es tuya una vez.
              </p>
            </div>
            <div className="winter-stalls">
              {ACTIVE_WINTER_MARKET.map((item) => {
                const bought = (record.marketPurchases ?? []).includes(item.id);
                const boost =
                  item.aura || item.cosmetic ? null : passBoostById(item.boost);
                return (
                  <article
                    className="winter-stall"
                    key={item.id}
                    data-bought={bought}
                  >
                    <span className="winter-stall-tag">
                      {bought
                        ? "Recolectado"
                        : item.cosmetic
                          ? "Piel de compañero"
                          : item.aura
                            ? "Aura exclusiva"
                            : item.charges
                              ? "Paquete invernal"
                              : "Carga única"}
                    </span>
                    {item.cosmetic ? (
                      <PetIcon pet="axolotl" skin="polar" size={72} />
                    ) : item.aura ? (
                      <NumberBox
                        value="2026"
                        tier="rare"
                        aura={item.aura}
                        compact
                      />
                    ) : (
                      <Zap size={24} aria-hidden="true" />
                    )}
                    <h4>{item.name}</h4>
                    <p>
                      {item.aura || item.cosmetic
                        ? "Exclusivo de este mercado invernal. Para siempre, incluso después de los resets."
                        : boost.blurb}
                    </p>
                    <p>
                      {item.aura || item.cosmetic
                        ? "Cosmético permanente · sin efecto en las probabilidades"
                        : `${item.charges ?? 1} cargas · se conservan después del evento`}{" "}
                    </p>
                    <button
                      className="secondary-button"
                      disabled={
                        pending ||
                        index < 2 ||
                        bought ||
                        (record.snowcoins ?? 0) < item.price
                      }
                      onClick={() =>
                        onAction(
                          { type: "winter-market-buy", id: item.id },
                          `${item.name} recolectado.`,
                        )
                      }
                    >
                      {item.name}
                      {item.aura || item.cosmetic
                        ? ""
                        : ` ×${item.charges ?? 1}`}{" "}
                      · {item.price} Snowcoins
                      {bought ? " · Comprado" : ""}
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        )}
        {zone !== "market" && (
          <div className="winter-exchange-desk">
            <h3>EP → Snowcoins</h3>
            <p>
              {index < 3
                ? "Se abre el 15 de diciembre UTC."
                : "Abierto hasta el 2 de enero UTC."}{" "}
              1 Snowcoin cuesta {formatEP(SNOWCOIN_EXCHANGE_EP)} EP. Conversión
              en una dirección, sin reembolsos. Máximo {SNOWCOIN_EXCHANGE_CAP}
              intercambiadas durante el evento.
            </p>
            <label>
              Snowcoins a intercambiar
              <input
                type="number"
                min="1"
                max={SNOWCOIN_EXCHANGE_CAP - exchanged}
                step="1"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                disabled={
                  pending || index < 3 || exchanged >= SNOWCOIN_EXCHANGE_CAP
                }
              />
            </label>
            <p>
              {exchanged} / {SNOWCOIN_EXCHANGE_CAP} intercambiadas · costo{" "}
              {formatEP(
                Number.isSafeInteger(count) &&
                  count > 0 &&
                  count <= SNOWCOIN_EXCHANGE_CAP
                  ? count * SNOWCOIN_EXCHANGE_EP
                  : 0,
              )}{" "}
              EP
            </p>
            <button
              className="secondary-button"
              disabled={
                pending ||
                index < 3 ||
                !Number.isSafeInteger(count) ||
                count < 1 ||
                count + exchanged > SNOWCOIN_EXCHANGE_CAP ||
                progress.balance < count * SNOWCOIN_EXCHANGE_EP
              }
              onClick={() =>
                onAction(
                  { type: "winter-exchange", amount: count },
                  "EP intercambiado por Snowcoins.",
                )
              }
            >
              Intercambiar EP por Snowcoins
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Individual winter chapter                                         */
/* ------------------------------------------------------------------ */

function WinterChapter({
  week,
  progress,
  status,
  onAction,
  onSmash,
  pending,
  showServices = true,
}) {
  const current = status.week?.id === week.id;
  const past = status.now >= week.end;
  const unlocked = status.now >= week.start && status.active;
  const collected = progress.rngmas.golems[week.id].defeated;
  const count = winterChapterCount(progress.rngmas, week);
  const aura = RNGMAS_COSMETICS_BY_ID.get(week.reward);
  const [open, setOpen] = useState(current);
  useEffect(() => setOpen(current), [current]);
  const availableService =
    unlocked && (week.metric === "purchases" || week.metric === "exchanged");
  const label = collected
    ? "Reclamado"
    : current
      ? count >= week.goal
        ? "Recompensa lista"
        : "Activo ahora"
      : past
        ? availableService
          ? "Los puestos siguen abiertos"
          : "Capítulo terminado"
        : "Siguiente";
  const weekRulesText =
    week.metric === "purchases"
      ? "Compra en tres puestos distintos más abajo, luego reclama el aura de este capítulo antes del 15 de diciembre UTC. Cada puesto se puede comprar una vez."
      : week.metric === "exchanged"
        ? "Intercambia 100 Snowcoins más abajo, luego reclama el aura de este capítulo antes del 22 de diciembre UTC. Las monedas ganadas con tiradas no cuentan para la meta de intercambio."
        : "El progreso viene de tu tirada online principal únicamente. Los resultados extra de habilidades y las tiradas fuera de línea no cuentan. Auto-Tirada cuenta. Reclama antes de que termine este capítulo; no hay recuperación. Las auras recolectadas sobreviven a los resets.";
  return (
    <details
      className="winter-chapter"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      data-current={current}
      data-collected={collected}
      style={{ "--chapter-accent": week.accent }}
    >
      <summary>
        <span className="winter-chapter-number" aria-hidden="true">
          {collected ? (
            <Check size={20} />
          ) : (
            String(week.index).padStart(2, "0")
          )}
        </span>
        <span className="winter-chapter-heading">
          <small>
            CAPÍTULO {week.index} · {rngmasDateLabel(week.start)} –{" "}
            {rngmasDateLabel(week.end)} UTC
          </small>
          <strong>{week.name}</strong>
          <span>{label}</span>
        </span>
        <span className="winter-chapter-prize">
          {aura.name}
          <small>+ {week.coins} Snowcoins</small>
        </span>
        <ChevronDown
          className="winter-chapter-chevron"
          size={20}
          aria-hidden="true"
        />
      </summary>
      <div className="winter-chapter-content">
        {current ? (
          <GolemSmash
            progress={progress}
            status={status}
            onSmash={onSmash}
            pending={pending}
            onClaim={() =>
              onAction(
                { type: "claim-winter-week" },
                `${aura.name}, ${week.coins} Snowcoins y cargas de mejoras recolectadas.`,
              )
            }
          />
        ) : (
          <div className="winter-chapter-preview">
            <NumberBox value="2026" tier="rare" aura={aura.id} compact />
            <div>
              <h3>{week.name}</h3>
              {!past && (
                <WinterCountdown
                  until={week.start}
                  label="El capítulo abre en"
                />
              )}
              <p>{week.blurb}</p>
              <p>
                <strong>{aura.name}</strong> · {week.coins} Snowcoins ·{" "}
                {week.charges} {passBoostById(week.boost).name} cargas
                {week.ep ? ` · ${formatEP(week.ep)} EP` : ""}
              </p>
              <p>
                {collected
                  ? "Tu aura se conserva para siempre. Este capítulo no se puede reclamar dos veces."
                  : past
                    ? "La reclamación del aura de este capítulo ha terminado. Las recompensas y el progreso existentes se conservan."
                    : `Se abre ${rngmasDateLabel(week.start)} UTC. Explora las recompensas ahora; juega cuando el capítulo se abra.`}
              </p>
            </div>
          </div>
        )}
        {showServices && availableService && (
          <WinterEconomy
            zone={week.metric === "purchases" ? "market" : "exchange"}
            progress={progress}
            status={status}
            onAction={onAction}
            pending={pending}
          />
        )}
      </div>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/*  All winter chapters                                               */
/* ------------------------------------------------------------------ */

export function WinterChapters({
  showServices = true,
  progress,
  status,
  onAction,
  onSmash,
  pending,
}) {
  return (
    <section
      id="winter-chapters"
      className="winter-trail"
      aria-labelledby="winter-trail-title"
    >
      <div className="rngmas-section-heading">
        <div>
          <p className="eyebrow">LA RUTA INVERNAL</p>
          <h3 id="winter-trail-title">Una parada cada semana.</h3>
          <p>
            Abre una zona para ver su actividad y recompensas. Las reclamaciones
            semanales de auras expiran; los puestos desbloqueados siguen
            abiertos hasta el 2 de enero UTC.
          </p>
        </div>
      </div>
      <div className="winter-passport" aria-label="Colección de capítulos">
        <Gift size={20} aria-hidden="true" />
        <div>
          <strong>
            {
              RNGMAS_WEEKS.filter(
                (week) => progress.rngmas.golems[week.id].defeated,
              ).length
            }{" "}
            / 5 auras de capítulo recolectadas
          </strong>
          <p>
            Gana Snowcoins de tiradas online principales y recompensas de
            capítulos. Gástalas en el mercado; sin dinero real.
          </p>
        </div>
      </div>
      {RNGMAS_WEEKS.map((week) => (
        <WinterChapter
          key={week.id}
          showServices={showServices}
          week={week}
          progress={progress}
          status={status}
          onAction={onAction}
          onSmash={() => onSmash?.(week.id)}
          pending={pending}
        />
      ))}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Main shelf                                                        */
/* ------------------------------------------------------------------ */

export default function RngmasShelf({ progress, onAction, notify }) {
  const status = useRngmasStatus();
  const [pending, setPending] = useState(false);
  const [zone, setZone] = useState("trail");
  const [celebrate, setCelebrate] = useState(false);
  const busy = useRef(false);

  async function run(action, message) {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    try {
      const result = await onAction(action);
      if (result.ok) notify?.({ kind: "done", text: message });
      else notify?.({ kind: "error", text: result.message });
      return result.ok;
    } catch (error) {
      notify?.({
        kind: "error",
        text:
          error?.message ||
          "La acción no se pudo completar. Tu progreso guardado no ha cambiado.",
      });
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  const claim = (day) =>
    run(
      { type: "claim-advent", day },
      day === ADVENT_FINALE.day
        ? "La Estrella de RNGmas es tuya."
        : `Puerta de adviento ${day} abierta.`,
    );

  const prepareStrike = (weekId) =>
    run(
      { type: "golem-smash", golemId: weekId },
      "Golpe preparado para Golem Smash.",
    );

  const now = status.now;
  const unlockedDays = Math.min(
    ADVENT_DAYS,
    Math.max(0, Math.floor((now - RNGMAS_START) / RNGMAS_DAY_MS) + 1),
  );

  return (
    <section
      className="shop-category rngmas-shelf winter-event"
      id="shop-rngmas"
      tabIndex={-1}
    >
      <WinterEventHeader status={status} />
      <WinterEventGuide status={status} />

      <RngmasSnow />

      <nav className="winter-wayfinding" aria-label="Zonas de RNGmas">
        {[
          ["trail", "Calendario de adviento", CalendarDays],
          ["village", "Mapa del pueblo", Gift],
          ["festival", "Recompensas", ShoppingBag],
          ["chapters", "Capítulos semanales", Clock3],
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            className="secondary-button"
            aria-pressed={zone === id}
            aria-controls={`rngmas-zone-${id}`}
            onClick={() => setZone(id)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
        <span>
          <Coins size={16} /> {formatEP(progress.rngmas.snowcoins ?? 0)}{" "}
          Snowcoins
        </span>
      </nav>

      {zone === "trail" && (
        <AdventTrail
          record={progress.rngmas}
          status={status}
          onClaim={claim}
          pending={pending}
        />
      )}

      {zone === "village" && (
        <>
          <VillageMap
            progress={progress}
            status={status}
            onNavigate={(zoneId) => setZone(zoneId)}
          />
          <VillageNow
            progress={progress}
            status={status}
            onAction={run}
            pending={pending}
            onCelebrate={() => setCelebrate(true)}
          />
        </>
      )}

      <ClaimConfetti active={celebrate} onEnd={() => setCelebrate(false)} />

      <div id="rngmas-zone-festival" hidden={zone !== "festival"}>
        <WinterFestival
          collectionOnly
          progress={progress}
          status={status}
          onAction={run}
          pending={pending}
        />
      </div>
      <div id="rngmas-zone-chapters" hidden={zone !== "chapters"}>
        <WinterChapters
          progress={progress}
          status={status}
          onAction={run}
          onSmash={prepareStrike}
          pending={pending}
        />
      </div>
      <p className="rngmas-shelf-fine">
        <a href={`${import.meta.env.BASE_URL}tasks?event=rngmas`}>
          Abrir misiones de RNGmas en Tareas →
        </a>
      </p>
      <p className="rngmas-shelf-fine">
        El calendario y las actividades semanales otorgan EP y auras
        permanentes. Nada de esto cambia las probabilidades del sorteo, las
        tablas de puntuación, los valores de insignias ni los enfriamientos.
      </p>
    </section>
  );
}
