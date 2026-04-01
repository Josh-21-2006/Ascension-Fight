import React from "react";
import { GameState } from "../game/types";
import { ICE_BEHEMOTH_TILES, getMaxCol } from "../game/grid";

interface GameBoardProps {
  state: GameState;
  onTileClick: (row: number, col: number) => void;
}

// ─── Landscape 4-3-4 board ────────────────────────────────────────────────────
// Rows 1-15  → LEFT to RIGHT  (row 1 = start, row 15 = tree)
// Cols 0-3   → TOP to BOTTOM  (4 lanes in start/end zones, 3 in battle zone)
//
// 4-lane zones (rows 1-3 and 13-15): cols 0,1,2,3
// 3-lane zone  (rows 4-12)          : cols 0,1,2
// Funnels at rows 3↔4 and 12↔13 visualise the lane compression/expansion.

const HW = 22;          // diamond half-width (x)
const RH = 22;          // diamond half-height (y) — keeps diamonds square
const ROW_STEP = 52;    // x distance between adjacent rows
const COL_STEP_3 = 80;  // y distance between lanes in 3-lane zone
const COL_STEP_4 = 53;  // y distance between lanes in 4-lane zone (80 * 2/3)
const LEFT_MARGIN = 44;
const TOP_MARGIN = 18;

// Center Y is the midpoint of the 3-lane area (= ty3 of lane 1)
const CENTER_Y = TOP_MARGIN + RH + COL_STEP_3;

function tx(row: number): number {
  return LEFT_MARGIN + (row - 1) * ROW_STEP + HW;
}

function ty(col: number, row: number): number {
  if (row <= 3 || row >= 13) {
    // 4-lane zone: evenly spaced around CENTER_Y
    return Math.round(CENTER_Y + (col - 1.5) * COL_STEP_4);
  }
  // 3-lane zone
  return TOP_MARGIN + RH + col * COL_STEP_3;
}

function dPts(cx: number, cy: number, hw = HW, rh = RH): string {
  return `${cx},${cy - rh} ${cx + hw},${cy} ${cx},${cy + rh} ${cx - hw},${cy}`;
}

// Board logical dimensions
const SVG_W = tx(15) + HW + 18;
const SVG_H = ty(2, 6) + RH + TOP_MARGIN; // ty(2) of 3-lane area = bottom edge

// y-coordinates of 3-lane area (used for background strips)
const LANE3_Y = [0, 1, 2].map(c => ty(c, 6));
// y-coordinates of 4-lane area at start zone (rows 1-3)
const LANE4_Y = [0, 1, 2, 3].map(c => ty(c, 1));

// Funnel polygon points: connects 4-lane right edge to 3-lane left edge
// For start funnel (row 3 → row 4):
const fx3 = tx(3) + HW + 4; // right side of row-3 tiles
const fx4 = tx(4) - HW - 4; // left side of row-4 tiles
const fxMid = (fx3 + fx4) / 2;
// For end funnel (row 12 → row 13):
const fx12 = tx(12) + HW + 4;
const fx13 = tx(13) - HW - 4;

