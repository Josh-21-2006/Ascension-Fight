import React, { useEffect, useRef, useState } from "react";
import { GameState } from "../game/types";
import { getTileDistance } from "../game/grid";

interface AnixiaPanelProps {
  state: GameState;
  lastAction?: string;
  compact?: boolean;
}

function computeMessage(state: GameState): { text: string; mood: "neutral" | "excited" | "warning" | "victory" } {
  const { phase, currentTeam, characters, tree, log, winner } = state;
  const team = currentTeam === "toneri" ? "Team Toneri" : "Team Kolan";
  const tAlive = characters.filter(c => c.isAlive && c.team === "toneri");
  const kAlive = characters.filter(c => c.isAlive && c.team === "kolan");

  if (phase.type === "gameover" && winner) {
    const winnerName = winner === "toneri" ? "Team Toneri" : "Team Kolan";
    return { text: `MAGNIFICENT! ${winnerName} claims victory! A battle for the ages — I, Anixia, have witnessed greatness today! Well fought, warriors!`, mood: "victory" };
  }

  // Check if someone is near the tree
  const nearTree = [...tAlive, ...kAlive].find(c => {
    const d = Math.abs(c.row - 15) + Math.abs(c.col - 1);
    return d <= 3;
  });
  if (nearTree) {
    const nearTeam = nearTree.team === "toneri" ? "Toneri" : "Kolan";
    return { text: `WATCH CLOSELY! ${nearTree.name} of ${nearTeam} is dangerously close to the Dark Dust Tree at Row ${nearTree.row}! One more push could end this battle!`, mood: "excited" };
  }

  // Critical HP warning
  const allChars = [...tAlive, ...kAlive];
  const critical = allChars.find(c => c.hp / c.maxHp <= 0.2);
  if (critical) {
    const critTeam = critical.team === "toneri" ? "Toneri" : "Kolan";
    return { text: `CRITICAL! ${critical.name} of ${critTeam} is on ${critical.hp} HP — barely standing! One solid hit could take them down!`, mood: "warning" };
  }

  // Predict winner based on positioning
  const tMaxRow = tAlive.reduce((m, c) => Math.max(m, c.row), 0);
  const kMaxRow = kAlive.reduce((m, c) => Math.max(m, c.row), 0);
  const diff = tMaxRow - kMaxRow;

  if (phase.type === "grimoire") {
    const openers = [
      `${team}! The Grimoire awaits — reach in and draw the cards of fate! Your destiny is written in this deck!`,
      `Step forward, ${team}! Draw from the ancient Grimoire and arm yourselves for battle!`,
      `${team}, the Grimoire pulses with energy! Draw your cards and prepare for the fight ahead!`,
      `Another round, another chance! ${team} must approach the Grimoire and claim their power cards!`,
    ];
    const pick = openers[state.turn % openers.length];
    if (diff > 3) {
      return { text: `${pick} Toneri holds a ${diff}-row lead — Kolan needs to close the gap fast!`, mood: "neutral" };
    }
    if (diff < -3) {
      return { text: `${pick} Kolan is ${Math.abs(diff)} rows ahead — Toneri must accelerate!`, mood: "neutral" };
    }
    return { text: pick, mood: "neutral" };
  }

  if (phase.type === "card") {
    const tactics = [
      `Choose wisely, ${team}! ATK cards boost your offense, DEF hardens your resolve, MOV extends your reach, and HP restores precious vitality!`,
      `Think ahead, ${team}! Empower the right warrior for the task — a misplaced card could cost you dearly!`,
      `The card phase is the soul of strategy! ${team}, assign your power where it matters most — then strike!`,
    ];
    return { text: tactics[state.turn % tactics.length], mood: "neutral" };
  }

  if (phase.type === "action") {
    if (state.selectedActionCharId) {
      const sel = characters.find(c => c.id === state.selectedActionCharId);
      if (sel) {
        const distToTree = Math.abs(sel.row - 15) + Math.abs(sel.col - 1);
        if (distToTree <= 4) {
          return { text: `${sel.name} is ${distToTree} moves from the Dark Dust Tree! Push forward for glory — or bait a counterattack!`, mood: "excited" };
        }
        if (sel.hp / sel.maxHp < 0.4) {
          return { text: `Careful! ${sel.name} is low on HP at ${sel.hp}. Consider healing with an HP card or taking cover behind a barrier!`, mood: "warning" };
        }
        return { text: `${sel.name} is selected! I sense great tactical potential here. Will they advance, strike, or fortify? Every choice matters!`, mood: "neutral" };
      }
    }

    const actionLines = [
      `Your warriors stand ready, ${team}! Select one to Move, Attack, or Defend. Every move shifts the balance of power!`,
      `${team}'s turn to act! I'm watching closely — will this be a bold advance or a calculated defense?`,
      `The battlefield holds its breath as ${team} contemplates their next move! Choose your champion wisely!`,
    ];
    return { text: actionLines[Math.floor(state.turn / 2) % actionLines.length], mood: "neutral" };
  }

  return { text: "The battle rages on! Neither side yields — this is the spirit of Ascension!", mood: "neutral" };
}

