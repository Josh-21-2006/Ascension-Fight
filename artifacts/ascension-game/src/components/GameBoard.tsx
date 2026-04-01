import React from "react";
import { GameState } from "../game/types";
import { ICE_BEHEMOTH_TILES } from "../game/grid";

interface GameBoardProps {
  state: GameState;
  onTileClick: (row: number, col: number) => void;
}

// ─── Landscape layout ─────────────────────────────────────────────────────────
// Game rows 1–15 go LEFT → RIGHT (row 1 = start, row 15 = tree)
// Game cols 0/1/2 go TOP → BOTTOM (3 parallel lanes)
const HW = 30;        // diamond half-width (x)
const RH = 30;        // diamond half-height (y) — square diamond
const ROW_STEP = 68;  // x distance between game rows
const COL_STEP = 106; // y distance between game lanes
const LEFT_MARGIN = 54;
const TOP_MARGIN = 22;
const ROWS = 15;
const COLS = 3;

function tx(row: number): number { return LEFT_MARGIN + (row - 1) * ROW_STEP + HW; }
function ty(col: number): number { return TOP_MARGIN + col * COL_STEP + RH; }

const SVG_W = tx(ROWS) + HW + 22;
const SVG_H = ty(COLS - 1) + RH + 22;
// SVG_W ≈ 1086, SVG_H ≈ 316

function dPts(cx: number, cy: number, hw = HW, rh = RH): string {
  return `${cx},${cy - rh} ${cx + hw},${cy} ${cx},${cy + rh} ${cx - hw},${cy}`;
}

// Gap y-ranges between lanes (water)
const GAP_01_Y1 = ty(0) + RH + 2;
const GAP_01_Y2 = ty(1) - RH - 2;
const GAP_12_Y1 = ty(1) + RH + 2;
const GAP_12_Y2 = ty(2) - RH - 2;

