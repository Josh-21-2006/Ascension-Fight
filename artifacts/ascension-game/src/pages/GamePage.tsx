import React, { useState, useCallback } from "react";
import { GameState, Character, Team } from "../game/types";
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

type ActionMode = "none" | "move" | "attack" | "defend";

export function GamePage() {
  const [state, setState] = useState<GameState>(createInitialState());
  const [actionMode, setActionMode] = useState<ActionMode>("none");
  const [showDefendModal, setShowDefendModal] = useState(false);

  const currentTeamChars = getAliveCharacters(state, state.currentTeam);
  const enemyTeam: Team = state.currentTeam === "toneri" ? "kolan" : "toneri";

  // ─── Phase buttons ────────────────────────────────────────────────────────

  const handleDrawCards = useCallback(() => {
    setState(prev => doGrimoirePhase(prev));
  }, []);

  const handleEndCardPhase = useCallback(() => {
    setState(prev => startActionPhase(prev));
    setActionMode("none");
  }, []);

  // ─── Card phase ───────────────────────────────────────────────────────────

  const handleSelectCharForCards = useCallback((charId: string) => {
    if (state.phase.type !== "card") return;
    setState(prev => selectCharacterForCards(prev, charId));
  }, [state.phase.type]);

  const handleApplyCard = useCallback((cardId: string) => {
    if (state.phase.type !== "card") return;
    setState(prev => applyCardToCharacter(prev, cardId));
  }, [state.phase.type]);

  // ─── Action phase ─────────────────────────────────────────────────────────

  const handleSelectCharForAction = useCallback((charId: string) => {
    if (state.phase.type !== "action") return;
    setState(prev => selectCharacterForAction(prev, charId));
    setActionMode("none");
  }, [state.phase.type]);

  const handleActionMove = useCallback(() => {
    if (!state.selectedActionCharId) return;
    setState(prev => showMoveTiles(prev));
    setActionMode("move");
  }, [state.selectedActionCharId]);

  const handleActionAttack = useCallback(() => {
    if (!state.selectedActionCharId) return;
    setState(prev => showAttackTargets(prev));
    setActionMode("attack");
  }, [state.selectedActionCharId]);

  const handleActionDefend = useCallback(() => {
    if (!state.selectedActionCharId) return;
    setShowDefendModal(true);
    setActionMode("defend");
  }, [state.selectedActionCharId]);

  const handleDefendModalChoice = useCallback((placeBarrier: boolean, cardId?: string) => {
    setShowDefendModal(false);
    setActionMode("none");
    setState(prev => performDefend(prev, placeBarrier, cardId));
  }, []);

  const handleDefendCancel = useCallback(() => {
    setShowDefendModal(false);
    setActionMode("none");
  }, []);

  // ─── Board tile click ──────────────────────────────────────────────────────

  const handleTileClick = useCallback((row: number, col: number) => {
    if (state.phase.type === "gameover") return;

    if (actionMode === "move" && state.phase.type === "action") {
      // Try to move to this tile
      setState(prev => {
        const newState = moveCharacter(prev, row, col);
        return newState;
      });
      setActionMode("none");
      return;
    }

    if (actionMode === "attack" && state.phase.type === "action") {
      // Check if there's an attack target on this tile
      const charOnTile = state.characters.find(c => c.isAlive && c.row === row && c.col === col);
      const barrierOnTile = state.barriers.find(b => b.row === row && b.col === col);
      const isTree = state.tree.hp > 0 && row === state.tree.row && col === state.tree.col;

      if (charOnTile && state.attackTargets.includes(charOnTile.id)) {
        setState(prev => attackCharacter(prev, charOnTile.id));
        setActionMode("none");
        return;
      }
      if (barrierOnTile && state.barrierTargets.includes(barrierOnTile.id)) {
        setState(prev => attackBarrier(prev, barrierOnTile.id));
        setActionMode("none");
        return;
      }
      if (isTree && state.attackTargets.includes("tree")) {
        setState(prev => attackTree(prev));
        setActionMode("none");
        return;
      }
    }

    // Select character for phase
    const charOnTile = state.characters.find(c => c.isAlive && c.row === row && c.col === col);
    if (!charOnTile) return;

    if (state.phase.type === "card" && charOnTile.team === state.currentTeam) {
      setState(prev => selectCharacterForCards(prev, charOnTile.id));
    } else if (state.phase.type === "action" && charOnTile.team === state.currentTeam) {
      setState(prev => selectCharacterForAction(prev, charOnTile.id));
      setActionMode("none");
    }
  }, [state, actionMode]);

  // ─── Reactive defense ─────────────────────────────────────────────────────

  const handleReactiveDefense = useCallback((useCard: boolean, cardId?: string) => {
    setState(prev => resolveReactiveDefense(prev, useCard, cardId));
  }, []);

  // ─── Character select from HUD ─────────────────────────────────────────────

  const handleHudCharSelect = useCallback((charId: string) => {
    if (state.phase.type === "card") handleSelectCharForCards(charId);
    else if (state.phase.type === "action") handleSelectCharForAction(charId);
  }, [state.phase.type, handleSelectCharForCards, handleSelectCharForAction]);

  const handleHudCardClick = useCallback((cardId: string) => {
    if (state.phase.type === "card") handleApplyCard(cardId);
  }, [state.phase.type, handleApplyCard]);

  // ─── Restart ──────────────────────────────────────────────────────────────
  const handleRestart = useCallback(() => {
    setState(createInitialState());
    setActionMode("none");
    setShowDefendModal(false);
  }, []);

  // ─── Pending reactive defense target ──────────────────────────────────────
  const reactiveTarget = state.pendingReactiveDefense
    ? state.characters.find(c => c.id === state.pendingReactiveDefense!.targetId)
    : null;

  const selectedActionChar = state.characters.find(c => c.id === state.selectedActionCharId);

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#050510",
        color: "#e5e7eb",
        fontFamily: "monospace",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Header */}
      <div
        style={{
          background: "#0a0a1e",
          borderBottom: "1px solid #1f2937",
          padding: "8px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <span style={{ color: "#7c3aed", fontWeight: "bold", fontSize: 16 }}>
            ASCENSION
          </span>
          <span style={{ color: "#4b5563", fontSize: 12, marginLeft: 8 }}>
            Battle of the Guardian
          </span>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span style={{ color: "#6b7280", fontSize: 11 }}>Turn {state.turn}</span>
          <span
            style={{
              color: state.currentTeam === "toneri" ? "#3b82f6" : "#ef4444",
              fontWeight: "bold",
              fontSize: 13,
            }}
          >
            {state.currentTeam === "toneri" ? "🔵 Team Toneri" : "🔴 Team Kolan"}
          </span>
          <PhaseTag phase={state.phase.type} />
          <button
            onClick={handleRestart}
            style={{
              background: "#1f2937",
              border: "1px solid #374151",
              borderRadius: 6,
              padding: "4px 10px",
              color: "#9ca3af",
              fontSize: 11,
              cursor: "pointer",
            }}
          >
            Restart
          </button>
        </div>
      </div>

      {/* Game Over Banner */}
      {state.phase.type === "gameover" && (
        <div
          style={{
            background: state.winner === "toneri" ? "#1e3a5f" : "#450a0a",
            borderBottom: `2px solid ${state.winner === "toneri" ? "#3b82f6" : "#dc2626"}`,
            padding: "12px 16px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 20, fontWeight: "bold", color: state.winner === "toneri" ? "#60a5fa" : "#f87171" }}>
            🏆 {state.winner === "toneri" ? "TEAM TONERI WINS!" : "TEAM KOLAN WINS!"}
          </div>
          <div style={{ color: "#d1d5db", fontSize: 13, marginTop: 4 }}>{state.winReason}</div>
          <button
            onClick={handleRestart}
            style={{
              marginTop: 8,
              background: "#7c3aed",
              border: "none",
              borderRadius: 6,
              padding: "6px 20px",
              color: "white",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Play Again
          </button>
        </div>
      )}

      {/* Main layout */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Left panel: Team Toneri */}
        <div
          style={{
            width: 220,
            minWidth: 220,
            background: "#070710",
            borderRight: "1px solid #1f2937",
            padding: 10,
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div style={{ color: "#3b82f6", fontSize: 11, fontWeight: "bold", marginBottom: 4 }}>
            🔵 TEAM TONERI
          </div>
          {state.characters.filter(c => c.team === "toneri").map(char => (
            <CharacterHUD
              key={char.id}
              character={char}
              isSelected={state.selectedCharacterId === char.id || state.selectedActionCharId === char.id}
              isCurrentTeam={state.currentTeam === "toneri" && state.phase.type !== "gameover"}
              phase={state.phase.type}
              onSelect={() => handleHudCharSelect(char.id)}
              onCardClick={state.selectedCharacterId === char.id && state.phase.type === "card" ? handleHudCardClick : undefined}
              showCards
            />
          ))}

          {/* Tree status */}
          <div
            style={{
              background: "#0a0a20",
              border: "1px solid #4c1d95",
              borderRadius: 8,
              padding: 8,
              marginTop: 4,
            }}
          >
            <div style={{ color: "#7c3aed", fontSize: 10, marginBottom: 4 }}>🌲 DARK DUST TREE</div>
            <div style={{ color: "#d1d5db", fontSize: 11 }}>HP: {state.tree.hp}/{state.tree.maxHp}</div>
            <div
              style={{
                background: "#1c1132",
                borderRadius: 4,
                height: 6,
                marginTop: 4,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${(state.tree.hp / state.tree.maxHp) * 100}%`,
                  height: "100%",
                  background: "#7c3aed",
                  transition: "width 0.3s",
                }}
              />
            </div>
            <div style={{ color: "#6b7280", fontSize: 9, marginTop: 4 }}>
              Row 15 Center · DP: 0
            </div>
          </div>
        </div>

        {/* Center: Board */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "8px 0", overflowY: "auto" }}>
          <GameBoard state={state} onTileClick={handleTileClick} />

          {/* Action buttons (action phase only) */}
          {state.phase.type === "action" && state.selectedActionCharId && !state.pendingReactiveDefense && (
            <div
              style={{
                display: "flex",
                gap: 8,
                padding: "8px 12px",
                background: "#0a0a1e",
                borderTop: "1px solid #1f2937",
                width: "100%",
                justifyContent: "center",
              }}
            >
              <ActionButton
                label={actionMode === "move" ? "🟢 Select Tile" : "⬆️ Move"}
                active={actionMode === "move"}
                onClick={handleActionMove}
                disabled={state.usedMoveCard}
                color="#22c55e"
              />
              <ActionButton
                label={actionMode === "attack" ? "🎯 Select Target" : "⚔️ Attack"}
                active={actionMode === "attack"}
                onClick={handleActionAttack}
                color="#ef4444"
              />
              <ActionButton
                label="🛡️ Defend"
                active={actionMode === "defend"}
                onClick={handleActionDefend}
                color="#3b82f6"
              />
            </div>
          )}

          {/* Phase controls */}
          <div
            style={{
              padding: "6px 12px",
              background: "#0a0a1e",
              borderTop: "1px solid #1f2937",
              width: "100%",
              display: "flex",
              justifyContent: "center",
              gap: 8,
            }}
          >
            {state.phase.type === "grimoire" && (
              <button onClick={handleDrawCards} style={primaryBtnStyle("#7c3aed")}>
                🃏 Draw 2 Cards (Grimoire Phase)
              </button>
            )}
            {state.phase.type === "card" && (
              <button onClick={handleEndCardPhase} style={primaryBtnStyle("#22c55e")}>
                ✅ Done with Cards → Action Phase
              </button>
            )}
          </div>

          {/* Legend */}
          <div style={{ padding: "6px 12px", display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
            <LegendItem color="#1e40af" label="[G] Greymon (+2AP, +HP cards)" />
            <LegendItem color="#b45309" label="[Crusher] -2HP on step" />
            <LegendItem color="#dc2626" label="◆ Ice Behemoth (adj=-3HP)" />
            <LegendItem color="#4ade80" label="Reachable tiles" />
          </div>

          {/* Instructions */}
          <div style={{ padding: "4px 12px", color: "#4b5563", fontSize: 10, textAlign: "center" }}>
            {state.phase.type === "grimoire" && "Click 'Draw 2 Cards' to start your turn"}
            {state.phase.type === "card" && !state.selectedCharacterId && "Click a character to select them, then click their cards to apply"}
            {state.phase.type === "card" && state.selectedCharacterId && "Click a card in the inventory to apply it"}
            {state.phase.type === "action" && !state.selectedActionCharId && "Click a character on the board or in the panel to act"}
            {state.phase.type === "action" && state.selectedActionCharId && actionMode === "none" && "Choose an action: Move, Attack, or Defend"}
            {state.phase.type === "action" && actionMode === "move" && "Click a highlighted green tile to move"}
            {state.phase.type === "action" && actionMode === "attack" && "Click a red-highlighted target to attack"}
          </div>
        </div>

        {/* Right panel: Team Kolan + Log */}
        <div
          style={{
            width: 220,
            minWidth: 220,
            background: "#070710",
            borderLeft: "1px solid #1f2937",
            padding: 10,
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div style={{ color: "#ef4444", fontSize: 11, fontWeight: "bold", marginBottom: 4 }}>
            🔴 TEAM KOLAN
          </div>
          {state.characters.filter(c => c.team === "kolan").map(char => (
            <CharacterHUD
              key={char.id}
              character={char}
              isSelected={state.selectedCharacterId === char.id || state.selectedActionCharId === char.id}
              isCurrentTeam={state.currentTeam === "kolan" && state.phase.type !== "gameover"}
              phase={state.phase.type}
              onSelect={() => handleHudCharSelect(char.id)}
              onCardClick={state.selectedCharacterId === char.id && state.phase.type === "card" ? handleHudCardClick : undefined}
              showCards
            />
          ))}

          {/* Game log */}
          <div style={{ marginTop: "auto" }}>
            <div style={{ color: "#6b7280", fontSize: 10, marginBottom: 4 }}>BATTLE LOG</div>
            <GameLog log={state.log} />
          </div>
        </div>
      </div>

      {/* Reactive Defense Modal */}
      {state.pendingReactiveDefense && reactiveTarget && (
        <ReactiveDefenseModal
          target={reactiveTarget}
          rawDamage={state.pendingReactiveDefense.rawDamage}
          onDecide={handleReactiveDefense}
        />
      )}

      {/* Defend Modal */}
      {showDefendModal && selectedActionChar && (
        <DefendModal
          character={selectedActionChar}
          onPlaceBarrier={cardId => handleDefendModalChoice(true, cardId)}
          onGainDP={() => handleDefendModalChoice(false)}
          onCancel={handleDefendCancel}
        />
      )}
    </div>
  );
}

function PhaseTag({ phase }: { phase: string }) {
  const colors: Record<string, string> = {
    grimoire: "#7c3aed",
    card: "#0891b2",
    action: "#d97706",
    gameover: "#374151",
  };
  const labels: Record<string, string> = {
    grimoire: "GRIMOIRE",
    card: "CARD PHASE",
    action: "ACTION",
    gameover: "GAME OVER",
  };
  const color = colors[phase] || "#374151";
  return (
    <span
      style={{
        background: color + "33",
        border: `1px solid ${color}`,
        borderRadius: 4,
        padding: "2px 8px",
        color,
        fontSize: 10,
        fontWeight: "bold",
      }}
    >
      {labels[phase] || phase.toUpperCase()}
    </span>
  );
}

function ActionButton({
  label,
  active,
  onClick,
  disabled,
  color,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  color: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: active ? color + "33" : "#111",
        border: `1px solid ${disabled ? "#333" : active ? color : color + "66"}`,
        borderRadius: 6,
        padding: "6px 14px",
        color: disabled ? "#444" : active ? color : color + "aa",
        fontSize: 12,
        fontFamily: "monospace",
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "all 0.15s",
      }}
    >
      {label}
    </button>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <div style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
      <span style={{ color: "#6b7280", fontSize: 9 }}>{label}</span>
    </div>
  );
}

function primaryBtnStyle(color: string): React.CSSProperties {
  return {
    background: color + "22",
    border: `1px solid ${color}`,
    borderRadius: 6,
    padding: "6px 16px",
    color,
    fontSize: 13,
    fontFamily: "monospace",
    cursor: "pointer",
    fontWeight: "bold",
  };
}
