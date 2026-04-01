import React, { useState, useCallback, useEffect } from "react";
import { GameState, CharClass } from "../game/types";
import { createInitialState } from "../game/engine";
import {
  doGrimoirePhase, selectCharacterForCards, applyCardToCharacter,
  startActionPhase, selectCharacterForAction, showMoveTiles,
  moveCharacter, showAttackTargets, attackCharacter, attackTree,
  attackBarrier, performDefend, resolveReactiveDefense,
} from "../game/engine";
import { GameBoard } from "../components/GameBoard";
import { CharacterHUD } from "../components/CharacterHUD";
import { GameLog } from "../components/GameLog";
import { ReactiveDefenseModal } from "../components/ReactiveDefenseModal";
import { DefendModal } from "../components/DefendModal";
import { CharacterSelectScreen } from "../components/CharacterSelectScreen";
import { AnixiaPanel } from "../components/AnixiaPanel";

type ActionMode = "none" | "move" | "attack" | "defend";

export function GamePage() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [actionMode, setActionMode] = useState<ActionMode>("none");
  const [showDefendModal, setShowDefendModal] = useState(false);

  if (!gameState) {
    return (
      <CharacterSelectScreen
        onConfirm={(tp, kp) => setGameState(createInitialState(tp, kp))}
      />
    );
  }

  return (
    <GameMain
      state={gameState}
      setState={setGameState}
      actionMode={actionMode}
      setActionMode={setActionMode}
      showDefendModal={showDefendModal}
      setShowDefendModal={setShowDefendModal}
      onRestart={() => { setGameState(null); setActionMode("none"); setShowDefendModal(false); }}
    />
  );
}

