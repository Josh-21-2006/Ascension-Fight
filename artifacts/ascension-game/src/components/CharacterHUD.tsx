import React from "react";
import { Character, CLASS_DEFS } from "../game/types";
import { getCardLabel, getCardColor } from "../game/cards";

interface CharacterHUDProps {
  character: Character;
  isSelected: boolean;
  isCurrentTeam: boolean;
  phase: string;
  compact?: boolean;
  onSelect: () => void;
  onCardClick?: (cardId: string) => void;
}

export function CharacterHUD({ character, isSelected, isCurrentTeam, phase, compact, onSelect, onCardClick }: CharacterHUDProps) {
  const teamColor = character.team === "toneri" ? "#2563eb" : "#dc2626";
  const hpPct = character.hp / character.maxHp;
  const hpColor = hpPct > 0.5 ? "#22c55e" : hpPct > 0.25 ? "#f59e0b" : "#ef4444";
  const classDef = CLASS_DEFS[character.charClass];

  if (!character.isAlive) {
    return (
      <div style={{ background: "#0a0a12", border: "1px solid #1a1a2a", borderRadius: 6, padding: "4px 8px", opacity: 0.4 }}>
        <div style={{ color: "#4b5563", fontFamily: "monospace", fontSize: 10 }}>💀 {character.name}</div>
      </div>
    );
  }

  if (compact && !isSelected) {
    // Slim card: just name, HP bar, and key stats
    return (
      <div onClick={isCurrentTeam ? onSelect : undefined} style={{
        background: "#0c0c18", border: `1.5px solid ${isCurrentTeam ? teamColor + "44" : "#1a1a2a"}`,
        borderRadius: 6, padding: "5px 8px", cursor: isCurrentTeam ? "pointer" : "default",
        transition: "all 0.15s", userSelect: "none",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
          <span style={{ color: teamColor, fontSize: 11, fontFamily: "monospace", fontWeight: "bold" }}>
            {classDef.icon} {character.name}
          </span>
          <span style={{ color: hpColor, fontSize: 10, fontFamily: "monospace" }}>{character.hp}/{character.maxHp}</span>
        </div>
        <div style={{ background: "#111", borderRadius: 2, height: 4, overflow: "hidden", marginBottom: 3 }}>
          <div style={{ width: `${hpPct * 100}%`, height: "100%", background: hpColor, transition: "width 0.3s" }} />
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          <MiniStat label="AP" value={character.ap} color="#ef4444" />
          <MiniStat label="DP" value={character.dp + character.tempDp} color="#3b82f6" />
          <MiniStat label="MP" value={character.mp} color="#22c55e" />
          {character.inventory.length > 0 && (
            <span style={{ color: "#4b5563", fontSize: 8, alignSelf: "center", marginLeft: 2, fontFamily: "monospace" }}>
              [{character.inventory.length}]
            </span>
          )}
        </div>
      </div>
    );
  }

  // Full card
  return (
    <div onClick={isCurrentTeam ? onSelect : undefined} style={{
      background: isSelected ? "rgba(255,255,255,0.05)" : "#0c0c18",
      border: `1.5px solid ${isSelected ? teamColor : isCurrentTeam ? teamColor + "44" : "#1a1a2a"}`,
      borderRadius: 7, padding: "8px 10px", cursor: isCurrentTeam ? "pointer" : "default",
      transition: "all 0.15s", userSelect: "none",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
        <div>
          <span style={{ color: teamColor, fontWeight: "bold", fontSize: 12, fontFamily: "monospace" }}>
            {classDef.icon} {character.name}
          </span>
          <div style={{ color: "#4b5563", fontSize: 9, fontFamily: "monospace" }}>
            {classDef.name} · R{character.row}{["L","C","R"][character.col]}
          </div>
        </div>
        <span style={{ color: hpColor, fontSize: 10, fontFamily: "monospace", fontWeight: "bold" }}>
          {character.hp}/{character.maxHp}
        </span>
      </div>
      <div style={{ background: "#111", borderRadius: 3, height: 5, overflow: "hidden", marginBottom: 4 }}>
        <div style={{ width: `${hpPct * 100}%`, height: "100%", background: hpColor, borderRadius: 3, transition: "width 0.3s" }} />
      </div>
      <div style={{ display: "flex", gap: 5, marginBottom: 6 }}>
        <Stat label="AP" value={character.ap} color="#ef4444" />
        <Stat label="DP" value={character.dp + character.tempDp} color="#3b82f6" />
        <Stat label="MP" value={character.mp} color="#22c55e" />
        {character.tempDp > 0 && (
          <span style={{ color: "#60a5fa", fontSize: 8, alignSelf: "center" }}>+{character.tempDp}DP</span>
        )}
      </div>
      <div>
        <div style={{ color: "#374151", fontSize: 8, marginBottom: 2, fontFamily: "monospace" }}>
          INV [{character.inventory.length}/4]
        </div>
        <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
          {character.inventory.map(card => (
            <button key={card.id} onClick={e => { e.stopPropagation(); onCardClick?.(card.id); }} style={{
              background: getCardColor(card.type) + "25", border: `1px solid ${getCardColor(card.type)}66`,
              borderRadius: 3, padding: "1px 5px", color: getCardColor(card.type), fontSize: 9,
              fontFamily: "monospace", cursor: onCardClick ? "pointer" : "default",
            }}
              onMouseEnter={e => { if (onCardClick) (e.currentTarget as HTMLButtonElement).style.background = getCardColor(card.type) + "44"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = getCardColor(card.type) + "25"; }}
            >
              {getCardLabel(card)}
            </button>
          ))}
          {Array.from({ length: 4 - character.inventory.length }).map((_, i) => (
            <div key={i} style={{ border: "1px dashed #1f2937", borderRadius: 3, padding: "1px 6px", color: "#1f2937", fontSize: 9, fontFamily: "monospace" }}>—</div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ background: color + "15", border: `1px solid ${color}44`, borderRadius: 3, padding: "1px 6px", display: "flex", flexDirection: "column", alignItems: "center", minWidth: 28 }}>
      <span style={{ color: "#555", fontSize: 7, fontFamily: "monospace" }}>{label}</span>
      <span style={{ color, fontSize: 12, fontWeight: "bold", fontFamily: "monospace" }}>{value}</span>
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ display: "flex", gap: 2, alignItems: "center" }}>
      <span style={{ color: "#4b5563", fontSize: 8, fontFamily: "monospace" }}>{label}:</span>
      <span style={{ color, fontSize: 9, fontWeight: "bold", fontFamily: "monospace" }}>{value}</span>
    </div>
  );
}
