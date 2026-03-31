import React, { useState, useCallback } from "react";
import { GameState, Character, Team, CharClass } from "../game/types";
import { createInitialState } from "../game/engine";
import {
  doGrimoirePhase,
  selectCharacterForCards,
  applyCardToCharacter,
  startActionPhase,
  selectCharacterForAction,
  showMoveTiles,
  moveCharacter,
  showAttackTargets,
  attackCharacter,
  attackTree,
  attackBarrier,
  performDefend,
  resolveReactiveDefense,
  getAliveCharacters,
} from "../game/engine";
import { GameBoard } from "../components/GameBoard";
import { CharacterHUD } from "../components/CharacterHUD";
import { GameLog } from "../components/GameLog";
import { ReactiveDefenseModal } from "../components/ReactiveDefenseModal";
import { DefendModal } from "../components/DefendModal";
import { CharacterSelectScreen } from "../components/CharacterSelectScreen";

type ActionMode = "none" | "move" | "attack" | "defend";

export function GamePage() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [toneriPicks, setToneriPicks] = useState<CharClass[]>([]);
  const [kolanPicks, setKolanPicks] = useState<CharClass[]>([]);
  const [actionMode, setActionMode] = useState<ActionMode>("none");
  const [showDefendModal, setShowDefendModal] = useState(false);

  // Show character selection if game not started
  if (!gameState) {
    return (
      <CharacterSelectScreen
        onConfirm={(tp, kp) => {
          setToneriPicks(tp);
          setKolanPicks(kp);
          setGameState(createInitialState(tp, kp));
        }}
      />
    );
  }

  const state = gameState;

  return (
    <GameMain
      state={state}
      setState={setGameState}
      actionMode={actionMode}
      setActionMode={setActionMode}
      showDefendModal={showDefendModal}
      setShowDefendModal={setShowDefendModal}
      toneriPicks={toneriPicks}
      kolanPicks={kolanPicks}
      onRestart={() => {
        setGameState(null);
        setActionMode("none");
        setShowDefendModal(false);
      }}
    />
  );
}