function GameMain({
  state, setState, actionMode, setActionMode, showDefendModal, setShowDefendModal, onRestart,
}: {
  state: GameState;
  setState: (s: GameState) => void;
  actionMode: ActionMode;
  setActionMode: (m: ActionMode) => void;
  showDefendModal: boolean;
  setShowDefendModal: (b: boolean) => void;
  onRestart: () => void;
}) {
  // Flash animation state for attacks
  const [flashTeam, setFlashTeam] = useState<"toneri" | "kolan" | null>(null);
  const prevLogLen = React.useRef(state.log.length);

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

  // ─── Handlers ──────────────────────────────────────────────────────────────

  const handleDrawCards = useCallback(() => setState(doGrimoirePhase(state)), [state]);
  const handleEndCardPhase = useCallback(() => { setState(startActionPhase(state)); setActionMode("none"); }, [state]);

  const handleSelectCharForCards = useCallback((charId: string) => {
    if (state.phase.type !== "card") return;
    setState(selectCharacterForCards(state, charId));
  }, [state]);

  const handleApplyCard = useCallback((cardId: string) => {
    if (state.phase.type !== "card") return;
    setState(applyCardToCharacter(state, cardId));
  }, [state]);

  const handleSelectCharForAction = useCallback((charId: string) => {
    if (state.phase.type !== "action") return;
    setState(selectCharacterForAction(state, charId));
    setActionMode("none");
  }, [state]);

  const handleActionMove = useCallback(() => {
    if (!state.selectedActionCharId) return;
    setState(showMoveTiles(state));
    setActionMode("move");
  }, [state]);

  const handleActionAttack = useCallback(() => {
    if (!state.selectedActionCharId) return;
    setState(showAttackTargets(state));
    setActionMode("attack");
  }, [state]);

  const handleActionDefend = useCallback(() => {
    if (!state.selectedActionCharId) return;
    setShowDefendModal(true);
    setActionMode("defend");
  }, [state]);

  const handleDefendChoice = useCallback((placeBarrier: boolean, cardId?: string) => {
    setShowDefendModal(false);
    setActionMode("none");
    setState(performDefend(state, placeBarrier, cardId));
  }, [state]);

  const handleTileClick = useCallback((row: number, col: number) => {
    if (state.phase.type === "gameover") return;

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
  }, [state, actionMode]);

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

  // Instruction text for Anixia-adjacent display
  const instrText =
    state.phase.type === "grimoire" ? "Click the Grimoire button to draw cards" :
    state.phase.type === "card" && !state.selectedCharacterId ? "Click a character to select, then click a card to empower them" :
    state.phase.type === "card" && state.selectedCharacterId ? "Click a card below or in the panel to apply it" :
    state.phase.type === "action" && !state.selectedActionCharId ? "Click your character on board or panel to select them" :
    state.phase.type === "action" && !state.pendingReactiveDefense ? "Choose Move / Attack / Defend, then click your target" :
    "";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#020208",
        color: "#e5e7eb",
        fontFamily: "monospace",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          background: "linear-gradient(180deg, #0d0d20 0%, #06060f 100%)",
          borderBottom: "1px solid #1a1a3a",
          padding: "6px 14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexShrink: 0,
          boxShadow: "0 2px 12px #00000080",
        }}
      >
        <div>
          <span style={{ color: "#7c3aed", fontWeight: "bold", fontSize: 16, letterSpacing: 3 }}>ASCENSION</span>
          <span style={{ color: "#2a2a4a", fontSize: 10, marginLeft: 8 }}>Battle of the Guardian</span>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span style={{ color: "#2a2a4a", fontSize: 11 }}>Turn {state.turn}</span>
          <TeamBadge team={state.currentTeam} />
          <PhaseTag phase={state.phase.type} />
          <button onClick={onRestart} style={smallBtn}>↩ New Game</button>
        </div>
      </div>

      {/* ── Game Over Banner ── */}
      {isGameOver && (
        <div
          style={{
            background: `linear-gradient(90deg, transparent, ${state.winner === "toneri" ? "#1e3a8a" : "#7f1d1d"}, transparent)`,
            borderBottom: `2px solid ${state.winner === "toneri" ? "#3b82f6" : "#dc2626"}`,
            padding: "10px 16px",
            textAlign: "center",
            flexShrink: 0,
            animation: "fadeIn 0.5s ease",
          }}
        >
          <div style={{ fontSize: 22, fontWeight: "bold", color: state.winner === "toneri" ? "#60a5fa" : "#f87171", letterSpacing: 2 }}>
            🏆 {state.winner === "toneri" ? "TEAM TONERI VICTORIOUS!" : "TEAM KOLAN VICTORIOUS!"}
          </div>
          <div style={{ color: "#9ca3af", fontSize: 12, marginTop: 4 }}>{state.winReason}</div>
          <button
            onClick={onRestart}
            style={{
              marginTop: 8,
              background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
              border: "none", borderRadius: 6, padding: "6px 24px",
              color: "white", fontSize: 13, cursor: "pointer", fontWeight: "bold",
            }}
          >
            Play Again
          </button>
        </div>
      )}

      {/* ── Anixia Banner ── */}
      <div style={{ padding: "6px 12px", flexShrink: 0, borderBottom: "1px solid #0f0f20" }}>
        <AnixiaPanel state={state} />
      </div>

      {/* ── Main 3-column layout ── */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden", minHeight: 0 }}>

        {/* Left panel: Toneri */}
        <div
          style={{
            width: 150,
            minWidth: 150,
            background: flashTeam === "toneri" ? "#0a1a3a" : "#06060f",
            borderRight: "1px solid #111827",
            padding: "8px 6px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 6,
            transition: "background 0.4s",
          }}
        >
          <div style={{ color: "#3b82f6", fontSize: 10, fontWeight: "bold", letterSpacing: 1, marginBottom: 2, textAlign: "center", borderBottom: "1px solid #1e3a8a", paddingBottom: 4 }}>
            🔵 TEAM TONERI
          </div>
          {state.characters.filter(c => c.team === "toneri").map(char => (
            <CharacterHUD
              key={char.id}
              character={char}
              isSelected={state.selectedCharacterId === char.id || state.selectedActionCharId === char.id}
              isCurrentTeam={state.currentTeam === "toneri" && !isGameOver}
              phase={state.phase.type}
              onSelect={() => handleHudCharSelect(char.id)}
              onCardClick={state.selectedCharacterId === char.id && state.phase.type === "card" ? handleHudCardClick : undefined}
            />
          ))}

          {/* Tree status */}
          <div style={{ background: "#08041a", border: "1px solid #4c1d95", borderRadius: 8, padding: "8px", marginTop: 4 }}>
            <div style={{ color: "#7c3aed", fontSize: 10, marginBottom: 4, fontWeight: "bold" }}>🌲 Dark Dust Tree</div>
            <div style={{ fontSize: 11, color: "#d1d5db" }}>HP {state.tree.hp}/{state.tree.maxHp}</div>
            <div style={{ background: "#1c1132", borderRadius: 3, height: 5, overflow: "hidden", marginTop: 3 }}>
              <div style={{ width: `${(state.tree.hp / state.tree.maxHp) * 100}%`, height: "100%", background: "linear-gradient(90deg, #7c3aed, #a78bfa)", transition: "width 0.4s" }} />
            </div>
            <div style={{ color: "#4b5563", fontSize: 9, marginTop: 3 }}>Row 15 · Center · 0 DP</div>
          </div>
        </div>

        {/* Center: Board + controls — landscape layout, no vertical scroll */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            padding: "6px 8px 4px",
            gap: 4,
            minWidth: 0,
          }}
        >
          {/* Top row: phase button + action buttons side by side */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0, flexWrap: "wrap" }}>
            {state.phase.type === "grimoire" && (
              <button onClick={handleDrawCards} style={phaseBtnStyle("#7c3aed")}>🃏 Draw from Grimoire</button>
            )}
            {state.phase.type === "card" && (
              <button onClick={handleEndCardPhase} style={phaseBtnStyle("#22c55e")}>✅ Confirm Cards → Act</button>
            )}
            {state.phase.type === "action" && state.selectedActionCharId && !state.pendingReactiveDefense && (
              <>
                <ActionBtn label={actionMode === "move" ? "🟢 Select Tile…" : "⬆️ Move"} active={actionMode === "move"} onClick={handleActionMove} color="#22c55e" />
                <ActionBtn label={actionMode === "attack" ? "🎯 Select…" : "⚔️ Attack"} active={actionMode === "attack"} onClick={handleActionAttack} color="#ef4444" />
                <ActionBtn label="🛡️ Defend" active={actionMode === "defend"} onClick={handleActionDefend} color="#3b82f6" />
              </>
            )}
            {instrText && (
              <span style={{ color: "#374151", fontSize: 9, fontStyle: "italic", marginLeft: 4 }}>{instrText}</span>
            )}
          </div>

          {/* Board — isometric slant for depth & compactness */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", minHeight: 0, perspective: "1100px", perspectiveOrigin: "50% 40%" }}>
            <div style={{
              transform: "rotateX(36deg) rotateY(-6deg) rotateZ(1deg)",
              transformOrigin: "center center",
              transformStyle: "flat",
              filter: "drop-shadow(0 18px 28px #000000cc)",
            }}>
              <GameBoard state={state} onTileClick={handleTileClick} />
            </div>
          </div>

          {/* Legend row */}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", flexShrink: 0 }}>
            <LegendItem color="#1e3a8a" label="[G] Greymon" />
            <LegendItem color="#92400e" label="[W] Crusher" />
            <LegendItem color="#7f1d1d" label="ICE zone" />
            <LegendItem color="#052e16" label="Move range" />
            <LegendItem color="#3b0000" label="Target" />
          </div>
        </div>

        {/* Right panel: Kolan + log */}
        <div
          style={{
            width: 150,
            minWidth: 150,
            background: flashTeam === "kolan" ? "#2a0a0a" : "#06060f",
            borderLeft: "1px solid #111827",
            padding: "8px 6px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 6,
            transition: "background 0.4s",
          }}
        >
          <div style={{ color: "#ef4444", fontSize: 10, fontWeight: "bold", letterSpacing: 1, marginBottom: 2, textAlign: "center", borderBottom: "1px solid #7f1d1d", paddingBottom: 4 }}>
            🔴 TEAM KOLAN
          </div>
          {state.characters.filter(c => c.team === "kolan").map(char => (
            <CharacterHUD
              key={char.id}
              character={char}
              isSelected={state.selectedCharacterId === char.id || state.selectedActionCharId === char.id}
              isCurrentTeam={state.currentTeam === "kolan" && !isGameOver}
              phase={state.phase.type}
              onSelect={() => handleHudCharSelect(char.id)}
              onCardClick={state.selectedCharacterId === char.id && state.phase.type === "card" ? handleHudCardClick : undefined}
            />
          ))}

          {/* Battle Log */}
          <div style={{ marginTop: 4, flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
            <div style={{ color: "#374151", fontSize: 9, marginBottom: 3, letterSpacing: 1 }}>⚡ BATTLE LOG</div>
            <GameLog log={state.log} />
          </div>
        </div>
      </div>

      {/* Modals */}
      {state.pendingReactiveDefense && reactiveTarget && (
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

      {/* Embedded CSS */}
      <style>{`
        @keyframes pulse { 0%{opacity:1} 100%{opacity:0.3} }
        @keyframes fadeIn { 0%{opacity:0;transform:translateY(-8px)} 100%{opacity:1;transform:none} }
      `}</style>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TeamBadge({ team }: { team: "toneri" | "kolan" }) {
  const color = team === "toneri" ? "#3b82f6" : "#ef4444";
  const bg = team === "toneri" ? "#1e3a8a22" : "#7f1d1d22";
  const label = team === "toneri" ? "🔵 Team Toneri" : "🔴 Team Kolan";
  return (
    <span style={{ background: bg, border: `1px solid ${color}`, borderRadius: 5, padding: "2px 10px", color, fontSize: 12, fontWeight: "bold" }}>
      {label}
    </span>
  );
}

function PhaseTag({ phase }: { phase: string }) {
  const map: Record<string, [string, string]> = {
    grimoire: ["#7c3aed", "GRIMOIRE"],
    card: ["#0891b2", "CARDS"],
    action: ["#d97706", "ACTION"],
    gameover: ["#374151", "GAME OVER"],
  };
  const [color, label] = map[phase] || ["#374151", phase];
  return (
    <span style={{ background: color + "22", border: `1px solid ${color}`, borderRadius: 4, padding: "2px 8px", color, fontSize: 10, fontWeight: "bold" }}>
      {label}
    </span>
  );
}

function ActionBtn({ label, active, onClick, color }: { label: string; active: boolean; onClick: () => void; color: string }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: active ? color + "25" : "#0c0c18",
        border: `1.5px solid ${active ? color : color + "55"}`,
        borderRadius: 7, padding: "6px 16px",
        color: active ? color : color + "88",
        fontSize: 12, fontFamily: "monospace",
        cursor: "pointer",
        transition: "all 0.15s",
        boxShadow: active ? `0 0 10px ${color}44` : "none",
        fontWeight: active ? "bold" : "normal",
      }}
    >
      {label}
    </button>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <div style={{ width: 10, height: 10, background: color, borderRadius: 2, transform: "rotate(45deg)" }} />
      <span style={{ color: "#2a2a4a", fontSize: 8 }}>{label}</span>
    </div>
  );
}

const phaseBtnStyle = (color: string): React.CSSProperties => ({
  background: `linear-gradient(135deg, ${color}22, ${color}08)`,
  border: `1.5px solid ${color}`,
  borderRadius: 7, padding: "7px 18px",
  color, fontSize: 12, fontFamily: "monospace",
  cursor: "pointer", fontWeight: "bold",
  boxShadow: `0 0 14px ${color}33`,
  transition: "box-shadow 0.2s",
});

const smallBtn: React.CSSProperties = {
  background: "#111827", border: "1px solid #1f2937", borderRadius: 5,
  padding: "3px 10px", color: "#4b5563", fontSize: 11, cursor: "pointer",
};