export function GameBoard({ state, onTileClick }: GameBoardProps) {
  const { characters, barriers, tree, highlightedTiles, attackTargets, barrierTargets } = state;
  const ROWS = 15;

  return (
    <div style={{ width: "100%", overflow: "hidden", flexShrink: 0 }}>
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        width="100%"
        style={{ display: "block" }}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <radialGradient id="bg-g" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#080818" />
            <stop offset="100%" stopColor="#000008" />
          </radialGradient>
          <linearGradient id="laneTop" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="laneMid" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4c1d95" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="laneBot" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7f1d1d" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="funnelGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="funnelGradR" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="bridgeG" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.08" />
            <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.08" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="b" />
            <feComposite in="SourceGraphic" in2="b" operator="over" />
          </filter>
        </defs>

        {/* Background */}
        <rect width={SVG_W} height={SVG_H} fill="url(#bg-g)" />

        {/* Subtle star field */}
        {[...Array(22)].map((_, i) => (
          <circle key={i} cx={20 + (i * 43 + i * i * 3) % (SVG_W - 40)} cy={4 + (i * 31 + i * 7) % (SVG_H - 8)} r={0.7} fill="white" opacity={0.1 + (i % 4) * 0.05} />
        ))}

        {/* ── Lane background strips (3-lane battle zone) ── */}
        {/* Top lane */}
        <rect x={tx(4) - HW} y={LANE3_Y[0] - RH - 2} width={tx(12) - tx(4) + HW * 2} height={RH * 2 + 4} rx={3} fill="url(#laneTop)" />
        {/* Center lane */}
        <rect x={tx(4) - HW} y={LANE3_Y[1] - RH - 2} width={tx(12) - tx(4) + HW * 2} height={RH * 2 + 4} rx={3} fill="url(#laneMid)" />
        {/* Bottom lane */}
        <rect x={tx(4) - HW} y={LANE3_Y[2] - RH - 2} width={tx(12) - tx(4) + HW * 2} height={RH * 2 + 4} rx={3} fill="url(#laneBot)" />

        {/* ── 4-lane zone backgrounds ── */}
        {[0, 1, 2, 3].map(c => (
          <rect key={`start-lane-${c}`} x={tx(1) - HW} y={LANE4_Y[c] - RH - 2} width={tx(3) - tx(1) + HW * 2} height={RH * 2 + 4} rx={3}
            fill={c === 0 ? "url(#laneTop)" : c === 3 ? "url(#laneBot)" : "url(#laneMid)"} opacity={0.8} />
        ))}
        {[0, 1, 2, 3].map(c => (
          <rect key={`end-lane-${c}`} x={tx(13) - HW} y={ty(c, 13) - RH - 2} width={tx(15) - tx(13) + HW * 2} height={RH * 2 + 4} rx={3}
            fill={c === 0 ? "url(#laneTop)" : c === 3 ? "url(#laneBot)" : "url(#laneMid)"} opacity={0.8} />
        ))}

        {/* ── Funnel: start zone → battle zone (rows 3→4) ── */}
        {/* The outer lanes (col 0 & col 3) converge to col 0 & col 2 of 3-lane */}
        <polygon
          points={`${fx3},${LANE4_Y[0] - RH - 2} ${fx3},${LANE4_Y[1] + RH + 2} ${fx4},${LANE3_Y[0] + RH + 2} ${fx4},${LANE3_Y[0] - RH - 2}`}
          fill="url(#funnelGrad)" stroke="#7c3aed" strokeWidth={0.5} strokeOpacity={0.3}
        />
        <polygon
          points={`${fx3},${LANE4_Y[2] - RH - 2} ${fx3},${LANE4_Y[3] + RH + 2} ${fx4},${LANE3_Y[2] - RH - 2} ${fx4},${LANE3_Y[2] + RH + 2}`}
          fill="url(#funnelGrad)" stroke="#7c3aed" strokeWidth={0.5} strokeOpacity={0.3}
        />
        {/* Center merge indicator */}
        <line x1={fxMid} y1={LANE4_Y[1] + RH} x2={fxMid} y2={LANE3_Y[1] - RH} stroke="#7c3aed" strokeWidth={0.4} strokeOpacity={0.4} strokeDasharray="2,3" />

        {/* ── Funnel: battle zone → tree zone (rows 12→13) ── */}
        <polygon
          points={`${fx12},${LANE3_Y[0] - RH - 2} ${fx12},${LANE3_Y[0] + RH + 2} ${fx13},${ty(0, 13) - RH - 2} ${fx13},${ty(1, 13) + RH + 2}`}
          fill="url(#funnelGradR)" stroke="#7c3aed" strokeWidth={0.5} strokeOpacity={0.3}
        />
        <polygon
          points={`${fx12},${LANE3_Y[2] - RH - 2} ${fx12},${LANE3_Y[2] + RH + 2} ${fx13},${ty(2, 13) - RH - 2} ${fx13},${ty(3, 13) + RH + 2}`}
          fill="url(#funnelGradR)" stroke="#7c3aed" strokeWidth={0.5} strokeOpacity={0.3}
        />

        {/* ── Bridge connectors at rows 4 & 8 ── */}
        {[4, 8].map(br => {
          const bx = tx(br);
          const gapTop = LANE3_Y[0] + RH + 2;
          const gapMid1 = LANE3_Y[1] - RH - 2;
          const gapMid2 = LANE3_Y[1] + RH + 2;
          const gapBot = LANE3_Y[2] - RH - 2;
          return (
            <g key={`brg-${br}`}>
              <rect x={bx - 5} y={gapTop} width={10} height={gapMid1 - gapTop} rx={3} fill="url(#bridgeG)" />
              <rect x={bx - 5} y={gapMid2} width={10} height={gapBot - gapMid2} rx={3} fill="url(#bridgeG)" />
              <text x={bx} y={TOP_MARGIN - 5} textAnchor="middle" fill="#1d4ed8" fontSize="6" fontFamily="monospace" opacity={0.7}>BRG</text>
            </g>
          );
        })}

        {/* ── Lane labels ── */}
        <text x={LEFT_MARGIN - 10} y={LANE4_Y[0] + 3} textAnchor="end" fill="#3b82f6" fontSize="9" fontFamily="monospace" fontWeight="bold">L</text>
        <text x={LEFT_MARGIN - 10} y={LANE4_Y[1] + 3} textAnchor="end" fill="#7c3aed" fontSize="9" fontFamily="monospace" fontWeight="bold">IL</text>
        <text x={LEFT_MARGIN - 10} y={LANE4_Y[2] + 3} textAnchor="end" fill="#7c3aed" fontSize="9" fontFamily="monospace" fontWeight="bold">IR</text>
        <text x={LEFT_MARGIN - 10} y={LANE4_Y[3] + 3} textAnchor="end" fill="#dc2626" fontSize="9" fontFamily="monospace" fontWeight="bold">R</text>

        {/* START / TREE arrows */}
        <text x={tx(1)} y={SVG_H - 4} textAnchor="middle" fill="#1e3a8a" fontSize="7" fontFamily="monospace">START</text>
        <text x={tx(15)} y={SVG_H - 4} textAnchor="middle" fill="#7c3aed" fontSize="7" fontFamily="monospace">TREE</text>

        {/* Row numbers at top */}
        {Array.from({ length: ROWS }, (_, i) => {
          const row = i + 1;
          return (
            <text key={row} x={tx(row)} y={TOP_MARGIN - 6} textAnchor="middle"
              fill={row % 5 === 0 ? "#2a2a5a" : "#111124"} fontSize="7" fontFamily="monospace">{row}</text>
          );
        })}

        {/* ── All tiles ── */}
        {Array.from({ length: ROWS }, (_, ri) => {
          const row = ri + 1;
          const maxCol = getMaxCol(row);
          return Array.from({ length: maxCol + 1 }, (_, col) => {
            const cx = tx(row);
            const cy = ty(col, row);

            const isHighlighted = highlightedTiles.some(t => t.row === row && t.col === col);
            const isIceBehemoth = ICE_BEHEMOTH_TILES.some(t => t.row === row && t.col === col);
            const isGreymonTile = row === 4 || row === 15;
            const isCrusherTile = row === 8 && col === 1;
            const isTreeTile = row === 15 && col === 1;
            const isStart4Zone = row <= 3;
            const isEnd4Zone = row >= 13;

            const charOnTile = characters.find(c => c.isAlive && c.row === row && c.col === col);
            const barrierOnTile = barriers.find(b => b.row === row && b.col === col);
            const isTreePresent = isTreeTile && tree.hp > 0;
            const isCharTarget = charOnTile && attackTargets.includes(charOnTile.id);
            const isBarrierTarget = barrierOnTile && barrierTargets.includes(barrierOnTile.id);
            const isTreeTarget = isTreeTile && attackTargets.includes("tree");
            const isTargetable = isCharTarget || isBarrierTarget || isTreeTarget;
            const isCurrentSelected = state.selectedCharacterId === charOnTile?.id || state.selectedActionCharId === charOnTile?.id;
            const isClickable = isHighlighted || isTargetable || charOnTile?.team === state.currentTeam;

            // Fill colour
            let fill = isStart4Zone ? "#05050f" : isEnd4Zone ? "#090418" : "#060610";
            if (isTargetable) fill = "#200606";
            else if (isHighlighted) fill = "#031408";
            else if (isTreeTile) fill = "#0c0228";
            else if (isGreymonTile) fill = "#060c30";
            else if (isCrusherTile) fill = "#160800";
            else if (isIceBehemoth) fill = "#120202";

            // Stroke
            let stroke = "#13132a";
            let strokeW = 1.1;
            if (isTargetable) { stroke = "#ef4444"; strokeW = 1.8; }
            else if (isHighlighted) { stroke = "#22c55e"; strokeW = 1.8; }
            else if (isTreeTile) { stroke = "#7c3aed"; strokeW = 1.6; }
            else if (isGreymonTile) { stroke = "#1d4ed8"; strokeW = 1.4; }
            else if (isCrusherTile) { stroke = "#d97706"; strokeW = 1.4; }
            else if (isIceBehemoth) { stroke = "#dc2626"; strokeW = 1.4; }
            else if (isStart4Zone && col === 0) stroke = "#1d4ed8";
            else if (isStart4Zone && col === 3) stroke = "#dc2626";
            else if (isEnd4Zone) stroke = "#4c1d95";

            return (
              <g key={`${row}-${col}`}>
                {isHighlighted && <polygon points={dPts(cx, cy, HW + 4, RH + 4)} fill="#22c55e" opacity={0.09} />}
                {isTargetable && <polygon points={dPts(cx, cy, HW + 4, RH + 4)} fill="#ef4444" opacity={0.12} />}

                <polygon
                  points={dPts(cx, cy)}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={strokeW}
                  style={{ cursor: isClickable ? "pointer" : "default" }}
                  onClick={() => onTileClick(row, col)}
                />

                {/* Inner pip */}
                {!charOnTile && !barrierOnTile && !isTreePresent && (
                  <polygon points={dPts(cx, cy, HW * 0.4, RH * 0.4)} fill="none"
                    stroke={isGreymonTile ? "#1d4ed820" : "#ffffff06"} strokeWidth={0.7} />
                )}

                {/* Tile icons */}
                {isGreymonTile && !isTreeTile && !charOnTile && !barrierOnTile && (
                  <text x={cx} y={cy + 3} textAnchor="middle" fill="#2563eb" fontSize="8" fontFamily="monospace" fontWeight="bold">G</text>
                )}
                {isCrusherTile && !charOnTile && !barrierOnTile && (
                  <text x={cx} y={cy + 3} textAnchor="middle" fill="#d97706" fontSize="8" fontFamily="monospace" fontWeight="bold">W</text>
                )}
                {isIceBehemoth && !charOnTile && !barrierOnTile && (
                  <g>
                    <polygon points={dPts(cx, cy, HW * 0.55, RH * 0.55)} fill="#3a0606" stroke="#dc2626" strokeWidth={0.8} />
                    <text x={cx} y={cy + 3} textAnchor="middle" fill="#fca5a5" fontSize="6" fontFamily="monospace">ICE</text>
                  </g>
                )}

                {/* Start zone colour dots */}
                {isStart4Zone && !charOnTile && col === 0 && (
                  <circle cx={cx} cy={cy} r={3} fill="#1d4ed8" opacity={0.5} />
                )}
                {isStart4Zone && !charOnTile && col === 3 && (
                  <circle cx={cx} cy={cy} r={3} fill="#dc2626" opacity={0.5} />
                )}

                {/* Tree */}
                {isTreePresent && !charOnTile && (
                  <g>
                    <polygon points={dPts(cx, cy, HW * 0.72, RH * 0.72)} fill="#0c0430" stroke="#7c3aed" strokeWidth={1.3} />
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize="12">🌲</text>
                    <text x={cx} y={cy + RH - 2} textAnchor="middle" fill="#a78bfa" fontSize="6" fontFamily="monospace">{tree.hp}/{tree.maxHp}</text>
                    <rect x={cx - 16} y={cy + RH + 1} width={32} height={3} rx={1.5} fill="#0e0430" />
                    <rect x={cx - 16} y={cy + RH + 1} width={Math.max(0, 32 * tree.hp / tree.maxHp)} height={3} rx={1.5} fill="#7c3aed" />
                  </g>
                )}

                {/* Barrier */}
                {barrierOnTile && (
                  <g style={{ cursor: isBarrierTarget ? "pointer" : "default" }}
                    onClick={() => isBarrierTarget && onTileClick(row, col)}>
                    <polygon points={dPts(cx, cy, HW * 0.76, RH * 0.76)} fill="#0e0400" stroke="#d97706" strokeWidth={barrierOnTile.hp + 0.5} />
                    {isBarrierTarget && <polygon points={dPts(cx, cy, HW * 0.88, RH * 0.88)} fill="none" stroke="#ef4444" strokeWidth={1.4} />}
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize="11">🧱</text>
                    <text x={cx} y={cy + RH - 2} textAnchor="middle" fill="#fcd34d" fontSize="6" fontFamily="monospace">{barrierOnTile.hp}/{barrierOnTile.maxHp}</text>
                  </g>
                )}

                {/* Character */}
                {charOnTile && (() => {
                  const isT = charOnTile.team === "toneri";
                  const tc = isT ? "#2563eb" : "#dc2626";
                  const tb = isT ? "#60a5fa" : "#f87171";
                  const hpPct = charOnTile.hp / charOnTile.maxHp;
                  const hpColor = hpPct > 0.5 ? "#22c55e" : hpPct > 0.25 ? "#f59e0b" : "#ef4444";
                  const icon = charOnTile.charClass === "scout" ? "🏹" : charOnTile.charClass === "warrior" ? "⚔️" : "🔮";
                  const isActive = charOnTile.team === state.currentTeam;

                  return (
                    <g style={{ cursor: "pointer" }} onClick={() => onTileClick(row, col)}
                      filter={isCurrentSelected ? "url(#glow)" : undefined}>
                      {isCurrentSelected && <polygon points={dPts(cx, cy, HW + 6, RH + 6)} fill="none" stroke={tb} strokeWidth={1.6} opacity={0.85} />}
                      {isCharTarget && <polygon points={dPts(cx, cy, HW + 5, RH + 5)} fill="none" stroke="#ef4444" strokeWidth={1.8} opacity={0.9} />}
                      {isActive && !isCurrentSelected && <polygon points={dPts(cx, cy, HW + 2, RH + 2)} fill="none" stroke={tc} strokeWidth={0.7} opacity={0.3} />}
                      <polygon points={dPts(cx, cy, HW * 0.86, RH * 0.86)} fill={tc} opacity={0.94} />
                      <polygon points={dPts(cx, cy, HW * 0.5, RH * 0.5)} fill={tb} opacity={0.16} />
                      <text x={cx} y={cy - 1} textAnchor="middle" dominantBaseline="middle" fontSize="11">{icon}</text>
                      <text x={cx} y={cy + 11} textAnchor="middle" fill="white" fontSize="6" fontFamily="monospace" fontWeight="bold">
                        {charOnTile.name.slice(0, 5)}
                      </text>
                      {/* HP bar */}
                      <rect x={cx - HW * 0.74} y={cy + RH - 7} width={HW * 1.48} height={3} rx={1.2} fill="#030308" />
                      <rect x={cx - HW * 0.74} y={cy + RH - 7} width={Math.max(0, HW * 1.48 * hpPct)} height={3} rx={1.2} fill={hpColor} />
                    </g>
                  );
                })()}
              </g>
            );
          });
        })}
      </svg>
    </div>
  );
}