function GameMain({
  state,
  setState,
  actionMode,
  setActionMode,
  showDefendModal,
  setShowDefendModal,
  toneriPicks,
  kolanPicks,
  onRestart,
}: {
  state: GameState;
  setState: (s: GameState) => void;
  actionMode: ActionMode;
  setActionMode: (m: ActionMode) => void;
  showDefendModal: boolean;
  setShowDefendModal: (b: boolean) => void;
  toneriPicks: CharClass[];
  kolanPicks: CharClass[];
  onRestart: () => void;
}) {
  // ─── Phase buttons ────────────────────────────────────────────────────────

  const handleDrawCards = useCallback(() => {
    setState(doGrimoirePhase(state));
  }, [state]);

  const handleEndCardPhase = useCallback(() => {
    setState(startActionPhase(state));
    setActionMode("none");
  }, [state]);

  // ─── Card phase ───────────────────────────────────────────────────────────

  const handleSelectCharForCards = useCallback((charId: string) => {
    if (state.phase.type !== "card") return;
    setState(selectCharacterForCards(state, charId));
  }, [state]);

  const handleApplyCard = useCallback((cardId: string) => {
    if (state.phase.type !== "card") return;
    setState(applyCardToCharacter(state, cardId));
  }, [state]);

  // ─── Action phase ─────────────────────────────────────────────────────────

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

  // ─── Board tile click ──────────────────────────────────────────────────────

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

  // ─── Reactive defense ─────────────────────────────────────────────────────

  const handleReactiveDefense = useCallback((useCard: boolean, cardId?: string) => {
    setState(resolveReactiveDefense(state, useCard, cardId));
  }, [state]);

  const handleHudCharSelect = useCallback((charId: string) => {
    if (state.phase.type === "card") handleSelectCharForCards(charId);
    else if (state.phase.type === "action") handleSelectCharForAction(charId);
  }, [state.phase.type]);

  const handleHudCardClick = useCallback((cardId: string) => {
    if (state.phase.type === "card") handleApplyCard(cardId);
  }, [state.phase.type]);

  const reactiveTarget = state.pendingReactiveDefense
    ? state.characters.find(c => c.id === state.pendingReactiveDefense!.targetId)
    : null;
  const selectedActionChar = state.characters.find(c => c.id === state.selectedActionCharId);

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "#050510", color: "#e5e7eb", fontFamily: "monospace", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ background: "#06060f", borderBottom: "1px solid #111827", padding: "6px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
        <div>
          <span style={{ color: "#7c3aed", fontWeight: "bold", fontSize: 15, letterSpacing: 2 }}>ASCENSION</span>
          <span style={{ color: "#374151", fontSize: 11, marginLeft: 8 }}>Battle of the Guardian</span>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span style={{ color: "#374151", fontSize: 11 }}>Turn {state.turn}</span>
          <span style={{ color: state.currentTeam === "toneri" ? "#3b82f6" : "#ef4444", fontWeight: "bold", fontSize: 13 }}>
            {state.currentTeam === "toneri" ? "🔵 Team Toneri" : "🔴 Team Kolan"}
          </span>
          <PhaseTag phase={state.phase.type} />
          <button onClick={onRestart} style={smallBtn}>New Game</button>
        </div>
      </div>

      {/* Game Over */}
      {state.phase.type === "gameover" && (
        <div style={{ background: state.winner === "toneri" ? "#0c1a3a" : "#1a0505", borderBottom: `2px solid ${state.winner === "toneri" ? "#3b82f6" : "#dc2626"}`, padding: "10px 16px", textAlign: "center", flexShrink: 0 }}>
          <div style={{ fontSize: 20, fontWeight: "bold", color: state.winner === "toneri" ? "#60a5fa" : "#f87171" }}>
            🏆 {state.winner === "toneri" ? "TEAM TONERI WINS!" : "TEAM KOLAN WINS!"}
          </div>
          <div style={{ color: "#9ca3af", fontSize: 12, marginTop: 4 }}>{state.winReason}</div>
          <button onClick={onRestart} style={{ marginTop: 8, background: "#7c3aed", border: "none", borderRadius: 6, padding: "6px 20px", color: "white", fontSize: 13, cursor: "pointer" }}>
            Play Again
          </button>
        </div>
      )}

      {/* Main layout */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Left: Toneri */}
        <div style={{ width: 200, minWidth: 200, background: "#06060f", borderRight: "1px solid #111827", padding: 8, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ color: "#3b82f6", fontSize: 10, fontWeight: "bold", marginBottom: 2 }}>🔵 TEAM TONERI</div>
          {state.characters.filter(c => c.team === "toneri").map(char => (
            <CharacterHUD
              key={char.id}
              character={char}
              isSelected={state.selectedCharacterId === char.id || state.selectedActionCharId === char.id}
              isCurrentTeam={state.currentTeam === "toneri" && state.phase.type !== "gameover"}
              phase={state.phase.type}
              onSelect={() => handleHudCharSelect(char.id)}
              onCardClick={state.selectedCharacterId === char.id && state.phase.type === "card" ? handleHudCardClick : undefined}
            />
          ))}
          {/* Tree */}
          <div style={{ background: "#0a0620", border: "1px solid #4c1d95", borderRadius: 8, padding: 8, marginTop: 4 }}>
            <div style={{ color: "#7c3aed", fontSize: 10, marginBottom: 4 }}>🌲 DARK DUST TREE</div>
            <div style={{ color: "#d1d5db", fontSize: 11 }}>HP: {state.tree.hp}/{state.tree.maxHp}</div>
            <div style={{ background: "#1c1132", borderRadius: 4, height: 5, marginTop: 4, overflow: "hidden" }}>
              <div style={{ width: `${(state.tree.hp / state.tree.maxHp) * 100}%`, height: "100%", background: "#7c3aed", transition: "width 0.3s" }} />
            </div>
            <div style={{ color: "#4b5563", fontSize: 9, marginTop: 4 }}>Row 15 Center · 0 DP</div>
          </div>
        </div>

        {/* Center: Board + Controls */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", overflowY: "auto", padding: "6px 8px 0" }}>
          <GameBoard state={state} onTileClick={handleTileClick} />

          {/* Action buttons */}
          {state.phase.type === "action" && state.selectedActionCharId && !state.pendingReactiveDefense && (
            <div style={{ display: "flex", gap: 8, padding: "8px", width: "100%", justifyContent: "center", flexShrink: 0 }}>
              <ActionBtn label={actionMode === "move" ? "🟢 Select Tile" : "⬆️ Move"} active={actionMode === "move"} onClick={handleActionMove} disabled={state.usedMoveCard} color="#22c55e" />
              <ActionBtn label={actionMode === "attack" ? "🎯 Select Target" : "⚔️ Attack"} active={actionMode === "attack"} onClick={handleActionAttack} color="#ef4444" />
              <ActionBtn label="🛡️ Defend" active={actionMode === "defend"} onClick={handleActionDefend} color="#3b82f6" />
            </div>
          )}

          {/* Phase controls */}
          <div style={{ padding: "6px 8px", width: "100%", display: "flex", justifyContent: "center", gap: 8, flexShrink: 0 }}>
            {state.phase.type === "grimoire" && (
              <button onClick={handleDrawCards} style={phaseBtnStyle("#7c3aed")}>🃏 Draw Cards (Grimoire Phase)</button>
            )}
            {state.phase.type === "card" && (
              <button onClick={handleEndCardPhase} style={phaseBtnStyle("#22c55e")}>✅ Done → Action Phase</button>
            )}
          </div>

          {/* Legend */}
          <div style={{ padding: "4px 8px", display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", flexShrink: 0 }}>
            <LegendItem color="#1e3a8a" label="[G] Greymon +2AP/+HP" />
            <LegendItem color="#92400e" label="[W] Crusher -2HP" />
            <LegendItem color="#7f1d1d" label="◆ Ice Behemoth adj=-3HP" />
            <LegendItem color="#14532d" label="Green=Move range" />
          </div>

          {/* Instruction */}
          <div style={{ color: "#374151", fontSize: 10, textAlign: "center", padding: "4px 8px", flexShrink: 0 }}>
            {state.phase.type === "grimoire" && "Click 'Draw Cards' to start your turn"}
            {state.phase.type === "card" && !state.selectedCharacterId && "Click a character to select, then click their cards to apply"}
            {state.phase.type === "card" && state.selectedCharacterId && "Click a card to apply it to the selected character"}
            {state.phase.type === "action" && !state.selectedActionCharId && "Click your character on the board or panel to select"}
            {state.phase.type === "action" && state.selectedActionCharId && actionMode === "none" && "Choose: Move, Attack, or Defend"}
            {actionMode === "move" && "Click a highlighted green tile to move there"}
            {actionMode === "attack" && "Click a red-highlighted target to attack"}
          </div>
        </div>

        {/* Right: Kolan + Log */}
        <div style={{ width: 200, minWidth: 200, background: "#06060f", borderLeft: "1px solid #111827", padding: 8, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ color: "#ef4444", fontSize: 10, fontWeight: "bold", marginBottom: 2 }}>🔴 TEAM KOLAN</div>
          {state.characters.filter(c => c.team === "kolan").map(char => (
            <CharacterHUD
              key={char.id}
              character={char}
              isSelected={state.selectedCharacterId === char.id || state.selectedActionCharId === char.id}
              isCurrentTeam={state.currentTeam === "kolan" && state.phase.type !== "gameover"}
              phase={state.phase.type}
              onSelect={() => handleHudCharSelect(char.id)}
              onCardClick={state.selectedCharacterId === char.id && state.phase.type === "card" ? handleHudCardClick : undefined}
            />
          ))}
          <div style={{ marginTop: "auto" }}>
            <div style={{ color: "#374151", fontSize: 10, marginBottom: 4 }}>BATTLE LOG</div>
            <GameLog log={state.log} />
          </div>
        </div>
      </div>

      {/* Modals */}
      {state.pendingReactiveDefense && reactiveTarget && (
        <ReactiveDefenseModal target={reactiveTarget} rawDamage={state.pendingReactiveDefense.rawDamage} onDecide={handleReactiveDefense} />
      )}
      {showDefendModal && selectedActionChar && (
        <DefendModal
          character={selectedActionChar}
          onPlaceBarrier={cardId => handleDefendChoice(true, cardId)}
          onGainDP={() => handleDefendChoice(false)}
          onCancel={() => { setShowDefendModal(false); setActionMode("none"); }}
        />
      )}
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function PhaseTag({ phase }: { phase: string }) {
  const map: Record<string, [string, string]> = {
    grimoire: ["#7c3aed", "GRIMOIRE"],
    card: ["#0891b2", "CARD"],
    action: ["#d97706", "ACTION"],
    gameover: ["#374151", "OVER"],
  };
  const [color, label] = map[phase] || ["#374151", phase];
  return (
    <span style={{ background: color + "22", border: `1px solid ${color}`, borderRadius: 4, padding: "2px 7px", color, fontSize: 10, fontWeight: "bold" }}>
      {label}
    </span>
  );
}

function ActionBtn({ label, active, onClick, disabled, color }: { label: string; active: boolean; onClick: () => void; disabled?: boolean; color: string }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: active ? color + "25" : "#0a0a14",
      border: `1px solid ${disabled ? "#1f2937" : active ? color : color + "55"}`,
      borderRadius: 6, padding: "6px 14px",
      color: disabled ? "#374151" : active ? color : color + "99",
      fontSize: 12, fontFamily: "monospace", cursor: disabled ? "not-allowed" : "pointer", transition: "all 0.15s",
    }}>
      {label}
    </button>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <div style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
      <span style={{ color: "#374151", fontSize: 9 }}>{label}</span>
    </div>
  );
}

const phaseBtnStyle = (color: string): React.CSSProperties => ({
  background: color + "18", border: `1px solid ${color}`, borderRadius: 6, padding: "6px 14px",
  color, fontSize: 12, fontFamily: "monospace", cursor: "pointer", fontWeight: "bold",
});

const smallBtn: React.CSSProperties = {
  background: "#111827", border: "1px solid #1f2937", borderRadius: 5, padding: "3px 10px",
  color: "#6b7280", fontSize: 11, cursor: "pointer",
};
