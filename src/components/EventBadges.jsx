import React from "react";
import {
  sanitizeDiscordHandle,
  stripEventBioTags,
  visibleNameEventBadges,
} from "../event-badges.js";

function EventCrest({ id, size = 13 }) {
  if (id === "RNGween2026") {
    return (
      <svg
        className="event-badge-crest"
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8 2.2C5.2 2.2 3 4.3 3 7.2c0 2.5 1.8 4.9 4.2 5.4.5.1 1.1.1 1.6 0C11.2 12.1 13 9.7 13 7.2 13 4.3 10.8 2.2 8 2.2Z"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1.35"
        />
        <path
          d="M7.6 1.1c.2.8.8 1.2 1.4 1.3"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M5.4 6.6 6.8 5.8v1.6L5.4 6.6ZM10.6 6.6 9.2 5.8v1.6l1.4-.8Z"
          fill="currentColor"
        />
        <path
          d="M5.6 9.6c.8.7 1.6.9 2.4.9.8 0 1.6-.2 2.4-.9"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (id === "RNGmas2026") {
    return (
      <svg
        className="event-badge-crest"
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8 1.6v12.8M2.5 4.8l11 6.4M13.5 4.8l-11 6.4"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M8 5.2 10.4 8 8 10.8 5.6 8 8 5.2Z"
          fill="currentColor"
          fillOpacity="0.26"
          stroke="currentColor"
          strokeWidth="1.15"
        />
      </svg>
    );
  }
  if (id === "BlackFriday2026") {
    return (
      <svg
        className="event-badge-crest"
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8.7 2.1H3.6A1.5 1.5 0 0 0 2.1 3.6v5.1c0 .4.2.8.4 1.1l4.6 4.6a1.5 1.5 0 0 0 2.1 0l4.6-4.6a1.5 1.5 0 0 0 0-2.1L9.8 2.5a1.5 1.5 0 0 0-1.1-.4Z"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <circle cx="5.6" cy="5.6" r="1.15" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg
      className="event-badge-crest"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 1.8 9.8 6l4.4.4-3.3 2.9 1 4.3L8 11.3l-3.9 2.3 1-4.3L1.8 6.4 6.2 6 8 1.8Z"
        fill="currentColor"
        fillOpacity="0.25"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DiscordCrest({ size = 13 }) {
  return (
    <svg
      className="event-badge-crest"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12.9 3.6A10.4 10.4 0 0 0 10.3 2.8l-.3.6a9.4 9.4 0 0 0-4 0l-.3-.6c-.9.2-1.8.5-2.6.8C1.5 6 1.1 8.3 1.3 10.6c1.1.8 2.2 1.3 3.3 1.6l.7-1.1c-.4-.1-.8-.3-1.1-.5l.3-.2c2.2 1 4.8 1 7 0l.3.2c-.3.2-.7.4-1.1.5l.7 1.1c1.1-.3 2.2-.8 3.3-1.6.3-2.7-.4-5-1.8-7Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="5.9" cy="7.9" r="1" fill="currentColor" />
      <circle cx="10.1" cy="7.9" r="1" fill="currentColor" />
    </svg>
  );
}

export function EventBadgePill({ badge, compact = false }) {
  if (!badge) return null;
  return (
    <span
      className={`event-badge-pill is-crest-${badge.key}${compact ? " is-compact" : ""}`}
      data-event-badge={badge.id}
      title={`${badge.label} — verified participant`}
      style={{
        "--ev-accent": badge.accent,
        "--ev-tint": badge.tint,
        "--ev-border": badge.border,
      }}
    >
      <span className="event-badge-emblem" aria-hidden="true">
        <EventCrest id={badge.id} size={compact ? 11 : 12} />
      </span>
      <span className="event-badge-text">
        {compact ? badge.shortLabel : badge.label}
      </span>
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
          <span className="event-badge-emblem" aria-hidden="true">
            <DiscordCrest size={11} />
          </span>
          <span className="event-badge-text">@{cleanDiscord}</span>
        </span>
      )}
    </span>
  );
}

export function ProfileDescriptionText({ text, className = "" }) {
  const cleaned = stripEventBioTags(text);
  if (!cleaned) return null;
  return <p className={className || "profile-description"}>{cleaned}</p>;
}