export function GameBoard({ state, onTileClick }: GameBoardProps) {
  const { characters, barriers, tree, highlightedTiles, attackTargets, barrierTargets } = state;

  return (
    <div style={{ width: "100%", overflowX: "auto", overflowY: "hidden", flexShrink: 0 }}>
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        width="100%"
        style={{ display: "block", minWidth: 520 }}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <radialGradient id="bg-radial" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#0a0a1e" />
            <stop offset="100%" stopColor="#000008" />
          </radialGradient>
          <linearGradient id="laneGrad0" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.18" />
            <stop offset="50%" stopColor="#1e3a8a" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id="laneGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4c1d95" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="laneGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7f1d1d" stopOpacity="0.18" />
            <stop offset="50%" stopColor="#7f1d1d" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id="bridgeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.2" />
          </linearGradient>
          <filter id="glow-sel">
            <feGaussianBlur stdDeviation="2.5" result="b" />
            <feComposite in="SourceGraphic" in2="b" operator="over" />
          </filter>
        </defs>

        {/* Background */}
        <rect width={SVG_W} height={SVG_H} fill="url(#bg-radial)" />

        {/* Stars */}
        {[...Array(18)].map((_, i) => (
          <circle key={i} cx={30 + (i * 61) % (SVG_W - 60)} cy={8 + (i * 37 + i * i) % (SVG_H - 16)} r={0.8} fill="white" opacity={0.15 + (i % 5) * 0.06} />
        ))}

        {/* Lane tracks (subtle background for each lane) */}
        <rect x={LEFT_MARGIN - 6} y={ty(0) - RH - 2} width={SVG_W - LEFT_MARGIN} height={RH * 2 + 4} rx={4} fill="url(#laneGrad0)" />
        <rect x={LEFT_MARGIN - 6} y={ty(1) - RH - 2} width={SVG_W - LEFT_MARGIN} height={RH * 2 + 4} rx={4} fill="url(#laneGrad1)" />
        <rect x={LEFT_MARGIN - 6} y={ty(2) - RH - 2} width={SVG_W - LEFT_MARGIN} height={RH * 2 + 4} rx={4} fill="url(#laneGrad2)" />

        {/* Lane labels on left */}
        <text x={LEFT_MARGIN - 10} y={ty(0) + 4} textAnchor="end" fill="#3b82f6" fontSize="10" fontFamily="monospace" fontWeight="bold">L</text>
        <text x={LEFT_MARGIN - 10} y={ty(1) + 4} textAnchor="end" fill="#7c3aed" fontSize="10" fontFamily="monospace" fontWeight="bold">C</text>
        <text x={LEFT_MARGIN - 10} y={ty(2) + 4} textAnchor="end" fill="#dc2626" fontSize="10" fontFamily="monospace" fontWeight="bold">R</text>

        {/* "START" arrow on left */}
        <text x={LEFT_MARGIN - 10} y={ty(1) - 18} textAnchor="end" fill="#2a2a4a" fontSize="8" fontFamily="monospace">START</text>
        <line x1={LEFT_MARGIN - 2} y1={ty(1) - 16} x2={LEFT_MARGIN + 6} y2={ty(1) - 10} stroke="#2a2a4a" strokeWidth={1} markerEnd="url(#arrow)" />

        {/* "TREE" arrow on right */}
        <text x={SVG_W - 6} y={ty(1) - 18} textAnchor="end" fill="#7c3aed" fontSize="8" fontFamily="monospace">TREE ▶</text>

        {/* Row number ticks at top */}
        {Array.from({ length: ROWS }, (_, i) => {
          const row = i + 1;
          return (
            <text key={row} x={tx(row)} y={TOP_MARGIN - 6} textAnchor="middle" fill={row % 5 === 0 ? "#2a2a5a" : "#161628"} fontSize="8" fontFamily="monospace">{row}</text>
          );
        })}

        {/* Bridges at rows 4 and 8 (vertical connectors between lanes) */}
        {[4, 8].map(bridgeRow => {
          const bx = tx(bridgeRow);
          return (
            <g key={`bridge-${bridgeRow}`}>
              {/* Lane 0–1 connector */}
              <rect x={bx - 5} y={GAP_01_Y1} width={10} height={GAP_01_Y2 - GAP_01_Y1} rx={3} fill="url(#bridgeGrad)" />
              {/* Lane 1–2 connector */}
              <rect x={bx - 5} y={GAP_12_Y1} width={10} height={GAP_12_Y2 - GAP_12_Y1} rx={3} fill="url(#bridgeGrad)" />
              {/* Bridge label */}
              <text x={bx} y={TOP_MARGIN - 1} textAnchor="middle" fill="#1d4ed8" fontSize="7" fontFamily="monospace" letterSpacing="0.3">BRG</text>
            </g>
          );
        })}

        {/* All tiles */}
        {Array.from({ length: ROWS }, (_, ri) => {
          const row = ri + 1;
          return Array.from({ length: COLS }, (_, col) => {
            const tileCx = tx(row);
            const tileCy = ty(col);

            const isHighlighted = highlightedTiles.some(t => t.row === row && t.col === col);
            const isIceBehemoth = ICE_BEHEMOTH_TILES.some(t => t.row === row && t.col === col);
            const isGreymonTile = row === 4 || row === 15;
            const isCrusherTile = row === 8 && col === 1;
            const isTreeTile = row === 15 && col === 1;

            const charOnTile = characters.find(c => c.isAlive && c.row === row && c.col === col);
            const barrierOnTile = barriers.find(b => b.row === row && b.col === col);
            const isTreePresent = isTreeTile && tree.hp > 0;
            const isCharTarget = charOnTile && attackTargets.includes(charOnTile.id);
            const isBarrierTarget = barrierOnTile && barrierTargets.includes(barrierOnTile.id);
            const isTreeTarget = isTreeTile && attackTargets.includes("tree");
            const isTargetable = isCharTarget || isBarrierTarget || isTreeTarget;
            const isCurrentSelected = state.selectedCharacterId === charOnTile?.id || state.selectedActionCharId === charOnTile?.id;
            const isClickable = isHighlighted || isTargetable || charOnTile?.team === state.currentTeam;

            // Fill
            let fill = "#0a0a1a";
            if (isTargetable) fill = "#2a0808";
            else if (isHighlighted) fill = "#062010";
            else if (isTreeTile) fill = "#100428";
            else if (isGreymonTile) fill = "#0c1a52";
            else if (isCrusherTile) fill = "#1e0d00";
            else if (isIceBehemoth) fill = "#1a0404";

            // Stroke
            let stroke = "#1a1a30";
            let strokeW = 1.2;
            if (isTargetable) { stroke = "#ef4444"; strokeW = 2; }
            else if (isHighlighted) { stroke = "#22c55e"; strokeW = 2; }
            else if (isTreeTile) { stroke = "#7c3aed"; strokeW = 1.8; }
            else if (isGreymonTile) { stroke = "#1d4ed8"; strokeW = 1.5; }
            else if (isCrusherTile) { stroke = "#d97706"; strokeW = 1.5; }
            else if (isIceBehemoth) { stroke = "#dc2626"; strokeW = 1.5; }

            return (
              <g key={`${row}-${col}`}>
                {/* Glow aura */}
                {isHighlighted && <polygon points={dPts(tileCx, tileCy, HW + 5, RH + 5)} fill="#22c55e" opacity={0.1} />}
                {isTargetable && <polygon points={dPts(tileCx, tileCy, HW + 5, RH + 5)} fill="#ef4444" opacity={0.15} />}
                {isGreymonTile && !charOnTile && <polygon points={dPts(tileCx, tileCy, HW + 4, RH + 4)} fill="#1d4ed8" opacity={0.08} />}

                {/* Main tile */}
                <polygon
                  points={dPts(tileCx, tileCy)}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={strokeW}
                  style={{ cursor: isClickable ? "pointer" : "default" }}
                  onClick={() => onTileClick(row, col)}
                />

                {/* Inner diamond detail */}
                {!charOnTile && !barrierOnTile && !isTreePresent && (
                  <polygon points={dPts(tileCx, tileCy, HW * 0.42, RH * 0.42)} fill="none"
                    stroke={isGreymonTile ? "#1d4ed820" : isIceBehemoth ? "#dc262620" : "#ffffff08"}
                    strokeWidth={0.8} />
                )}

                {/* Tile labels */}
                {isGreymonTile && !isTreeTile && !charOnTile && !barrierOnTile && (
                  <text x={tileCx} y={tileCy + 3} textAnchor="middle" fill="#3b82f6" fontSize="9" fontFamily="monospace" fontWeight="bold">G</text>
                )}
                {isCrusherTile && !charOnTile && !barrierOnTile && (
                  <text x={tileCx} y={tileCy + 3} textAnchor="middle" fill="#f59e0b" fontSize="9" fontFamily="monospace" fontWeight="bold">W</text>
                )}
                {isIceBehemoth && !charOnTile && !barrierOnTile && (
                  <g>
                    <polygon points={dPts(tileCx, tileCy, HW * 0.55, RH * 0.55)} fill="#450a0a" stroke="#dc2626" strokeWidth={1} />
                    <text x={tileCx} y={tileCy + 3} textAnchor="middle" fill="#fca5a5" fontSize="7" fontFamily="monospace">ICE</text>
                  </g>
                )}

                {/* START zone dots */}
                {row <= 3 && col === 0 && !charOnTile && (
                  <circle cx={tileCx} cy={tileCy} r={3} fill="#1d4ed8" opacity={0.4} />
                )}
                {row <= 3 && col === 2 && !charOnTile && (
                  <circle cx={tileCx} cy={tileCy} r={3} fill="#dc2626" opacity={0.4} />
                )}

                {/* Tree */}
                {isTreePresent && !charOnTile && (
                  <g>
                    <polygon points={dPts(tileCx, tileCy, HW * 0.75, RH * 0.75)} fill="#12043a" stroke="#7c3aed" strokeWidth={1.5} />
                    <text x={tileCx} y={tileCy - 1} textAnchor="middle" fontSize="14">🌲</text>
                    <text x={tileCx} y={tileCy + 16} textAnchor="middle" fill="#a78bfa" fontSize="7" fontFamily="monospace">HP:{tree.hp}</text>
                    <rect x={tileCx - 18} y={tileCy + 18} width={36} height={3} rx={1.5} fill="#1a083a" />
                    <rect x={tileCx - 18} y={tileCy + 18} width={Math.max(0, 36 * tree.hp / tree.maxHp)} height={3} rx={1.5} fill="#7c3aed" />
                  </g>
                )}

                {/* Barrier */}
                {barrierOnTile && (
                  <g style={{ cursor: isBarrierTarget ? "pointer" : "default" }} onClick={() => isBarrierTarget && onTileClick(row, col)}>
                    <polygon points={dPts(tileCx, tileCy, HW * 0.78, RH * 0.78)} fill="#1a0800" stroke="#d97706" strokeWidth={barrierOnTile.hp + 1} />
                    {isBarrierTarget && <polygon points={dPts(tileCx, tileCy, HW * 0.9, RH * 0.9)} fill="none" stroke="#ef4444" strokeWidth={1.5} />}
                    <text x={tileCx} y={tileCy - 1} textAnchor="middle" fontSize="13">🧱</text>
                    <text x={tileCx} y={tileCy + 13} textAnchor="middle" fill="#fcd34d" fontSize="7" fontFamily="monospace">{barrierOnTile.hp}/{barrierOnTile.maxHp}</text>
                  </g>
                )}

                {/* Character */}
                {charOnTile && (() => {
                  const teamColor = charOnTile.team === "toneri" ? "#2563eb" : "#dc2626";
                  const teamBright = charOnTile.team === "toneri" ? "#60a5fa" : "#f87171";
                  const hpPct = charOnTile.hp / charOnTile.maxHp;
                  const hpColor = hpPct > 0.5 ? "#22c55e" : hpPct > 0.25 ? "#f59e0b" : "#ef4444";
                  const icon = charOnTile.charClass === "scout" ? "🏹" : charOnTile.charClass === "warrior" ? "⚔️" : "🔮";
                  const isActive = charOnTile.team === state.currentTeam;

                  return (
                    <g style={{ cursor: "pointer" }} onClick={() => onTileClick(row, col)} filter={isCurrentSelected ? "url(#glow-sel)" : undefined}>
                      {/* Rings */}
                      {isCurrentSelected && <polygon points={dPts(tileCx, tileCy, HW + 7, RH + 7)} fill="none" stroke={teamBright} strokeWidth={1.8} opacity={0.8} />}
                      {isCharTarget && <polygon points={dPts(tileCx, tileCy, HW + 6, RH + 6)} fill="none" stroke="#ef4444" strokeWidth={2} opacity={0.9} />}
                      {isActive && !isCurrentSelected && <polygon points={dPts(tileCx, tileCy, HW + 3, RH + 3)} fill="none" stroke={teamColor} strokeWidth={0.8} opacity={0.35} />}
                      {/* Body */}
                      <polygon points={dPts(tileCx, tileCy, HW * 0.85, RH * 0.85)} fill={teamColor} opacity={0.95} />
                      <polygon points={dPts(tileCx, tileCy, HW * 0.5, RH * 0.5)} fill={teamBright} opacity={0.18} />
                      {/* Icon */}
                      <text x={tileCx} y={tileCy - 2} textAnchor="middle" fontSize="12">{icon}</text>
                      {/* Short name */}
                      <text x={tileCx} y={tileCy + 11} textAnchor="middle" fill="white" fontSize="7" fontFamily="monospace" fontWeight="bold">
                        {charOnTile.name.replace("T-", "T").replace("K-", "K")}
                      </text>
                      {/* HP bar */}
                      <rect x={tileCx - HW * 0.75} y={tileCy + RH - 8} width={HW * 1.5} height={3.5} rx={1.5} fill="#050510" />
                      <rect x={tileCx - HW * 0.75} y={tileCy + RH - 8} width={Math.max(0, HW * 1.5 * hpPct)} height={3.5} rx={1.5} fill={hpColor} />
                      {/* HP number */}
                      <text x={tileCx + HW + 3} y={tileCy + 3} fill={hpColor} fontSize="7" fontFamily="monospace">{charOnTile.hp}</text>
                    </g>
                  );
                })()}
              </g>
            );
          });
        })}

        {/* Bottom row: row numbers */}
        {Array.from({ length: ROWS }, (_, i) => {
          const row = i + 1;
          return (
            <text key={`rlabel-${row}`} x={tx(row)} y={SVG_H - 4} textAnchor="middle" fill="#16162a" fontSize="7" fontFamily="monospace">{row}</text>
          );
        })}
      </svg>
    </div>
  );
}
