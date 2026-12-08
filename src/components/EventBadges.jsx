import React from "react";
import { Flame, Ghost, Snowflake, Sparkles, Tag } from "lucide-react";
import {
  parseDescriptionSegments,
  sanitizeDiscordHandle,
  visibleNameEventBadges,
} from "../event-badges.js";
import { ChestMark } from "./game-icons.jsx";

function EventGlyph({ id, size = 12 }) {
  if (id === "RNGween2026") return <Ghost size={size} aria-hidden="true" />;
  if (id === "RNGmas2026") return <Snowflake size={size} aria-hidden="true" />;
  if (id === "BlackFriday2026") return <Tag size={size} aria-hidden="true" />;
  if (id === "Season1") return <Sparkles size={size} aria-hidden="true" />;
  if (id === "Season3") return <ChestMark size={size} aria-hidden="true" />;
  return <Flame size={size} aria-hidden="true" />;
}

export function EventBadgePill({ badge, compact = false }) {
  if (!badge) return null;
  return (
    <span
      className={`event-badge-pill${compact ? " is-compact" : ""}`}
      data-event-badge={badge.id}
      title={`${badge.label} — verified participant`}
      style={{
        "--ev-accent": badge.accent,
        "--ev-tint": badge.tint,
        "--ev-border": badge.border,
      }}
    >
      <EventGlyph id={badge.id} size={compact ? 11 : 12} />
      <span>{compact ? badge.shortLabel : badge.label}</span>
    </span>
  );
}

export function NameEventBadges({
  selectedIds = [],
  verifiedIds = [],
  discordHandle = "",
  showDiscordBadge = false,
}) {
  const badges = visibleNameEventBadges(selectedIds, verifiedIds);
  const cleanDiscord = showDiscordBadge
    ? sanitizeDiscordHandle(discordHandle)
    : "";
  if (!badges.length && !cleanDiscord) return null;
  return (
    <span className="profile-name-badges" aria-label="Verified badges">
      {badges.map((badge) => (
        <EventBadgePill key={badge.id} badge={badge} compact />
      ))}
      {cleanDiscord && (
        <span
          className="event-badge-pill is-compact is-discord"
          title={`Discord: @${cleanDiscord}`}
        >
          <span className="discord-dot" aria-hidden="true" />
          <span>@{cleanDiscord}</span>
        </span>
      )}
    </span>
  );
}

export function ProfileDescriptionText({
  text,
  verifiedIds = [],
  className = "",
}) {
  const segments = parseDescriptionSegments(text, verifiedIds);
  if (!segments.length) return null;
  const hasVisible = segments.some(
    (seg) =>
      (seg.type === "text" && seg.value.trim().length > 0) ||
      (seg.type === "badges" && seg.badges.length > 0),
  );
  if (!hasVisible) return null;
  return (
    <p className={className || "profile-description"}>
      {segments.map((segment, index) => {
        if (segment.type === "text") {
          return <React.Fragment key={index}>{segment.value}</React.Fragment>;
        }
        if (segment.type === "badges") {
          return (
            <span key={index} className="profile-bio-badges">
              {segment.badges.map((badge) => (
                <EventBadgePill key={badge.id} badge={badge} />
              ))}
            </span>
          );
        }
        return null;
      })}
    </p>
  );
}
