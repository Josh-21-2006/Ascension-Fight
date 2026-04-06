import React, { useState, useCallback, useEffect, useRef } from "react";
import { GameState, CharClass, GameMode } from "../game/types";
import { createInitialState } from "../game/engine";
import {
  doGrimoirePhase, selectCharacterForCards, applyCardToCharacter,
  startActionPhase, selectCharacterForAction, showMoveTiles,
  moveCharacter, showAttackTargets, attackCharacter, attackTree,
  attackBarrier, performDefend, resolveReactiveDefense,
} from "../game/engine";
import { aiDoGrimoire, aiDoCards, aiDoAction } from "../game/ai";
import { GameBoard } from "../components/GameBoard";
import { CharacterHUD } from "../components/CharacterHUD";
import { GameLog } from "../components/GameLog";
import { ReactiveDefenseModal } from "../components/ReactiveDefenseModal";
import { DefendModal } from "../components/DefendModal";
import { AnixiaPanel } from "../components/AnixiaPanel";

type ActionMode = "none" | "move" | "attack" | "defend";

interface GamePageProps {
  toneriPicks: CharClass[];
  kolanPicks: CharClass[];
  gameMode: GameMode;
  onRestart: () => void;
}

export function GamePage({ toneriPicks, kolanPicks, gameMode, onRestart }: GamePageProps) {
  const [state, setState] = useState<GameState>(() => createInitialState(toneriPicks, kolanPicks));
  const [actionMode, setActionMode] = useState<ActionMode>("none");
  const [showDefendModal, setShowDefendModal] = useState(false);
  const [flashTeam, setFlashTeam] = useState<"toneri" | "kolan" | null>(null);
  const prevLogLen = useRef(state.log.length);

  // ── Flash effect on hit ────────────────────────────────────────────────────
  useEffect(() => {
    if (state.log.length > prevLogLen.current) {
      const last = state.log[state.log.length - 1];
      if (last.includes("defeated") || last.includes("damage")) {
        const team = last.includes("T-") ? "kolan" : "toneri";
        setFlashTeam(team);
        setTimeout(() => setFlashTeam(null), 600);
      }
      prevLogLen.current = state.log.length;
    }
  }, [state.log]);

  // ── Anixia AI ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (gameMode !== "vs-ai") return;
    if (state.phase.type === "gameover") return;

    // Reactive defense: auto-resolve when Kolan is being attacked (happens during Toneri's turn)
    if (state.pendingReactiveDefense) {
      const defender = state.characters.find(c => c.id === state.pendingReactiveDefense!.targetId);
      if (defender && defender.team === "kolan") {
        const defCard = defender.inventory.find(c => c.type === "def");
        const timer = setTimeout(() => {
          setState(s => resolveReactiveDefense(s, !!defCard, defCard?.id));
        }, 700);
        return () => clearTimeout(timer);
      }
      return; // Toneri's reactive defense — let human player decide
    }

    if (state.currentTeam !== "kolan") return;

    if (state.phase.type === "grimoire") {
      const timer = setTimeout(() => setState(s => aiDoGrimoire(s)), 750);
      return () => clearTimeout(timer);
    }
    if (state.phase.type === "card") {
      const timer = setTimeout(() => setState(s => aiDoCards(s)), 600);
      return () => clearTimeout(timer);
    }
    if (state.phase.type === "action") {
      const timer = setTimeout(() => setState(s => aiDoAction(s)), 900);
      return () => clearTimeout(timer);
    }
  }, [gameMode, state.currentTeam, state.phase.type, state.turn, state.pendingReactiveDefense]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const isAITurn = gameMode === "vs-ai" && state.currentTeam === "kolan";

  const handleDrawCards = useCallback(() => {
    if (isAITurn) return;
    setState(doGrimoirePhase(state));
  }, [state, isAITurn]);

  const handleEndCardPhase = useCallback(() => {
    if (isAITurn) return;
    setState(startActionPhase(state));
    setActionMode("none");
  }, [state, isAITurn]);

  const handleSelectCharForCards = useCallback((charId: string) => {
    if (state.phase.type !== "card" || isAITurn) return;
    setState(selectCharacterForCards(state, charId));
  }, [state, isAITurn]);

  const handleApplyCard = useCallback((cardId: string) => {
    if (state.phase.type !== "card" || isAITurn) return;
    setState(applyCardToCharacter(state, cardId));
  }, [state, isAITurn]);

  const handleSelectCharForAction = useCallback((charId: string) => {
    if (state.phase.type !== "action" || isAITurn) return;
    setState(selectCharacterForAction(state, charId));
    setActionMode("none");
  }, [state, isAITurn]);

  const handleActionMove = useCallback(() => {
    if (!state.selectedActionCharId || isAITurn) return;
    setState(showMoveTiles(state));
    setActionMode("move");
  }, [state, isAITurn]);

  const handleActionAttack = useCallback(() => {
    if (!state.selectedActionCharId || isAITurn) return;
    setState(showAttackTargets(state));
    setActionMode("attack");
  }, [state, isAITurn]);

  const handleActionDefend = useCallback(() => {
    if (!state.selectedActionCharId || isAITurn) return;
    setShowDefendModal(true);
    setActionMode("defend");
  }, [state, isAITurn]);

  const handleDefendChoice = useCallback((placeBarrier: boolean, cardId?: string) => {
    setShowDefendModal(false);
    setActionMode("none");
    setState(performDefend(state, placeBarrier, cardId));
  }, [state]);

  const handleTileClick = useCallback((row: number, col: number) => {
    if (state.phase.type === "gameover" || isAITurn) return;

    if (actionMode === "move" && state.phase.type === "action") {
      setState(moveCharacter(state, row, col));
      setActionMode("none");
      return;
    }
    if (actionMode === "attack" && state.phase.type === "action") {
      const charOnTile = state.characters.find(c => c.isAlive && c.row === row && c.col === col);
      const barrierOnTile = state.barriers.find(b => b.row === row && b.col === col);
      const isTree = state.tree.hp > 0 && row === state.tree.row && col === state.tree.col;
      if (charOnTile && state.attackTargets.includes(charOnTile.id)) {
        setState(attackCharacter(state, charOnTile.id));
        setActionMode("none");
        return;
      }
      if (barrierOnTile && state.barrierTargets.includes(barrierOnTile.id)) {
        setState(attackBarrier(state, barrierOnTile.id));
        setActionMode("none");
        return;
      }
      if (isTree && state.attackTargets.includes("tree")) {
        setState(attackTree(state));
        setActionMode("none");
        return;
      }
    }
    const charOnTile = state.characters.find(c => c.isAlive && c.row === row && c.col === col);
    if (!charOnTile) return;
    if (state.phase.type === "card" && charOnTile.team === state.currentTeam) {
      setState(selectCharacterForCards(state, charOnTile.id));
    } else if (state.phase.type === "action" && charOnTile.team === state.currentTeam) {
      setState(selectCharacterForAction(state, charOnTile.id));
      setActionMode("none");
    }
  }, [state, actionMode, isAITurn]);

  const handleReactiveDefense = useCallback((useCard: boolean, cardId?: string) => {
    setState(resolveReactiveDefense(state, useCard, cardId));
  }, [state]);

  const handleHudCharSelect = useCallback((charId: string) => {
    if (state.phase.type === "card") handleSelectCharForCards(charId);
    else if (state.phase.type === "action") handleSelectCharForAction(charId);
  }, [state.phase.type, handleSelectCharForCards, handleSelectCharForAction]);

  const handleHudCardClick = useCallback((cardId: string) => {
    if (state.phase.type === "card") handleApplyCard(cardId);
  }, [state.phase.type, handleApplyCard]);

  const reactiveTarget = state.pendingReactiveDefense
    ? state.characters.find(c => c.id === state.pendingReactiveDefense!.targetId)
    : null;
  const selectedActionChar = state.characters.find(c => c.id === state.selectedActionCharId);
  const isGameOver = state.phase.type === "gameover";

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{
      height: "100dvh",
      maxHeight: "100dvh",
      background: "#020208",
      color: "#e5e7eb",
      fontFamily: "monospace",
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
    }}>
      {/* ── Header ── */}
      <div style={{
        background: "linear-gradient(180deg, #0d0d20 0%, #06060f 100%)",
        borderBottom: "1px solid #1a1a3a",
        padding: "4px 10px",
        display: "flex", justifyContent: "space-between", alignItems: "center",
        flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ color: "#7c3aed", fontWeight: "bold", fontSize: 14, letterSpacing: 3 }}>ASCENSION</span>
          {gameMode === "vs-ai" && (
            <span style={{ color: "#6d28d9", fontSize: 9, background: "#1e0a3a", border: "1px solid #4c1d95", borderRadius: 4, padding: "1px 5px" }}>VS ANIXIA</span>
          )}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ color: "#2a2a4a", fontSize: 10 }}>T{state.turn}</span>
          <TeamBadge team={state.currentTeam} />
          <PhaseTag phase={state.phase.type} isAITurn={isAITurn} />
          <button onClick={onRestart} style={smallBtn}>↩ New</button>
        </div>
      </div>

      {/* ── Game Over Banner ── */}
      {isGameOver && (
        <div style={{
          background: `linear-gradient(90deg, transparent, ${state.winner === "toneri" ? "#1e3a8a" : "#7f1d1d"}, transparent)`,
          borderBottom: `2px solid ${state.winner === "toneri" ? "#3b82f6" : "#dc2626"}`,
          padding: "6px 16px", textAlign: "center", flexShrink: 0,
        }}>
          <div style={{ fontSize: 18, fontWeight: "bold", color: state.winner === "toneri" ? "#60a5fa" : "#f87171", letterSpacing: 2 }}>
            {state.winner === "toneri" ? "TEAM TONERI VICTORIOUS!" : "TEAM KOLAN VICTORIOUS!"}
          </div>
          <div style={{ color: "#9ca3af", fontSize: 10, marginTop: 2 }}>{state.winReason}</div>
          <button onClick={onRestart} style={{ marginTop: 6, background: "linear-gradient(135deg, #7c3aed, #4f46e5)", border: "none", borderRadius: 6, padding: "4px 18px", color: "white", fontSize: 12, cursor: "pointer", fontWeight: "bold" }}>
            Play Again
          </button>
        </div>
      )}

      {/* ── Anixia Banner (single compact line) ── */}
      <div style={{
        borderBottom: "1px solid #0f0f20",
        padding: "2px 10px",
        flexShrink: 0,
        minHeight: 0,
      }}>
        <AnixiaPanel state={state} compact />
      </div>

      {/* ── Main 3-column layout ── */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden", minHeight: 0 }}>

        {/* Left panel: Toneri */}
        <div style={{
          width: 142,
          minWidth: 142,
          background: flashTeam === "toneri" ? "#0a1a3a" : "#06060f",
          borderRight: "1px solid #111827",
          padding: "5px 4px",
          overflow: "hidden",
          display: "flex", flexDirection: "column", gap: 4,
          transition: "background 0.4s",
        }}>
          <div style={{ color: "#3b82f6", fontSize: 9, fontWeight: "bold", letterSpacing: 1, textAlign: "center", borderBottom: "1px solid #1e3a8a", paddingBottom: 3, flexShrink: 0 }}>
            🔵 TEAM TONERI
          </div>
          {state.characters.filter(c => c.team === "toneri").map(char => {
            const isSelected = state.selectedCharacterId === char.id || state.selectedActionCharId === char.id;
            return (
              <CharacterHUD key={char.id} character={char}
                isSelected={isSelected}
                isCurrentTeam={state.currentTeam === "toneri" && !isGameOver}
                phase={state.phase.type}
                compact={!isSelected}
                onSelect={() => handleHudCharSelect(char.id)}
                onCardClick={state.selectedCharacterId === char.id && state.phase.type === "card" ? handleHudCardClick : undefined}
              />
            );
          })}
          <div style={{ background: "#08041a", border: "1px solid #2d1b6e", borderRadius: 6, padding: "5px 7px", flexShrink: 0 }}>
            <div style={{ color: "#7c3aed", fontSize: 9, marginBottom: 2, fontWeight: "bold" }}>🌲 Tree</div>
            <div style={{ fontSize: 10, color: "#d1d5db" }}>HP {state.tree.hp}/{state.tree.maxHp}</div>
            <div style={{ background: "#1c1132", borderRadius: 2, height: 4, overflow: "hidden", marginTop: 2 }}>
              <div style={{ width: `${(state.tree.hp / state.tree.maxHp) * 100}%`, height: "100%", background: "linear-gradient(90deg, #7c3aed, #a78bfa)", transition: "width 0.4s" }} />
            </div>
          </div>
        </div>

        {/* Center: Board + controls */}
        <div style={{
          flex: 1, display: "flex", flexDirection: "column",
          overflow: "hidden", padding: "4px 6px 3px", gap: 3, minWidth: 0,
        }}>
          {/* Controls row */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0, flexWrap: "wrap" }}>
            {state.phase.type === "grimoire" && !isAITurn && (
              <button onClick={handleDrawCards} style={phaseBtnStyle("#7c3aed")}>🃏 Draw Grimoire</button>
            )}
            {state.phase.type === "grimoire" && isAITurn && (
              <span style={{ color: "#6d28d9", fontSize: 10, fontStyle: "italic", animation: "pulse 1s infinite alternate" }}>Anixia is thinking…</span>
            )}
            {state.phase.type === "card" && !isAITurn && (
              <button onClick={handleEndCardPhase} style={phaseBtnStyle("#22c55e")}>✅ Confirm → Act</button>
            )}
            {state.phase.type === "card" && isAITurn && (
              <span style={{ color: "#6d28d9", fontSize: 10, fontStyle: "italic", animation: "pulse 1s infinite alternate" }}>Anixia prepares…</span>
            )}
            {state.phase.type === "action" && state.selectedActionCharId && !state.pendingReactiveDefense && !isAITurn && (
              <>
                <ActionBtn label={actionMode === "move" ? "🟢 Tile…" : "Move"} active={actionMode === "move"} onClick={handleActionMove} color="#22c55e" />
                <ActionBtn label={actionMode === "attack" ? "🎯 Target…" : "Attack"} active={actionMode === "attack"} onClick={handleActionAttack} color="#ef4444" />
                <ActionBtn label="Defend" active={actionMode === "defend"} onClick={handleActionDefend} color="#3b82f6" />
              </>
            )}
            {state.phase.type === "action" && isAITurn && (
              <span style={{ color: "#6d28d9", fontSize: 10, fontStyle: "italic", animation: "pulse 1s infinite alternate" }}>Anixia acts…</span>
            )}
          </div>

          {/* Board — isometric */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", minHeight: 0, perspective: "1100px", perspectiveOrigin: "50% 40%" }}>
            <div style={{
              transform: "rotateX(36deg) rotateY(-6deg) rotateZ(1deg)",
              transformOrigin: "center center",
              transformStyle: "flat",
              filter: "drop-shadow(0 14px 22px #000000cc)",
            }}>
              <GameBoard state={state} onTileClick={handleTileClick} />
            </div>
          </div>

          {/* Tiny legend */}
          <div style={{ display: "flex", gap: 8, flexShrink: 0, flexWrap: "wrap" }}>
            <LegendItem color="#1e3a8a" label="Greymon" />
            <LegendItem color="#92400e" label="Crusher" />
            <LegendItem color="#7f1d1d" label="Ice" />
            <LegendItem color="#052e16" label="Move" />
            <LegendItem color="#3b0000" label="Target" />
          </div>
        </div>

        {/* Right panel: Kolan + log */}
        <div style={{
          width: 142,
          minWidth: 142,
          background: flashTeam === "kolan" ? "#2a0a0a" : "#06060f",
          borderLeft: "1px solid #111827",
          padding: "5px 4px",
          overflow: "hidden",
          display: "flex", flexDirection: "column", gap: 4,
          transition: "background 0.4s",
        }}>
          <div style={{ color: "#ef4444", fontSize: 9, fontWeight: "bold", letterSpacing: 1, textAlign: "center", borderBottom: "1px solid #7f1d1d", paddingBottom: 3, flexShrink: 0 }}>
            🔴 {gameMode === "vs-ai" ? "ANIXIA (AI)" : "TEAM KOLAN"}
          </div>
          {state.characters.filter(c => c.team === "kolan").map(char => {
            const isSelected = state.selectedCharacterId === char.id || state.selectedActionCharId === char.id;
            return (
              <CharacterHUD key={char.id} character={char}
                isSelected={isSelected}
                isCurrentTeam={false}
                phase={state.phase.type}
                compact
                onSelect={() => {}}
                onCardClick={undefined}
              />
            );
          })}

          {/* Battle Log */}
          <div style={{ marginTop: 2, flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
            <div style={{ color: "#374151", fontSize: 8, marginBottom: 2, letterSpacing: 1 }}>⚡ LOG</div>
            <GameLog log={state.log} />
          </div>
        </div>
      </div>

      {/* Modals */}
      {state.pendingReactiveDefense && reactiveTarget && !isAITurn && (
        <ReactiveDefenseModal
          target={reactiveTarget}
          rawDamage={state.pendingReactiveDefense.rawDamage}
          onDecide={handleReactiveDefense}
        />
      )}
      {showDefendModal && selectedActionChar && (
        <DefendModal
          character={selectedActionChar}
          onPlaceBarrier={cardId => handleDefendChoice(true, cardId)}
          onGainDP={() => handleDefendChoice(false)}
          onCancel={() => { setShowDefendModal(false); setActionMode("none"); }}
        />
      )}

      <style>{`
        @keyframes pulse { 0%{opacity:1} 100%{opacity:0.4} }
        @keyframes fadeIn { 0%{opacity:0;transform:translateY(-8px)} 100%{opacity:1;transform:none} }
      `}</style>
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function TeamBadge({ team }: { team: "toneri" | "kolan" }) {
  const color = team === "toneri" ? "#3b82f6" : "#ef4444";
  const bg = team === "toneri" ? "#1e3a8a22" : "#7f1d1d22";
  return (
    <span style={{ background: bg, border: `1px solid ${color}44`, borderRadius: 4, padding: "1px 6px", color, fontSize: 9, fontWeight: "bold" }}>
      {team === "toneri" ? "🔵 Toneri" : "🔴 Kolan"}
    </span>
  );
}

function PhaseTag({ phase, isAITurn }: { phase: string; isAITurn?: boolean }) {
  const map: Record<string, { label: string; color: string }> = {
    grimoire: { label: "Grimoire", color: "#7c3aed" },
    card: { label: "Cards", color: "#f59e0b" },
    action: { label: "Action", color: "#22c55e" },
    gameover: { label: "Game Over", color: "#6b7280" },
  };
  const info = map[phase] || { label: phase, color: "#6b7280" };
  return (
    <span style={{ background: info.color + "22", border: `1px solid ${info.color}55`, borderRadius: 4, padding: "1px 6px", color: info.color, fontSize: 9 }}>
      {isAITurn && phase !== "gameover" ? "🟣 AI" : info.label}
    </span>
  );
}

function ActionBtn({ label, active, onClick, color }: { label: string; active: boolean; onClick: () => void; color: string }) {
  return (
    <button onClick={onClick} style={{
      background: active ? color + "33" : color + "11",
      border: `1px solid ${active ? color : color + "55"}`,
      borderRadius: 5, padding: "3px 8px", color, fontSize: 10,
      cursor: "pointer", fontFamily: "monospace", fontWeight: active ? "bold" : "normal",
    }}>
      {label}
    </button>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
      <span style={{ width: 8, height: 8, background: color, borderRadius: 2, flexShrink: 0 }} />
      <span style={{ color: "#374151", fontSize: 8 }}>{label}</span>
    </span>
  );
}

const smallBtn: React.CSSProperties = {
  background: "none", border: "1px solid #1a1a3a", borderRadius: 5,
  padding: "2px 8px", color: "#6b7280", fontSize: 10, cursor: "pointer", fontFamily: "monospace",
};

function phaseBtnStyle(color: string): React.CSSProperties {
  return {
    background: color + "22", border: `1px solid ${color}66`, borderRadius: 6,
    padding: "4px 10px", color, fontSize: 11, cursor: "pointer",
    fontFamily: "monospace", fontWeight: "bold",
  };
}
