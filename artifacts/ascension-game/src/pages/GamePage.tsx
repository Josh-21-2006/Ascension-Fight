import React, { useState, useCallback, useEffect, useRef } from "react";
import { GameState, CharClass, GameMode, Character } from "../game/types";
import { CLASS_DEFS } from "../game/types";
import { createInitialState } from "../game/engine";
import {
  doGrimoirePhase, selectCharacterForCards, applyCardToCharacter,
  startActionPhase, selectCharacterForAction, showMoveTiles,
  moveCharacter, showAttackTargets, attackCharacter, attackTree,
  attackBarrier, performDefend, resolveReactiveDefense,
} from "../game/engine";
import { aiDoGrimoire, aiDoCards, aiDoAction } from "../game/ai";
import { GameBoard } from "../components/GameBoard";
import { ReactiveDefenseModal } from "../components/ReactiveDefenseModal";
import { DefendModal } from "../components/DefendModal";
import { AnixiaPanel } from "../components/AnixiaPanel";
import { HowToPlayOverlay } from "../components/HowToPlayOverlay";

type ActionMode = "none" | "move" | "attack" | "defend";

interface GamePageProps {
  toneriPicks: CharClass[];
  kolanPicks: CharClass[];
  gameMode: GameMode;
  onRestart: () => void;
}

function getLogColor(entry: string): string {
  if (entry.includes("⚔️")) return "#fbbf24";
  if (entry.includes("💀")) return "#ef4444";
  if (entry.includes("🏆")) return "#a78bfa";
  if (entry.includes("🧱")) return "#d97706";
  if (entry.includes("⚡")) return "#eab308";
  if (entry.includes("🧊")) return "#60a5fa";
  if (entry.includes("🛡️")) return "#3b82f6";
  if (entry.includes("🌲")) return "#7c3aed";
  if (entry.includes("──")) return "#374151";
  return "#9ca3af";
}

