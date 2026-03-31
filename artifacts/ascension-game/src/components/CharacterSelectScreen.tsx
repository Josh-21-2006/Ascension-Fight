import React, { useState } from "react";
import { CharClass, CLASS_DEFS, Team } from "../game/types";

interface CharacterSelectScreenProps {
  onConfirm: (toneriPicks: CharClass[], kolanPicks: CharClass[]) => void;
}

const CLASS_ORDER: CharClass[] = ["scout", "warrior", "mage"];

function TeamPicker({
  team,
  picks,
  onPick,
  onRemove,
  locked,
}: {
  team: Team;
  picks: CharClass[];
  onPick: (cls: CharClass) => void;
  onRemove: (index: number) => void;
  locked: boolean;
}) {
  const teamColor = team === "toneri" ? "#2563eb" : "#dc2626";
  const teamLabel = team === "toneri" ? "🔵 Team Toneri" : "🔴 Team Kolan";

  return (
    <div
      style={{
        background: "#0a0a1a",
        border: `2px solid ${teamColor}55`,
        borderRadius: 12,
        padding: "20px",
        width: 320,
        opacity: locked ? 0.55 : 1,
        transition: "opacity 0.3s",
      }}
    >
      <div
        style={{
          color: teamColor,
          fontWeight: "bold",
          fontSize: 18,
          marginBottom: 16,
          fontFamily: "monospace",
          textAlign: "center",
          letterSpacing: 2,
        }}
      >
        {teamLabel}
      </div>

      {/* Class choices */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ color: "#6b7280", fontSize: 11, marginBottom: 10, fontFamily: "monospace" }}>
          SELECT YOUR ROSTER (pick 3, duplicates allowed):
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {CLASS_ORDER.map(cls => {
            const def = CLASS_DEFS[cls];
            const canAdd = picks.length < 3 && !locked;
            return (
              <button
                key={cls}
                onClick={() => canAdd && onPick(cls)}
                disabled={!canAdd}
                style={{
                  background: canAdd ? "#111827" : "#0a0a14",
                  border: `1px solid ${canAdd ? teamColor + "55" : "#1f2937"}`,
                  borderRadius: 8,
                  padding: "10px 14px",
                  cursor: canAdd ? "pointer" : "not-allowed",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  transition: "all 0.15s",
                  textAlign: "left",
                }}
                onMouseEnter={e => {
                  if (canAdd) (e.currentTarget as HTMLButtonElement).style.background = "#1f2937";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.background = canAdd ? "#111827" : "#0a0a14";
                }}
              >
                <span style={{ fontSize: 22 }}>{def.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ color: canAdd ? "#e5e7eb" : "#4b5563", fontWeight: "bold", fontSize: 13, fontFamily: "monospace" }}>
                    {def.name}
                  </div>
                  <div style={{ color: "#6b7280", fontSize: 10, fontFamily: "monospace" }}>
                    HP:{def.hp} AP:{def.ap} DP:{def.dp} MP:{def.mp}
                  </div>
                  <div style={{ color: "#4b5563", fontSize: 9, marginTop: 2 }}>
                    {def.flavor}
                  </div>
                </div>
                {canAdd && (
                  <div
                    style={{
                      color: teamColor,
                      fontSize: 20,
                      fontWeight: "bold",
                      lineHeight: 1,
                    }}
                  >
                    +
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Current picks */}
      <div>
        <div style={{ color: "#6b7280", fontSize: 11, marginBottom: 8, fontFamily: "monospace" }}>
          SELECTED TEAM ({picks.length}/3):
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {picks.map((cls, i) => {
            const def = CLASS_DEFS[cls];
            return (
              <div
                key={i}
                style={{
                  background: teamColor + "15",
                  border: `1px solid ${teamColor}44`,
                  borderRadius: 6,
                  padding: "6px 12px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ color: "#e5e7eb", fontSize: 12, fontFamily: "monospace" }}>
                  {def.icon} {def.name} #{i + 1}
                </span>
                {!locked && (
                  <button
                    onClick={() => onRemove(i)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#6b7280",
                      cursor: "pointer",
                      fontSize: 14,
                      padding: "0 4px",
                      lineHeight: 1,
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
          {Array.from({ length: 3 - picks.length }).map((_, i) => (
            <div
              key={i}
              style={{
                border: `1px dashed #1f2937`,
                borderRadius: 6,
                padding: "6px 12px",
                color: "#374151",
                fontSize: 12,
                fontFamily: "monospace",
              }}
            >
              — empty slot —
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CharacterSelectScreen({ onConfirm }: CharacterSelectScreenProps) {
  const [toneriPicks, setToneriPicks] = useState<CharClass[]>([]);
  const [kolanPicks, setKolanPicks] = useState<CharClass[]>([]);
  const [toneriLocked, setToneriLocked] = useState(false);

  const handleToneriPick = (cls: CharClass) => {
    if (toneriPicks.length < 3) setToneriPicks(prev => [...prev, cls]);
  };

  const handleKolanPick = (cls: CharClass) => {
    if (kolanPicks.length < 3) setKolanPicks(prev => [...prev, cls]);
  };

  const handleToneriRemove = (idx: number) => {
    setToneriPicks(prev => prev.filter((_, i) => i !== idx));
  };

  const handleKolanRemove = (idx: number) => {
    setKolanPicks(prev => prev.filter((_, i) => i !== idx));
  };

  const handleLockToneri = () => {
    if (toneriPicks.length === 3) setToneriLocked(true);
  };

  const handleStart = () => {
    if (toneriPicks.length === 3 && kolanPicks.length === 3) {
      onConfirm(toneriPicks, kolanPicks);
    }
  };

  const step = !toneriLocked ? 1 : 2;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#050510",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
        fontFamily: "monospace",
      }}
    >
      {/* Title */}
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{ color: "#7c3aed", fontSize: 28, fontWeight: "bold", letterSpacing: 4, marginBottom: 6 }}>
          ASCENSION
        </div>
        <div style={{ color: "#4b5563", fontSize: 13, letterSpacing: 2 }}>
          BATTLE OF THE GUARDIAN
        </div>
        <div style={{ color: "#1f2937", margin: "16px 0", fontSize: 18 }}>
          ────────────────────────
        </div>
        <div style={{ color: "#9ca3af", fontSize: 14 }}>
          {step === 1 ? "🔵 Team Toneri — Select your roster" : "🔴 Team Kolan — Select your roster"}
        </div>
      </div>

      {/* Pickers */}
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center", alignItems: "flex-start" }}>
        <div>
          <TeamPicker
            team="toneri"
            picks={toneriPicks}
            onPick={handleToneriPick}
            onRemove={handleToneriRemove}
            locked={toneriLocked}
          />
          {!toneriLocked && (
            <button
              onClick={handleLockToneri}
              disabled={toneriPicks.length < 3}
              style={{
                width: "100%",
                marginTop: 12,
                background: toneriPicks.length === 3 ? "#1d4ed8" : "#0a0a14",
                border: `1px solid ${toneriPicks.length === 3 ? "#3b82f6" : "#1f2937"}`,
                borderRadius: 8,
                padding: "10px",
                color: toneriPicks.length === 3 ? "white" : "#374151",
                fontSize: 13,
                cursor: toneriPicks.length === 3 ? "pointer" : "not-allowed",
                fontFamily: "monospace",
                fontWeight: "bold",
                transition: "all 0.2s",
              }}
            >
              {toneriPicks.length < 3 ? `Select ${3 - toneriPicks.length} more...` : "✓ Confirm Toneri Roster →"}
            </button>
          )}
          {toneriLocked && (
            <div style={{ marginTop: 10, color: "#22c55e", textAlign: "center", fontSize: 12 }}>
              ✓ Toneri roster locked!
            </div>
          )}
        </div>

        <div>
          <TeamPicker
            team="kolan"
            picks={kolanPicks}
            onPick={handleKolanPick}
            onRemove={handleKolanRemove}
            locked={!toneriLocked}
          />
          {toneriLocked && (
            <button
              onClick={handleStart}
              disabled={kolanPicks.length < 3}
              style={{
                width: "100%",
                marginTop: 12,
                background: kolanPicks.length === 3 ? "#b91c1c" : "#0a0a14",
                border: `1px solid ${kolanPicks.length === 3 ? "#ef4444" : "#1f2937"}`,
                borderRadius: 8,
                padding: "10px",
                color: kolanPicks.length === 3 ? "white" : "#374151",
                fontSize: 13,
                cursor: kolanPicks.length === 3 ? "pointer" : "not-allowed",
                fontFamily: "monospace",
                fontWeight: "bold",
                transition: "all 0.2s",
              }}
            >
              {kolanPicks.length < 3 ? `Select ${3 - kolanPicks.length} more...` : "⚔️ Begin Battle!"}
            </button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div
        style={{
          marginTop: 32,
          display: "flex",
          gap: 24,
          flexWrap: "wrap",
          justifyContent: "center",
          color: "#374151",
          fontSize: 11,
        }}
      >
        <span>🏹 Scout — Speed striker</span>
        <span>⚔️ Warrior — Frontline tank</span>
        <span>🔮 Mage — Glass cannon</span>
      </div>
    </div>
  );
}
