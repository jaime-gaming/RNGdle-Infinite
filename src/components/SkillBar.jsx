import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { ChevronDown, ChevronUp, Layers, Pencil, X } from "lucide-react";
import {
  SKILL_GROUP_NAME_LIMIT,
  applySkillDropToGroups,
  parseSkillGroups,
  renameSkillGroup,
  ungroupSkillGroup,
} from "../settings.js";
import { useSettings } from "../use-settings.jsx";
import { skillById, skillEffectSummary, skillSourceLabel } from "../skills.js";
import { rackReport } from "../rack.js";
import { petById } from "../pets.js";
import {
  AutomationMark,
  CoreMark,
  CreatureIcon,
  InfinityMark,
  LegendMark,
  SkillIcon,
  SparkMark,
} from "./game-icons.jsx";
import "../skills.css";
import { gameNow } from "../game-clock.js";

const CIRCLE_SIZE = 42;
const FAMILY_STROKE = 5;

function ChargeRing({ fraction, tint, size = CIRCLE_SIZE, children }) {
  const radius = (size - 5) / 2,
    circumference = 2 * Math.PI * radius;
  return (
    <span
      className={`skill-ring tint-${tint}`}
      style={{ width: size, height: size }}
    >
      <svg
        className="skill-ring-svg"
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
      >
        <circle
          className="skill-ring-track"
          cx={size / 2}
          cy={size / 2}
          r={radius}
        />
        <circle
          className="skill-ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          style={{
            strokeDasharray: circumference,
            strokeDashoffset:
              circumference * (1 - Math.min(1, Math.max(0, fraction))),
          }}
        />
      </svg>
      <span className="skill-ring-icon">{children}</span>
    </span>
  );
}

const AUTO_ROLL_COPY = {
  off: "Off. Click to roll automatically at your current pace.",
  running: "On. Starts your next roll when it’s ready.",
  paused: "Paused while you browse. Your current roll will finish.",
};