const MOOD_COLORS = {
  neutral: { border: "#4b5563", text: "#9ca3af", accent: "#6b7280", bg: "#0a0a16" },
  excited: { border: "#7c3aed", text: "#a78bfa", accent: "#7c3aed", bg: "#0f0820" },
  warning: { border: "#d97706", text: "#fbbf24", accent: "#f59e0b", bg: "#1a0e00" },
  victory: { border: "#22c55e", text: "#4ade80", accent: "#22c55e", bg: "#001a06" },
};

export function AnixiaPanel({ state, compact }: AnixiaPanelProps) {
  const { text, mood } = computeMessage(state);
  const colors = MOOD_COLORS[mood];
  const prevTextRef = useRef("");
  const [displayed, setDisplayed] = useState(text);
  const [typing, setTyping] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (text === prevTextRef.current) return;
    prevTextRef.current = text;
    setTyping(true);
    let i = 0;
    const chunk = text.length > 120 ? text.slice(0, 120) + "…" : text;

    const tick = () => {
      i++;
      setDisplayed(chunk.slice(0, i));
      if (i < chunk.length) {
        timerRef.current = setTimeout(tick, 18);
      } else {
        setTyping(false);
      }
    };
    clearTimeout(timerRef.current);
    tick();
    return () => clearTimeout(timerRef.current);
  }, [text]);

  // Compact: single-line strip
  if (compact) {
    const shortText = displayed.length > 90 ? displayed.slice(0, 90) + "…" : displayed;
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 7, height: 20 }}>
        <span style={{ fontSize: 14, flexShrink: 0 }}>🧿</span>
        <span style={{ color: colors.accent, fontSize: 9, fontWeight: "bold", fontFamily: "monospace", flexShrink: 0 }}>ANIXIA:</span>
        <span style={{ color: colors.text, fontSize: 9, fontFamily: "monospace", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis", flex: 1 }}>
          {shortText}
        </span>
        {typing && <span style={{ color: colors.accent, fontSize: 10, animation: "pulse 0.5s infinite alternate", flexShrink: 0 }}>●</span>}
      </div>
    );
  }

  return (
    <div
      style={{
        background: colors.bg,
        border: `1px solid ${colors.border}`,
        borderRadius: 10,
        padding: "8px 12px",
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        transition: "border-color 0.4s, background 0.4s",
        minHeight: 56,
        flexShrink: 0,
      }}
    >
      {/* Avatar */}
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: "50%",
          background: `radial-gradient(circle at 40% 35%, ${colors.accent}44, ${colors.accent}11)`,
          border: `1.5px solid ${colors.accent}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 18,
          flexShrink: 0,
          boxShadow: `0 0 8px ${colors.accent}44`,
        }}
      >
        🧿
      </div>

      {/* Text area */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
          <span style={{ color: colors.accent, fontFamily: "monospace", fontSize: 10, fontWeight: "bold", letterSpacing: 2 }}>
            ANIXIA
          </span>
          <span style={{ color: colors.border, fontSize: 8, fontFamily: "monospace" }}>
            — Battle Commentator
          </span>
          {typing && (
            <span style={{ color: colors.accent, fontSize: 10, animation: "pulse 0.5s infinite alternate" }}>●</span>
          )}
        </div>
        <div
          style={{
            color: colors.text,
            fontFamily: "Georgia, serif",
            fontSize: 12,
            lineHeight: 1.45,
            fontStyle: "italic",
          }}
        >
          "{displayed}"
        </div>
      </div>
    </div>
  );
}
