import React from "react";
import { Character } from "../game/types";
import { getCardLabel, getCardColor } from "../game/cards";

interface CharacterHUDProps {
  character: Character;
  isSelected: boolean;
  isCurrentTeam: boolean;
  phase: string;
  onSelect: () => void;
  onCardClick?: (cardId: string) => void;
  showCards?: boolean;
}

export function CharacterHUD({
  character,
  isSelected,
  isCurrentTeam,
  phase,
  onSelect,
  onCardClick,
  showCards = false,
}: CharacterHUDProps) {
  const teamColor = character.team === "toneri" ? "#3b82f6" : "#ef4444";
  const hpPercent = character.hp / character.maxHp;
  const hpColor = hpPercent > 0.5 ? "#22c55e" : hpPercent > 0.25 ? "#f59e0b" : "#ef4444";

  // Health bar: 5 characters wide
  const filledBars = Math.ceil(hpPercent * 5);
  const healthBar = "█".repeat(filledBars) + "░".repeat(5 - filledBars);

  if (!character.isAlive) {
    return (
      <div
        style={{
          background: "#111",
          border: "1px solid #333",
          borderRadius: 8,
          padding: "8px 10px",
          opacity: 0.4,
        }}
      >
        <div style={{ color: "#666", fontFamily: "monospace", fontSize: 12 }}>
          💀 {character.name} — Defeated
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={isCurrentTeam ? onSelect : undefined}
      style={{
        background: isSelected ? "rgba(255,255,255,0.08)" : "#111827",
        border: `2px solid ${isSelected ? teamColor : isCurrentTeam ? teamColor + "66" : "#333"}`,
        borderRadius: 8,
        padding: "10px 12px",
        cursor: isCurrentTeam ? "pointer" : "default",
        transition: "all 0.15s",
        userSelect: "none",
      }}
    >
      {/* Name + team */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ color: teamColor, fontWeight: "bold", fontSize: 13, fontFamily: "monospace" }}>
          {character.name}
        </span>
        <span style={{ color: "#888", fontSize: 10 }}>
          R{character.row}{["L","C","R"][character.col]}
        </span>
      </div>

      {/* Health bar */}
      <div style={{ marginBottom: 6 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
          <span style={{ color: "#aaa", fontSize: 10, fontFamily: "monospace" }}>HP</span>
          <span style={{ color: hpColor, fontSize: 10, fontFamily: "monospace" }}>
            {character.hp}/{character.maxHp}
          </span>
        </div>
        <div
          style={{
            background: "#222",
            borderRadius: 4,
            height: 8,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${hpPercent * 100}%`,
              height: "100%",
              background: hpColor,
              borderRadius: 4,
              transition: "width 0.3s",
            }}
          />
        </div>
        <div style={{ color: hpColor, fontFamily: "monospace", fontSize: 10, marginTop: 2 }}>
          [{healthBar}]
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
        <StatBadge label="AP" value={character.ap} color="#ef4444" />
        <StatBadge label="DP" value={character.dp + character.tempDp} color="#3b82f6" />
        <StatBadge label="MP" value={character.mp} color="#22c55e" />
        {character.tempDp > 0 && (
          <span style={{ color: "#60a5fa", fontSize: 9, alignSelf: "center" }}>
            +{character.tempDp}DP
          </span>
        )}
      </div>

      {/* Inventory */}
      <div>
        <div style={{ color: "#666", fontSize: 9, marginBottom: 3, fontFamily: "monospace" }}>
          INVENTORY [{character.inventory.length}/4]
        </div>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {character.inventory.map(card => (
            <button
              key={card.id}
              onClick={e => {
                e.stopPropagation();
                onCardClick?.(card.id);
              }}
              style={{
                background: getCardColor(card.type) + "33",
                border: `1px solid ${getCardColor(card.type)}`,
                borderRadius: 4,
                padding: "2px 6px",
                color: getCardColor(card.type),
                fontSize: 10,
                fontFamily: "monospace",
                cursor: onCardClick ? "pointer" : "default",
                transition: "background 0.1s",
              }}
              onMouseEnter={e => {
                if (onCardClick) (e.currentTarget as HTMLButtonElement).style.background = getCardColor(card.type) + "55";
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.background = getCardColor(card.type) + "33";
              }}
            >
              {getCardLabel(card)}
            </button>
          ))}
          {Array.from({ length: 4 - character.inventory.length }).map((_, i) => (
            <div
              key={i}
              style={{
                border: "1px dashed #333",
                borderRadius: 4,
                padding: "2px 8px",
                color: "#333",
                fontSize: 10,
                fontFamily: "monospace",
              }}
            >
              —
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatBadge({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      style={{
        background: color + "1a",
        border: `1px solid ${color}55`,
        borderRadius: 4,
        padding: "2px 6px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        minWidth: 32,
      }}
    >
      <span style={{ color: "#888", fontSize: 8, fontFamily: "monospace" }}>{label}</span>
      <span style={{ color, fontSize: 13, fontWeight: "bold", fontFamily: "monospace" }}>{value}</span>
    </div>
  );
}