function SkillCircle({
  skill,
  active,
  draggable = false,
  isDragging = false,
  isDropTarget = false,
  groupTargets = [],
  onDragStartSkill,
  onDragEndSkill,
  onDragOverSkill,
  onDragLeaveSkill,
  onDropOnSkill,
  onQuickGroup,
  onRemoveFromGroup,
}) {
  const petName = skill.definition.petId
    ? petById.get(skill.definition.petId)?.name
    : "";
  return (
    <div
      className={[
        "skill-slot",
        `tint-${skill.tint}`,
        skill.armed ? "is-armed" : "",
        !skill.equipped ? "is-standby" : "",
        active ? "is-firing" : "",
        draggable ? "is-draggable" : "",
        isDragging ? "is-dragging" : "",
        isDropTarget ? "is-drop-target" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-skill={skill.id}
      draggable={draggable || undefined}
      onDragStart={
        draggable
          ? (event) => {
              event.stopPropagation();
              try {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", skill.id);
              } catch {}
              onDragStartSkill?.(skill.id);
            }
          : undefined
      }
      onDragEnd={draggable ? () => onDragEndSkill?.() : undefined}
      onDragOver={
        onDropOnSkill
          ? (event) => {
              event.preventDefault();
              event.stopPropagation();
              onDragOverSkill?.(skill.id);
            }
          : undefined
      }
      onDragLeave={
        onDropOnSkill
          ? (event) => {
              event.stopPropagation();
              onDragLeaveSkill?.(skill.id);
            }
          : undefined
      }
      onDrop={
        onDropOnSkill
          ? (event) => {
              event.preventDefault();
              event.stopPropagation();
              let id = "";
              try {
                id = event.dataTransfer.getData("text/plain");
              } catch {}
              onDropOnSkill(id, skill.id);
            }
          : undefined
      }
      onClick={(event) => event.currentTarget.focus()}
      data-armed={skill.armed}
      data-equipped={skill.equipped}
      tabIndex={0}
      aria-label={`${skill.name}: ${skill.effect} ${skill.charge} of ${skill.charges} rolls charged. ${
        !skill.equipped
          ? "Companion skill."
          : skill.armed
            ? "Ready — fires on your next roll."
            : "Charging."
      }`}
    >
      <ChargeRing fraction={skill.charge / skill.charges} tint={skill.tint}>
        <SkillIcon icon={skill.icon} size={17} aria-hidden="true" />
      </ChargeRing>
      {onRemoveFromGroup && (
        <button
          type="button"
          className="skill-member-detach"
          aria-label={`Remove ${skill.name} from group`}
          title="Remove from group"
          onClick={(event) => {
            event.stopPropagation();
            onRemoveFromGroup(skill.id);
          }}
        >
          <X size={10} aria-hidden="true" />
        </button>
      )}
      <span className="skill-contribution" aria-hidden="true">
        {skill.armed
          ? skill.chip
          : `${skill.chip} · ${skill.charge}/${skill.charges}`}
      </span>
      <span className="skill-tooltip" role="tooltip">
        <strong>{skill.name}</strong>
        <span className="skill-tooltip-effect">
          {skillEffectSummary(skill.definition)}
        </span>
        <span className="skill-tooltip-contribution">Adds {skill.chip}</span>
        <span className="skill-tooltip-meta">
          {skill.charge} / {skill.charges} rolls ·{" "}
          {skillSourceLabel(skill.definition, petName)}
        </span>
        {draggable && (
          <span className="skill-tooltip-meta">
            Drag onto another skill to group
          </span>
        )}
        {onQuickGroup && groupTargets.length > 0 && (
          <span className="skill-tooltip-group-actions">
            {groupTargets.map((option) => (
              <button
                key={option.key}
                type="button"
                className="skill-tooltip-group-btn"
                onClick={(event) => {
                  event.stopPropagation();
                  onQuickGroup(skill.id, option.target);
                }}
              >
                <Layers size={10} aria-hidden="true" />
                <span>{option.label}</span>
              </button>
            ))}
          </span>
        )}
        <span className="skill-tooltip-state">
          {active
            ? "Firing on this roll"
            : !skill.equipped
              ? "Companion skill (equip in Shop)"
              : skill.armed
                ? "Ready — fires on your next roll"
                : "Charging"}
        </span>
      </span>
      <progress
        className="sr-only"
        aria-label={`${skill.name} charge`}
        value={skill.charge}
        max={skill.charges}
      />
    </div>
  );
}

function PassiveCircle({ passive }) {
  return (
    <div
      className={`skill-slot skill-passive tint-${passive.tint}`}
      data-skill={passive.id}
      data-passive={passive.kind}
      tabIndex={0}
      aria-label={`${passive.name}: ${passive.effect}. Always active.`}
    >
      <ChargeRing fraction={passive.fraction} tint={passive.tint}>
        {passive.kind === "pet" ? (
          <CreatureIcon pet={passive.petId} size={17} aria-hidden="true" />
        ) : passive.kind === "rebirth" ? (
          <LegendMark size={17} aria-hidden="true" />
        ) : passive.kind === "ultra" || passive.kind === "rollback" ? (
          <InfinityMark size={17} aria-hidden="true" />
        ) : (
          <SparkMark size={17} aria-hidden="true" />
        )}
      </ChargeRing>
      <span className="skill-contribution" aria-hidden="true">
        {passive.chip}
      </span>
      <span className="skill-tooltip" role="tooltip">
        <strong>{passive.name}</strong>
        <span className="skill-tooltip-effect">{passive.effect}</span>
        <span className="skill-tooltip-contribution">Adds {passive.chip}</span>
        <span className="skill-tooltip-meta">{passive.meta}</span>
        <span className="skill-tooltip-state">Always active</span>
      </span>
    </div>
  );
}

const memberId = (member) =>
  member.kind === "skill" ? member.skill.id : member.passive.id;

const memberFraction = (member) =>
  member.kind === "skill" ? member.skill.charge / member.skill.charges : 1;

function MemberCircle({
  member,
  active,
  draggable = false,
  isDragging = false,
  onDragStartSkill,
  onDragEndSkill,
  onRemoveFromGroup,
}) {
  return member.kind === "skill" ? (
    <SkillCircle
      skill={member.skill}
      active={active}
      draggable={draggable}
      isDragging={isDragging}
      onDragStartSkill={onDragStartSkill}
      onDragEndSkill={onDragEndSkill}
      onRemoveFromGroup={onRemoveFromGroup}
    />
  ) : (
    <PassiveCircle passive={member.passive} />
  );
}

const SLICE_GAP = 8;

function SkillStack({
  stackId,
  label,
  icon,
  members,
  firingSet,
  custom = false,
  isDropTarget = false,
  draggedSkillId = "",
  onDragStartSkill,
  onDragEndSkill,
  onDragOverGroup,
  onDragLeaveGroup,
  onDropOnGroup,
  onRenameGroup,
  onUngroup,
  onRemoveMember,
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(label);

  useEffect(() => {
    setDraftName(label);
  }, [label]);

  const armed = members.some(
    (member) => member.kind === "skill" && member.skill.armed,
  );
  const firing = members.some((member) => firingSet.has(memberId(member)));
  const summary = members
    .map((member) =>
      member.kind === "skill"
        ? `${member.skill.name} ${member.skill.charge} of ${member.skill.charges} rolls charged, ${member.skill.armed ? "ready" : "charging"}`
        : `${member.passive.name} ${member.passive.chip}, always active`,
    )
    .join(". ");

  const size = CIRCLE_SIZE;
  const stroke = FAMILY_STROKE;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const slice = 360 / members.length;

  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== label) {
      onRenameGroup?.(stackId, trimmed);
    } else {
      setDraftName(label);
    }
    setEditing(false);
  };

  return (
    <div
      className={[
        "skill-stack",
        armed ? "is-armed" : "",
        firing ? "is-firing" : "",
        open || editing ? "is-open" : "",
        custom ? "is-custom-group" : "",
        isDropTarget ? "is-drop-target" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-stack={stackId}
      data-custom-group={custom ? stackId : undefined}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
          setEditing(false);
        }
      }}
      onDragOver={
        custom && onDropOnGroup
          ? (event) => {
              event.preventDefault();
              event.stopPropagation();
              onDragOverGroup?.(stackId);
            }
          : undefined
      }
      onDragLeave={
        custom && onDropOnGroup
          ? (event) => {
              event.stopPropagation();
              onDragLeaveGroup?.(stackId);
            }
          : undefined
      }
      onDrop={
        custom && onDropOnGroup
          ? (event) => {
              event.preventDefault();
              event.stopPropagation();
              let id = "";
              try {
                id = event.dataTransfer.getData("text/plain");
              } catch {}
              onDropOnGroup(id, stackId);
            }
          : undefined
      }
    >
      <button
        type="button"
        className="skill-stack-bubble"
        aria-expanded={open}
        aria-label={`${label} group: ${summary}`}
        onClick={() => setOpen((value) => !value)}
      >
        <span
          className="skill-stack-ring"
          style={{ width: size, height: size }}
          aria-hidden="true"
        >
          <svg
            className="skill-ring-svg"
            viewBox={`0 0 ${size} ${size}`}
            aria-hidden="true"
          >
            {members.map((member, index) => {
              const span = slice - SLICE_GAP,
                arc = (circumference * span) / 360,
                fraction = Math.min(1, Math.max(0, memberFraction(member))),
                tint =
                  member.kind === "skill"
                    ? member.skill.tint
                    : member.passive.tint;
              return (
                <g
                  key={memberId(member)}
                  transform={`rotate(${index * slice + SLICE_GAP / 2} ${size / 2} ${size / 2})`}
                  className={`skill-stack-arc tint-${tint} ${
                    member.kind === "skill" && member.skill.armed
                      ? "is-armed"
                      : ""
                  } ${member.kind === "passive" ? "is-passive" : ""} ${
                    firingSet.has(memberId(member)) ? "is-firing" : ""
                  }`}
                >
                  <circle
                    className="skill-stack-track"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    style={{
                      strokeWidth: stroke,
                      strokeDasharray: `${arc} ${circumference}`,
                    }}
                  />
                  <circle
                    className="skill-stack-fill"
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    style={{
                      strokeWidth: stroke,
                      strokeDasharray: `${arc} ${circumference}`,
                      strokeDashoffset: arc * (1 - fraction),
                    }}
                  />
                </g>
              );
            })}
          </svg>
          <span className="skill-ring-icon skill-stack-icon">{icon}</span>
        </span>
        <span className="skill-stack-count" aria-hidden="true">
          {members.length}
        </span>
      </button>
      <div className="skill-stack-members">
        {custom && (
          <div className="skill-group-head">
            {editing ? (
              <form
                className="skill-group-rename-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  commitRename();
                }}
              >
                <input
                  type="text"
                  className="skill-group-rename-input"
                  aria-label="Group name"
                  value={draftName}
                  maxLength={SKILL_GROUP_NAME_LIMIT}
                  autoFocus
                  onChange={(event) => setDraftName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.stopPropagation();
                      setDraftName(label);
                      setEditing(false);
                    }
                  }}
                />
                <button type="submit" className="skill-group-btn">
                  Save
                </button>
              </form>
            ) : (
              <>
                <strong className="skill-group-title">{label}</strong>
                <div className="skill-group-actions">
                  <button
                    type="button"
                    className="skill-group-btn"
                    aria-label={`Rename ${label}`}
                    title="Rename group"
                    onClick={() => setEditing(true)}
                  >
                    <Pencil size={11} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="skill-group-btn"
                    aria-label={`Ungroup ${label}`}
                    title="Ungroup skills"
                    onClick={() => {
                      setOpen(false);
                      onUngroup?.(stackId);
                    }}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </div>
              </>
            )}
          </div>
        )}
        <div className="skill-stack-row">
          {members.map((member) => (
            <MemberCircle
              key={memberId(member)}
              member={member}
              active={firingSet.has(memberId(member))}
              draggable={custom && member.kind === "skill"}
              isDragging={
                custom &&
                member.kind === "skill" &&
                draggedSkillId === member.skill.id
              }
              onDragStartSkill={onDragStartSkill}
              onDragEndSkill={onDragEndSkill}
              onRemoveFromGroup={
                custom && member.kind === "skill" ? onRemoveMember : undefined
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function GroupCircles({ stackId, label, icon, members, firingSet }) {
  if (!members.length) return null;
  if (members.length === 1)
    return (
      <MemberCircle
        member={members[0]}
        active={firingSet.has(memberId(members[0]))}
      />
    );
  return (
    <SkillStack
      stackId={stackId}
      label={label}
      icon={icon}
      members={members}
      firingSet={firingSet}
    />
  );
}

export default function SkillBar({
  progress,
  firing = [],
  phase = "idle",
  autoRoll = false,
  autoRollState = "off",
  onToggleAutoRoll,
  className = "",
}) {
  const { settings, update } = useSettings();
  const collapsed = settings.skillBarCollapsed;
  const savedGroups = parseSkillGroups(settings.skillGroups);
  const itemsId = useId();
  const [open, setOpen] = useState(false);
  const [draggedSkillId, setDraggedSkillId] = useState("");
  const [dropTarget, setDropTarget] = useState("");
  const dock = useRef(null);
  const summary = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event) => {
      if (!summary.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        summary.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  useLayoutEffect(() => {
    const node = dock.current;
    const root = document.documentElement;
    if (!node) {
      root.style.setProperty("--skill-dock-height", "0px");
      return;
    }
    const header = document.querySelector(".header");
    const warning = document.querySelector(".progress-warning");
    const media = matchMedia("(max-width: 760px)");
    const align = () => {
      node.style.setProperty(
        "--skill-dock-top",
        `${Math.max(header?.getBoundingClientRect().bottom ?? 58, warning?.getBoundingClientRect().bottom ?? 0) + 6}px`,
      );
      const rect = node.getBoundingClientRect();
      node.style.setProperty("--rack-panel-top", `${rect.bottom + 8}px`);
      root.style.setProperty(
        "--skill-dock-height",
        `${media.matches && rect.height ? rect.height + 12 : 0}px`,
      );
    };
    const observer = new ResizeObserver(align);
    observer.observe(node);
    if (header) observer.observe(header);
    if (warning) observer.observe(warning);
    window.addEventListener("scroll", align, { passive: true });
    media.addEventListener("change", align);
    align();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", align);
      media.removeEventListener("change", align);
      root.style.setProperty("--skill-dock-height", "0px");
    };
  }, [progress, collapsed, savedGroups.length]);
  if (!progress) return null;
  const report = rackReport(progress, gameNow());
  const equipped = report.equipped
    .map((entry) => ({
      ...entry,
      equipped: true,
      definition: skillById.get(entry.id),
    }))
    .filter((entry) => entry.definition);
  const companionSkills = (report.unlocked ?? [])
    .filter((entry) => !entry.equipped)
    .map((entry) => ({ ...entry, definition: skillById.get(entry.id) }))
    .filter((entry) => entry.definition?.petId);
  const allSkills = [...equipped, ...companionSkills];
  const passives = report.passives ?? [];
  const hasAutoRoll = (progress.owned ?? []).includes("auto-roll");
  if (
    !allSkills.length &&
    !passives.length &&
    !report.flywheel.owned &&
    !hasAutoRoll
  )
    return null;
  const firingSet = new Set(firing);
  const armedCount = report.armed.length + passives.length;
  const petPassive = passives.find((passive) => passive.kind === "pet") ?? null;
  const petSkill = allSkills.find((skill) => skill.definition?.petId) ?? null;
  const petMembers = [
    ...(petPassive ? [{ kind: "passive", passive: petPassive }] : []),
    ...(petSkill ? [{ kind: "skill", skill: petSkill }] : []),
  ];
  const rebirthMembers = [
    ...passives
      .filter((passive) => passive.kind !== "pet")
      .map((passive) => ({ kind: "passive", passive })),
    ...allSkills
      .filter(
        (skill) =>
          !skill.definition?.petId && skill.definition?.source === "rebirth",
      )
      .map((skill) => ({ kind: "skill", skill })),
  ];
  const allLooseSkills = allSkills.filter(
    (skill) =>
      !skill.definition?.petId && skill.definition?.source !== "rebirth",
  );
  const looseSkillMap = new Map(allLooseSkills.map((s) => [s.id, s]));

  const activeCustomGroups = [];
  const groupedSkillIds = new Set();
  for (const group of savedGroups) {
    const present = group.skills
      .map((id) => looseSkillMap.get(id))
      .filter(Boolean);
    if (present.length >= 2) {
      activeCustomGroups.push({
        id: group.id,
        name: group.name,
        members: present.map((skill) => ({ kind: "skill", skill })),
      });
      for (const s of present) groupedSkillIds.add(s.id);
    }
  }
  const ungroupedLooseSkills = allLooseSkills.filter(
    (skill) => !groupedSkillIds.has(skill.id),
  );
  const isDraggingGroupedSkill =
    Boolean(draggedSkillId) && groupedSkillIds.has(draggedSkillId);

  const handleDropAction = (incomingId, target) => {
    const srcId = incomingId || draggedSkillId;
    setDraggedSkillId("");
    setDropTarget("");
    if (!srcId) return;
    const nextGroups = applySkillDropToGroups(savedGroups, srcId, target);
    update({ skillGroups: nextGroups });
  };

  const petId = petPassive?.petId ?? petSkill?.definition?.petId ?? null;
  return (
    <div
      ref={dock}
      className={`skill-bar ${collapsed ? "is-collapsed" : ""} ${draggedSkillId ? "is-dragging-active" : ""} ${className}`}
      role="group"
      aria-label="Skills"
      onDragOver={
        isDraggingGroupedSkill
          ? (event) => {
              event.preventDefault();
            }
          : undefined
      }
      onDrop={
        isDraggingGroupedSkill
          ? (event) => {
              event.preventDefault();
              let id = "";
              try {
                id = event.dataTransfer.getData("text/plain");
              } catch {}
              handleDropAction(id, { kind: "ungroup" });
            }
          : undefined
      }
    >
      <button
        type="button"
        className="skill-rack-toggle"
        aria-expanded={!collapsed}
        aria-controls={itemsId}
        aria-label={collapsed ? "Expand skills" : "Collapse skills"}
        title={collapsed ? "Expand skills" : "Collapse skills"}
        onClick={() => {
          setOpen(false);
          update({ skillBarCollapsed: !collapsed });
        }}
      >
        <span className="skill-rack-collapsed-copy">
          Skills <span>{report.armed.length} ready</span>
        </span>
        {collapsed ? <ChevronDown size={17} /> : <ChevronUp size={17} />}
      </button>

      <div className="skill-bar-items" id={itemsId} key={String(collapsed)}>
        {activeCustomGroups.map((group) => (
          <SkillStack
            key={group.id}
            stackId={group.id}
            label={group.name}
            icon={<Layers size={15} aria-hidden="true" />}
            members={group.members}
            firingSet={firingSet}
            custom
            isDropTarget={dropTarget === `group:${group.id}`}
            draggedSkillId={draggedSkillId}
            onDragStartSkill={(id) => setDraggedSkillId(id)}
            onDragEndSkill={() => {
              setDraggedSkillId("");
              setDropTarget("");
            }}
            onDragOverGroup={(gid) => setDropTarget(`group:${gid}`)}
            onDragLeaveGroup={(gid) => {
              if (dropTarget === `group:${gid}`) setDropTarget("");
            }}
            onDropOnGroup={(incomingId, gid) =>
              handleDropAction(incomingId, { kind: "group", groupId: gid })
            }
            onRenameGroup={(gid, name) =>
              update({ skillGroups: renameSkillGroup(savedGroups, gid, name) })
            }
            onUngroup={(gid) =>
              update({ skillGroups: ungroupSkillGroup(savedGroups, gid) })
            }
            onRemoveMember={(skillId) =>
              update({
                skillGroups: applySkillDropToGroups(savedGroups, skillId, {
                  kind: "ungroup",
                }),
              })
            }
          />
        ))}
        {ungroupedLooseSkills.map((skill) => {
          const groupTargets = [
            ...activeCustomGroups.map((group) => ({
              key: `group:${group.id}`,
              label: `Add to ${group.name}`,
              target: { kind: "group", groupId: group.id },
            })),
            ...ungroupedLooseSkills
              .filter((other) => other.id !== skill.id)
              .map((other) => ({
                key: `skill:${other.id}`,
                label: `Group with ${other.name}`,
                target: { kind: "skill", skillId: other.id },
              })),
          ];
          return (
            <SkillCircle
              key={skill.id}
              skill={skill}
              active={firingSet.has(skill.id)}
              draggable={allLooseSkills.length >= 2}
              isDragging={draggedSkillId === skill.id}
              isDropTarget={
                dropTarget === `skill:${skill.id}` &&
                draggedSkillId !== skill.id
              }
              groupTargets={groupTargets}
              onDragStartSkill={(id) => setDraggedSkillId(id)}
              onDragEndSkill={() => {
                setDraggedSkillId("");
                setDropTarget("");
              }}
              onDragOverSkill={(tid) => {
                if (draggedSkillId && draggedSkillId !== tid) {
                  setDropTarget(`skill:${tid}`);
                }
              }}
              onDragLeaveSkill={(tid) => {
                if (dropTarget === `skill:${tid}`) setDropTarget("");
              }}
              onDropOnSkill={(incomingId, tid) =>
                handleDropAction(incomingId, { kind: "skill", skillId: tid })
              }
              onQuickGroup={(srcId, target) => handleDropAction(srcId, target)}
            />
          );
        })}
        <GroupCircles
          stackId="pet"
          label="Pet"
          icon={
            petId ? (
              <CreatureIcon pet={petId} size={17} aria-hidden="true" />
            ) : (
              <SkillIcon icon="trail" size={17} aria-hidden="true" />
            )
          }
          members={petMembers}
          firingSet={firingSet}
        />
        <GroupCircles
          stackId="rebirth"
          label="Rebirth"
          icon={<LegendMark size={17} aria-hidden="true" />}
          members={rebirthMembers}
          firingSet={firingSet}
        />
        {report.flywheel.owned && (
          <div
            className={`skill-slot skill-flywheel ${report.flywheel.ready ? "is-armed" : ""} ${firingSet.has("flywheel") ? "is-firing" : ""}`}
            key="flywheel"
            data-skill="flywheel"
            tabIndex={0}
            aria-label={`Flywheel, ${report.flywheel.charge} of ${report.flywheel.required} rolls charged. ${
              report.flywheel.ready
                ? "The next roll has no cooldown; the full reveal still plays."
                : "Completed online rolls charge it. Offline rolls do not count."
            }`}
          >
            <ChargeRing
              fraction={
                report.flywheel.required
                  ? report.flywheel.charge / report.flywheel.required
                  : 0
              }
              tint="steel"
            >
              <CoreMark size={18} aria-hidden="true" />
            </ChargeRing>
            {report.flywheel.ready && (
              <span className="skill-contribution" aria-hidden="true">
                no cooldown
              </span>
            )}
            <span className="skill-tooltip" role="tooltip">
              <strong>Flywheel</strong>
              <span className="skill-tooltip-effect">
                {report.flywheel.ready
                  ? "Next roll has no cooldown"
                  : "Charge it to make a roll free"}
              </span>
              <span className="skill-tooltip-meta">
                {report.flywheel.charge} / {report.flywheel.required} online
                rolls
              </span>
              <span className="skill-tooltip-state">
                {report.flywheel.ready
                  ? "Ready — fires on your next roll"
                  : "Charging"}
              </span>
            </span>
            <progress
              className="sr-only"
              aria-label="Flywheel charge"
              value={report.flywheel.charge}
              max={report.flywheel.required}
            />
          </div>
        )}

        {hasAutoRoll && (
          <button
            type="button"
            role="switch"
            aria-checked={autoRoll}
            aria-label="Auto-Roll"
            className={`skill-slot skill-ability auto-roll-control tint-cyan is-${autoRollState}`}
            data-skill="auto-roll"
            onClick={onToggleAutoRoll}
          >
            <ChargeRing fraction={autoRoll ? 1 : 0} tint="cyan">
              <AutomationMark size={17} aria-hidden="true" />
            </ChargeRing>
            {autoRoll && (
              <span className="skill-contribution" aria-hidden="true">
                auto
              </span>
            )}
            <span className="skill-tooltip" role="tooltip">
              <strong>Auto-Roll</strong>
              <span className="skill-tooltip-effect">
                {AUTO_ROLL_COPY[autoRollState] ?? AUTO_ROLL_COPY.off}
              </span>
              <span className="skill-tooltip-meta">
                Click to {autoRoll ? "turn it off" : "turn it on"} · identical
                odds, reveal and cooldown
              </span>
              <span className="skill-tooltip-state">
                {autoRoll ? "Active" : "Standby"}
              </span>
            </span>
          </button>
        )}

        <button
          type="button"
          ref={summary}
          className={`skill-summary ${open ? "is-open" : ""} ${armedCount ? "is-armed" : ""}`}
          aria-expanded={open}
          aria-label={`Rack summary. ${armedCount} armed. Next roll: ${
            report.next.chips.join(", ") || "no charged effects"
          }.`}
          onClick={() => setOpen((value) => !value)}
        >
          <span aria-hidden="true">Σ</span>
          {!!armedCount && (
            <span className="skill-summary-count" aria-hidden="true">
              {armedCount}
            </span>
          )}
          <span className="rack-panel" role="tooltip">
            <strong>Your rack, added up</strong>
            <span className="rack-panel-row">
              <span>Rack</span>
              <span>
                {report.used} / {report.slots} slots
                {report.flywheel.owned ? " · Flywheel" : ""}
                {hasAutoRoll ? " · Auto-Roll" : ""}
              </span>
            </span>
            {report.warnings?.length ? (
              <ul
                className="skill-rack-warnings"
                aria-label="Skill combination warnings"
              >
                {report.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            ) : null}
            {report.next.chips.length ? (
              <>
                <span className="rack-panel-label">Next roll gets</span>
                <span className="rack-chips">
                  {report.next.chips.map((chip) => (
                    <span className="rack-chip" key={chip}>
                      {chip}
                    </span>
                  ))}
                </span>
              </>
            ) : (
              <span className="rack-panel-empty">
                Nothing charged right now. Rolling online fills these circles.
              </span>
            )}
            <span className="rack-panel-label">Banked EP multiplier</span>
            <span className="rack-panel-row">
              <span>Total</span>
              <strong>
                ×{Number(report.next.walletMultiplier.toFixed(2))}
              </strong>
            </span>
            {report.next.walletParts.map((part) => (
              <span className="rack-panel-row is-part" key={part.id}>
                <span>{part.label}</span>
                <span>
                  {part.additiveSkill
                    ? `+${Math.round((part.value - 1) * 100)}%`
                    : `×${Number(part.value.toFixed(2))}`}
                </span>
              </span>
            ))}
            {!report.next.walletParts.length && (
              <span className="rack-panel-empty">
                A companion or a wallet skill raises this.
              </span>
            )}
            <span className="rack-panel-label">Skills</span>
            {allSkills.length ? (
              allSkills.map((skill) => (
                <span className="rack-panel-row" key={skill.id}>
                  <span>{skill.name}</span>
                  <span>
                    {skill.chip} · {skill.charge}/{skill.charges}
                    {!skill.equipped ? " (companion)" : ""}
                  </span>
                </span>
              ))
            ) : (
              <span className="rack-panel-empty">No skills equipped.</span>
            )}
            {phase !== "idle" &&
              equipped.some((skill) => firingSet.has(skill.id)) && (
                <span className="rack-panel-firing">Firing on this roll</span>
              )}
          </span>
        </button>
      </div>
    </div>
  );
}