// ── Compact character pip for the stats strip ──────────────────────────────
function CharPip({
  char, isCurrentTeam, isSelected, phase, onSelect, onCardClick,
}: {
  char: Character; isCurrentTeam: boolean; isSelected: boolean;
  phase: string; onSelect: () => void; onCardClick?: (cardId: string) => void;
}) {
  const tc = char.team === "toneri" ? "#3b82f6" : "#ef4444";
  const hpPct = char.hp / char.maxHp;
  const hpColor = hpPct > 0.6 ? "#22c55e" : hpPct > 0.3 ? "#f59e0b" : "#ef4444";
  const cls = CLASS_DEFS[char.charClass];

  if (!char.isAlive) {
    return (
      <div style={{ flex: 1, minWidth: 0, padding: "4px 4px", opacity: 0.35, textAlign: "center" }}>
        <div style={{ fontSize: 11 }}>💀</div>
        <div style={{ color: "#374151", fontSize: 8, fontFamily: "monospace" }}>fallen</div>
      </div>
    );
  }

  return (
    <div
      onClick={isCurrentTeam ? onSelect : undefined}
      style={{
        flex: 1, minWidth: 0, padding: "3px 5px",
        background: isSelected ? tc + "22" : "transparent",
        border: `1px solid ${isSelected ? tc : tc + "22"}`,
        borderRadius: 6, cursor: isCurrentTeam ? "pointer" : "default",
        display: "flex", flexDirection: "column", gap: 2,
        transition: "all 0.15s",
      }}
    >
      {/* Icon + name */}
      <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
        <span style={{ fontSize: 11 }}>{cls.icon}</span>
        <span style={{ color: tc, fontSize: 8, fontFamily: "monospace", fontWeight: "bold", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
          {char.name.split("-")[1] || char.name}
        </span>
        {char.inventory.length > 0 && (
          <span style={{ color: "#4b5563", fontSize: 7, marginLeft: "auto" }}>[{char.inventory.length}]</span>
        )}
      </div>
      {/* HP bar */}
      <div style={{ background: "#111", borderRadius: 2, height: 3, overflow: "hidden" }}>
        <div style={{ width: `${hpPct * 100}%`, height: "100%", background: hpColor, transition: "width 0.3s" }} />
      </div>
      {/* Stats */}
      <div style={{ display: "flex", gap: 4, fontSize: 7, fontFamily: "monospace" }}>
        <span style={{ color: "#ef4444" }}>A{char.ap}</span>
        <span style={{ color: "#3b82f6" }}>D{char.dp + char.tempDp}</span>
        <span style={{ color: "#22c55e" }}>M{char.mp}</span>
      </div>
      {/* Inventory cards (when selected in card phase) */}
      {isSelected && phase === "card" && char.inventory.length > 0 && onCardClick && (
        <div style={{ display: "flex", gap: 2, flexWrap: "wrap", marginTop: 2 }}>
          {char.inventory.map(card => {
            const cardColors: Record<string, string> = { atk: "#ef4444", def: "#3b82f6", mov: "#22c55e", hp: "#a78bfa" };
            const cc = cardColors[card.type] || "#9ca3af";
            return (
              <button key={card.id}
                onClick={e => { e.stopPropagation(); onCardClick(card.id); }}
                style={{
                  background: cc + "22", border: `1px solid ${cc}66`,
                  borderRadius: 3, padding: "1px 4px", color: cc,
                  fontSize: 8, fontFamily: "monospace", cursor: "pointer",
                }}>
                {card.type.toUpperCase()} +{card.value}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────
export function GamePage({ toneriPicks, kolanPicks, gameMode, onRestart }: GamePageProps) {
  const [state, setState] = useState<GameState>(() => createInitialState(toneriPicks, kolanPicks));
  const [actionMode, setActionMode] = useState<ActionMode>("none");
  const [showDefendModal, setShowDefendModal] = useState(false);
  const [showHowTo, setShowHowTo] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [flashTeam, setFlashTeam] = useState<"toneri" | "kolan" | null>(null);
  const prevLogLen = useRef(state.log.length);
  const logEndRef = useRef<HTMLDivElement>(null);

  // ── Fullscreen ─────────────────────────────────────────────────────────────
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // ── Flash effect on hit ────────────────────────────────────────────────────
  useEffect(() => {
    if (state.log.length > prevLogLen.current) {
      const last = state.log[state.log.length - 1];
      if (last.includes("defeated") || last.includes("damage")) {
        setFlashTeam(last.includes("T-") ? "kolan" : "toneri");
        setTimeout(() => setFlashTeam(null), 500);
      }
      prevLogLen.current = state.log.length;
      logEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [state.log]);

  // ── Anixia AI ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (gameMode !== "vs-ai") return;
    if (state.phase.type === "gameover") return;

    if (state.pendingReactiveDefense) {
      const defender = state.characters.find(c => c.id === state.pendingReactiveDefense!.targetId);
      if (defender && defender.team === "kolan") {
        const defCard = defender.inventory.find(c => c.type === "def");
        const t = setTimeout(() => setState(s => resolveReactiveDefense(s, !!defCard, defCard?.id)), 500);
        return () => clearTimeout(t);
      }
      return;
    }

    if (state.currentTeam !== "kolan") return;

    if (state.phase.type === "grimoire") {
      const t = setTimeout(() => setState(s => aiDoGrimoire(s)), 260);
      return () => clearTimeout(t);
    }
    if (state.phase.type === "card") {
      const t = setTimeout(() => setState(s => aiDoCards(s)), 180);
      return () => clearTimeout(t);
    }
    if (state.phase.type === "action") {
      const t = setTimeout(() => setState(s => aiDoAction(s)), 320);
      return () => clearTimeout(t);
    }
  }, [gameMode, state.currentTeam, state.phase.type, state.turn, state.pendingReactiveDefense]);

  // ── Derived ────────────────────────────────────────────────────────────────
  const isAITurn = gameMode === "vs-ai" && state.currentTeam === "kolan";
  const isGameOver = state.phase.type === "gameover";
  const reactiveTarget = state.pendingReactiveDefense
    ? state.characters.find(c => c.id === state.pendingReactiveDefense!.targetId) : null;
  const selectedActionChar = state.characters.find(c => c.id === state.selectedActionCharId);
  const toneriChars = state.characters.filter(c => c.team === "toneri");
  const kolanChars = state.characters.filter(c => c.team === "kolan");

  // ── Handlers ───────────────────────────────────────────────────────────────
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
    if (isGameOver || isAITurn) return;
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
        setState(attackCharacter(state, charOnTile.id)); setActionMode("none"); return;
      }
      if (barrierOnTile && state.barrierTargets.includes(barrierOnTile.id)) {
        setState(attackBarrier(state, barrierOnTile.id)); setActionMode("none"); return;
      }
      if (isTree && state.attackTargets.includes("tree")) {
        setState(attackTree(state)); setActionMode("none"); return;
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
  }, [state, actionMode, isAITurn, isGameOver]);

  const handleReactiveDefense = useCallback((useCard: boolean, cardId?: string) => {
    setState(resolveReactiveDefense(state, useCard, cardId));
  }, [state]);

  const handlePipSelect = useCallback((charId: string) => {
    if (state.phase.type === "card") handleSelectCharForCards(charId);
    else if (state.phase.type === "action") handleSelectCharForAction(charId);
  }, [state.phase.type, handleSelectCharForCards, handleSelectCharForAction]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{
      height: "100dvh", maxHeight: "100dvh",
      background: flashTeam ? (flashTeam === "toneri" ? "#02020f" : "#08020a") : "#020208",
      color: "#e5e7eb", fontFamily: "monospace",
      display: "flex", flexDirection: "column", overflow: "hidden",
      transition: "background 0.3s",
    }}>

      {/* ── Header ── */}
      <div style={{
        background: "#0a0a18", borderBottom: "1px solid #1a1a3a",
        padding: "3px 10px", display: "flex", justifyContent: "space-between",
        alignItems: "center", flexShrink: 0, gap: 8,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ color: "#7c3aed", fontWeight: "bold", fontSize: 13, letterSpacing: 3 }}>ASCENSION</span>
          {gameMode === "vs-ai" && (
            <span style={{ color: "#6d28d9", fontSize: 8, background: "#1e0a3a", border: "1px solid #4c1d95", borderRadius: 4, padding: "1px 5px" }}>VS ANIXIA</span>
          )}
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span style={{ color: "#2a2a4a", fontSize: 9 }}>T{state.turn}</span>
          <TeamBadge team={state.currentTeam} />
          <PhaseTag phase={state.phase.type} isAITurn={isAITurn} />
          <button onClick={() => setShowHowTo(true)} style={iconBtn} title="How to Play">?</button>
          <button onClick={toggleFullscreen} style={iconBtn} title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}>
            {isFullscreen ? "⊡" : "⛶"}
          </button>
          <button onClick={onRestart} style={{ ...iconBtn, fontSize: 9 }}>↩</button>
        </div>
      </div>

      {/* ── Game Over Banner ── */}
      {isGameOver && (
        <div style={{
          background: `linear-gradient(90deg, transparent, ${state.winner === "toneri" ? "#1e3a8a" : "#7f1d1d"}, transparent)`,
          borderBottom: `2px solid ${state.winner === "toneri" ? "#3b82f6" : "#dc2626"}`,
          padding: "5px 16px", textAlign: "center", flexShrink: 0,
        }}>
          <div style={{ fontSize: 16, fontWeight: "bold", color: state.winner === "toneri" ? "#60a5fa" : "#f87171", letterSpacing: 2 }}>
            {state.winner === "toneri" ? "TEAM TONERI VICTORIOUS!" : "TEAM KOLAN VICTORIOUS!"}
          </div>
          <div style={{ color: "#9ca3af", fontSize: 9 }}>{state.winReason}</div>
          <button onClick={onRestart} style={{ marginTop: 4, background: "linear-gradient(135deg, #7c3aed, #4f46e5)", border: "none", borderRadius: 5, padding: "3px 16px", color: "white", fontSize: 11, cursor: "pointer" }}>
            Play Again
          </button>
        </div>
      )}

      {/* ── Stats strip: Toneri | Tree | Kolan ── */}
      <div style={{
        display: "flex", alignItems: "stretch", gap: 3, padding: "3px 6px",
        borderBottom: "1px solid #0f0f20", flexShrink: 0, background: "#05050e",
      }}>
        {/* Toneri chars */}
        <div style={{ display: "flex", flex: 1, gap: 3, minWidth: 0 }}>
          {toneriChars.map(char => (
            <CharPip key={char.id} char={char}
              isCurrentTeam={state.currentTeam === "toneri" && !isGameOver}
              isSelected={state.selectedCharacterId === char.id || state.selectedActionCharId === char.id}
              phase={state.phase.type}
              onSelect={() => handlePipSelect(char.id)}
              onCardClick={state.selectedCharacterId === char.id && state.phase.type === "card" ? handleApplyCard : undefined}
            />
          ))}
        </div>

        {/* Tree */}
        <div style={{
          background: "#06020f", border: "1px solid #2d1b6e", borderRadius: 6,
          padding: "3px 7px", flexShrink: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 2,
        }}>
          <div style={{ color: "#7c3aed", fontSize: 9, fontWeight: "bold", textAlign: "center" }}>🌲</div>
          <div style={{ color: "#d1d5db", fontSize: 8, textAlign: "center", fontFamily: "monospace" }}>{state.tree.hp}/{state.tree.maxHp}</div>
          <div style={{ background: "#1c1132", borderRadius: 2, height: 3, width: 36, overflow: "hidden" }}>
            <div style={{ width: `${(state.tree.hp / state.tree.maxHp) * 100}%`, height: "100%", background: "#7c3aed" }} />
          </div>
        </div>

        {/* Kolan chars */}
        <div style={{ display: "flex", flex: 1, gap: 3, minWidth: 0 }}>
          {kolanChars.map(char => (
            <CharPip key={char.id} char={char}
              isCurrentTeam={state.currentTeam === "kolan" && !isGameOver && !isAITurn}
              isSelected={state.selectedCharacterId === char.id || state.selectedActionCharId === char.id}
              phase={state.phase.type}
              onSelect={() => handlePipSelect(char.id)}
              onCardClick={state.selectedCharacterId === char.id && state.phase.type === "card" ? handleApplyCard : undefined}
            />
          ))}
        </div>
      </div>

      {/* ── Board (full width) ── */}
      <div style={{
        flex: 1, display: "flex", flexDirection: "column", justifyContent: "center",
        alignItems: "center", overflow: "hidden", minHeight: 0,
        perspective: "1100px", perspectiveOrigin: "50% 40%",
      }}>
        <div style={{
          transform: "rotateX(36deg) rotateY(-6deg) rotateZ(1deg)",
          transformOrigin: "center center", transformStyle: "flat",
          filter: "drop-shadow(0 12px 20px #000000cc)",
        }}>
          <GameBoard state={state} onTileClick={handleTileClick} />
        </div>
      </div>

      {/* ── Bottom panel ── */}
      <div style={{
        background: "#060612", borderTop: "1px solid #0f0f20",
        padding: "4px 8px", flexShrink: 0, display: "flex", flexDirection: "column", gap: 3,
      }}>
        {/* Controls row */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {state.phase.type === "grimoire" && !isAITurn && (
            <button onClick={handleDrawCards} style={phaseBtn("#7c3aed")}>🃏 Draw Grimoire</button>
          )}
          {state.phase.type === "card" && !isAITurn && (
            <button onClick={handleEndCardPhase} style={phaseBtn("#22c55e")}>✅ Confirm → Act</button>
          )}
          {state.phase.type === "action" && state.selectedActionCharId && !state.pendingReactiveDefense && !isAITurn && (
            <>
              <ActBtn label={actionMode === "move" ? "🟢 Pick tile…" : "Move"} active={actionMode === "move"} onClick={handleActionMove} color="#22c55e" />
              <ActBtn label={actionMode === "attack" ? "🎯 Pick target…" : "Attack"} active={actionMode === "attack"} onClick={handleActionAttack} color="#ef4444" />
              <ActBtn label="Defend" active={actionMode === "defend"} onClick={handleActionDefend} color="#3b82f6" />
            </>
          )}
          {isAITurn && state.phase.type !== "gameover" && (
            <span style={{ color: "#6d28d9", fontSize: 10, fontStyle: "italic", animation: "pulse 1s infinite alternate" }}>
              🟣 Anixia is playing…
            </span>
          )}
          {/* Anixia strip */}
          <div style={{ flex: 1, minWidth: 0, marginLeft: 6 }}>
            <AnixiaPanel state={state} compact />
          </div>
        </div>

        {/* Battle log — last 3 entries */}
        <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 1 }}>
          <span style={{ color: "#1f2937", fontSize: 8, flexShrink: 0, alignSelf: "center" }}>LOG</span>
          {state.log.slice(-4).map((entry, i) => (
            <span key={i} style={{
              color: getLogColor(entry), fontSize: 8, fontFamily: "monospace",
              whiteSpace: "nowrap", opacity: i === 3 ? 1 : 0.5 + i * 0.15,
            }}>{entry}</span>
          ))}
          <div ref={logEndRef} />
        </div>
      </div>

      {/* Modals */}
      {state.pendingReactiveDefense && reactiveTarget && !isAITurn && (
        <ReactiveDefenseModal target={reactiveTarget} rawDamage={state.pendingReactiveDefense.rawDamage} onDecide={handleReactiveDefense} />
      )}
      {showDefendModal && selectedActionChar && (
        <DefendModal character={selectedActionChar}
          onPlaceBarrier={cardId => handleDefendChoice(true, cardId)}
          onGainDP={() => handleDefendChoice(false)}
          onCancel={() => { setShowDefendModal(false); setActionMode("none"); }}
        />
      )}
      {showHowTo && <HowToPlayOverlay onClose={() => setShowHowTo(false)} />}

      <style>{`
        @keyframes pulse { 0%{opacity:1} 100%{opacity:0.4} }
        @keyframes fadeIn { 0%{opacity:0;transform:translateY(-8px)} 100%{opacity:1;transform:none} }
      `}</style>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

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
    gameover: { label: "Done", color: "#6b7280" },
  };
  const info = map[phase] || { label: phase, color: "#6b7280" };
  return (
    <span style={{ background: info.color + "22", border: `1px solid ${info.color}55`, borderRadius: 4, padding: "1px 6px", color: info.color, fontSize: 9 }}>
      {isAITurn && phase !== "gameover" ? "🟣 AI" : info.label}
    </span>
  );
}

function ActBtn({ label, active, onClick, color }: { label: string; active: boolean; onClick: () => void; color: string }) {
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

const iconBtn: React.CSSProperties = {
  background: "none", border: "1px solid #1a1a3a", borderRadius: 5,
  padding: "2px 7px", color: "#6b7280", fontSize: 12, cursor: "pointer", fontFamily: "monospace",
};

function phaseBtn(color: string): React.CSSProperties {
  return {
    background: color + "22", border: `1px solid ${color}66`, borderRadius: 6,
    padding: "4px 10px", color, fontSize: 10, cursor: "pointer",
    fontFamily: "monospace", fontWeight: "bold",
  };
}
