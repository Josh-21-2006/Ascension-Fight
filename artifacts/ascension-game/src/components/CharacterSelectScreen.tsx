import React, { useState } from "react";
import { CharClass, CLASS_DEFS, Team, GameMode } from "../game/types";
import { HowToPlayOverlay } from "./HowToPlayOverlay";

interface CharacterSelectScreenProps {
  onConfirm: (toneriPicks: CharClass[], kolanPicks: CharClass[], mode: GameMode) => void;
}

const CLASS_ORDER: CharClass[] = ["scout", "warrior", "mage"];
const AI_CLASSES: CharClass[] = ["warrior", "scout", "mage"]; // Anixia's default roster

function TeamPicker({
  team, picks, onPick, onRemove, locked,
}: {
  team: Team; picks: CharClass[]; onPick: (cls: CharClass) => void;
  onRemove: (i: number) => void; locked: boolean;
}) {
  const tc = team === "toneri" ? "#2563eb" : "#dc2626";
  return (
    <div style={{ background: "#0a0a1a", border: `2px solid ${tc}44`, borderRadius: 12, padding: "16px", width: 300, opacity: locked ? 0.5 : 1, transition: "opacity 0.3s" }}>
      <div style={{ color: tc, fontWeight: "bold", fontSize: 16, marginBottom: 12, fontFamily: "monospace", textAlign: "center", letterSpacing: 2 }}>
        {team === "toneri" ? "🔵 Team Toneri" : "🔴 Team Kolan"}
      </div>
      <div style={{ marginBottom: 14 }}>
        <div style={{ color: "#6b7280", fontSize: 10, marginBottom: 8, fontFamily: "monospace" }}>PICK 3 (duplicates ok):</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {CLASS_ORDER.map(cls => {
            const def = CLASS_DEFS[cls];
            const canAdd = picks.length < 3 && !locked;
            return (
              <button key={cls} onClick={() => canAdd && onPick(cls)} disabled={!canAdd} style={{
                background: canAdd ? "#111827" : "#0a0a14", border: `1px solid ${canAdd ? tc + "44" : "#1f2937"}`,
                borderRadius: 8, padding: "8px 12px", cursor: canAdd ? "pointer" : "not-allowed",
                display: "flex", alignItems: "center", gap: 10, textAlign: "left",
              }}>
                <span style={{ fontSize: 18 }}>{def.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ color: canAdd ? "#e5e7eb" : "#4b5563", fontWeight: "bold", fontSize: 12, fontFamily: "monospace" }}>{def.name}</div>
                  <div style={{ color: "#6b7280", fontSize: 9, fontFamily: "monospace" }}>HP:{def.hp} AP:{def.ap} DP:{def.dp} MP:{def.mp}</div>
                </div>
                {canAdd && <span style={{ color: tc, fontSize: 18, fontWeight: "bold" }}>+</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <div style={{ color: "#6b7280", fontSize: 10, marginBottom: 6, fontFamily: "monospace" }}>SELECTED ({picks.length}/3):</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {picks.map((cls, i) => (
            <div key={i} style={{ background: tc + "12", border: `1px solid ${tc}33`, borderRadius: 6, padding: "5px 10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "#e5e7eb", fontSize: 11, fontFamily: "monospace" }}>{CLASS_DEFS[cls].icon} {CLASS_DEFS[cls].name}</span>
              {!locked && <button onClick={() => onRemove(i)} style={{ background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: 14, padding: "0 2px" }}>×</button>}
            </div>
          ))}
          {Array.from({ length: 3 - picks.length }).map((_, i) => (
            <div key={i} style={{ border: "1px dashed #1f2937", borderRadius: 6, padding: "5px 10px", color: "#374151", fontSize: 11, fontFamily: "monospace" }}>— empty —</div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AIPanel() {
  return (
    <div style={{ background: "#0a0a1a", border: "2px solid #4c1d9555", borderRadius: 12, padding: "16px", width: 300 }}>
      <div style={{ color: "#a78bfa", fontWeight: "bold", fontSize: 16, marginBottom: 12, fontFamily: "monospace", textAlign: "center", letterSpacing: 2 }}>🟣 Anixia (AI)</div>
      <div style={{ color: "#4b5563", fontSize: 11, textAlign: "center", marginBottom: 14, lineHeight: 1.6 }}>
        Anixia will command Team Kolan.<br />She has already chosen her warriors.
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        {AI_CLASSES.map((cls, i) => (
          <div key={i} style={{ background: "#4c1d9512", border: "1px solid #4c1d9533", borderRadius: 6, padding: "5px 10px", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 16 }}>{CLASS_DEFS[cls].icon}</span>
            <span style={{ color: "#9ca3af", fontSize: 11, fontFamily: "monospace" }}>{CLASS_DEFS[cls].name}</span>
            <span style={{ color: "#4b5563", fontSize: 9, marginLeft: "auto", fontFamily: "monospace" }}>Hidden</span>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 14, background: "#4c1d9514", border: "1px solid #4c1d9530", borderRadius: 8, padding: "8px 10px" }}>
        <div style={{ color: "#7c3aed", fontSize: 10, fontFamily: "monospace", textAlign: "center", lineHeight: 1.6 }}>
          "I have watched a thousand battles. I know your strategy before you do."
          <br /><span style={{ color: "#4b5563" }}>— Anixia</span>
        </div>
      </div>
    </div>
  );
}

export function CharacterSelectScreen({ onConfirm }: CharacterSelectScreenProps) {
  const [mode, setMode] = useState<GameMode>("vs-ai");
  const [toneriPicks, setToneriPicks] = useState<CharClass[]>([]);
  const [kolanPicks, setKolanPicks] = useState<CharClass[]>([]);
  const [toneriLocked, setToneriLocked] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);

  const handleStart = () => {
    if (mode === "vs-ai") {
      if (toneriPicks.length === 3) onConfirm(toneriPicks, AI_CLASSES, "vs-ai");
    } else {
      if (toneriPicks.length === 3 && kolanPicks.length === 3) onConfirm(toneriPicks, kolanPicks, "vs-player");
    }
  };

  const step = !toneriLocked ? 1 : 2;
  const canStart = mode === "vs-ai" ? toneriPicks.length === 3 : (toneriPicks.length === 3 && kolanPicks.length === 3);

  return (
    <div style={{ minHeight: "100dvh", background: "#050510", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "16px", fontFamily: "monospace" }}>
      {/* Title */}
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
          <div style={{ color: "#7c3aed", fontSize: 24, fontWeight: "bold", letterSpacing: 4 }}>ASCENSION</div>
          <button onClick={() => setShowHowTo(true)} style={{ background: "#1a0a3a", border: "1px solid #4c1d95", borderRadius: "50%", width: 24, height: 24, color: "#a78bfa", fontSize: 13, cursor: "pointer", fontFamily: "monospace", fontWeight: "bold", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>?</button>
        </div>
        <div style={{ color: "#4b5563", fontSize: 11, letterSpacing: 2 }}>BATTLE OF THE GUARDIAN</div>
        <div style={{ color: "#1f2937", margin: "10px 0", fontSize: 14 }}>────────────────────────</div>

        {/* Mode toggle */}
        <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 10 }}>
          <button onClick={() => { setMode("vs-ai"); setToneriLocked(false); setKolanPicks([]); }} style={{
            background: mode === "vs-ai" ? "linear-gradient(135deg, #4c1d95, #7c3aed)" : "#0a0a14",
            border: `1px solid ${mode === "vs-ai" ? "#7c3aed" : "#1f2937"}`,
            borderRadius: 8, padding: "7px 18px", color: mode === "vs-ai" ? "white" : "#6b7280",
            fontSize: 12, cursor: "pointer", fontFamily: "monospace", fontWeight: "bold",
          }}>🟣 VS Anixia (AI)</button>
          <button onClick={() => { setMode("vs-player"); setToneriLocked(false); }} style={{
            background: mode === "vs-player" ? "linear-gradient(135deg, #1d4ed8, #2563eb)" : "#0a0a14",
            border: `1px solid ${mode === "vs-player" ? "#3b82f6" : "#1f2937"}`,
            borderRadius: 8, padding: "7px 18px", color: mode === "vs-player" ? "white" : "#6b7280",
            fontSize: 12, cursor: "pointer", fontFamily: "monospace", fontWeight: "bold",
          }}>👥 VS Player</button>
        </div>

        <div style={{ color: "#9ca3af", fontSize: 12 }}>
          {mode === "vs-ai"
            ? "🔵 Select Team Toneri — Anixia commands Kolan"
            : step === 1 ? "🔵 Team Toneri — Select your roster" : "🔴 Team Kolan — Select your roster"}
        </div>
      </div>

      {/* Pickers */}
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap", justifyContent: "center", alignItems: "flex-start" }}>
        <div>
          <TeamPicker team="toneri" picks={toneriPicks}
            onPick={cls => { if (toneriPicks.length < 3) setToneriPicks(p => [...p, cls]); }}
            onRemove={i => setToneriPicks(p => p.filter((_, idx) => idx !== i))}
            locked={toneriLocked} />
          {!toneriLocked && mode === "vs-player" && (
            <button onClick={() => { if (toneriPicks.length === 3) setToneriLocked(true); }}
              disabled={toneriPicks.length < 3} style={{
                width: "100%", marginTop: 10,
                background: toneriPicks.length === 3 ? "#1d4ed8" : "#0a0a14",
                border: `1px solid ${toneriPicks.length === 3 ? "#3b82f6" : "#1f2937"}`,
                borderRadius: 8, padding: "9px", color: toneriPicks.length === 3 ? "white" : "#374151",
                fontSize: 12, cursor: toneriPicks.length === 3 ? "pointer" : "not-allowed", fontFamily: "monospace", fontWeight: "bold",
              }}>
              {toneriPicks.length < 3 ? `Select ${3 - toneriPicks.length} more…` : "✓ Lock Toneri Roster →"}
            </button>
          )}
        </div>

        {mode === "vs-ai" ? (
          <AIPanel />
        ) : (
          <div>
            <TeamPicker team="kolan" picks={kolanPicks}
              onPick={cls => { if (kolanPicks.length < 3) setKolanPicks(p => [...p, cls]); }}
              onRemove={i => setKolanPicks(p => p.filter((_, idx) => idx !== i))}
              locked={!toneriLocked} />
          </div>
        )}
      </div>

      {/* Start button */}
      <button onClick={handleStart} disabled={!canStart} style={{
        marginTop: 20,
        background: canStart ? "linear-gradient(135deg, #7c3aed, #dc2626)" : "#0a0a14",
        border: `1px solid ${canStart ? "#ef4444" : "#1f2937"}`,
        borderRadius: 10, padding: "12px 40px",
        color: canStart ? "white" : "#374151",
        fontSize: 14, cursor: canStart ? "pointer" : "not-allowed",
        fontFamily: "monospace", fontWeight: "bold", letterSpacing: 1,
        boxShadow: canStart ? "0 0 24px #7c3aed40" : "none", transition: "all 0.2s",
      }}>
        {canStart ? "⚔️ Begin Battle!" : mode === "vs-ai" ? `Select ${3 - toneriPicks.length} more for Toneri…` : "Complete both rosters…"}
      </button>

      <div style={{ marginTop: 14, display: "flex", gap: 18, flexWrap: "wrap", justifyContent: "center", color: "#374151", fontSize: 10 }}>
        <span>🏹 Scout — Speed</span>
        <span>⚔️ Warrior — Tank</span>
        <span>🔮 Mage — Power</span>
      </div>

      {showHowTo && <HowToPlayOverlay onClose={() => setShowHowTo(false)} />}
    </div>
  );
}
