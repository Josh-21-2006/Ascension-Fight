import React from "react";
import { GameState } from "../game/types";
import { ICE_BEHEMOTH_TILES } from "../game/grid";

interface GameBoardProps {
  state: GameState;
  onTileClick: (row: number, col: number) => void;
}

// ─── Diamond tile dimensions (spacious, matching reference image) ──────────────
const HW = 54;    // half-width of diamond
const RH = 54;    // half-height (true square rotated 45°)
const COL_STEP = 122; // center-to-center horizontal (gap = 122-108 = 14px)
const ROW_STEP = 110; // center-to-center vertical (gap = 110-108 = 2px, nearly touching)
const LEFT_MARGIN = 50; // for row labels
const TOP_MARGIN = 14;
const ROWS = 15;

function cx(col: number): number {
  return LEFT_MARGIN + col * COL_STEP + HW;
}
function cy(row: number): number {
  return TOP_MARGIN + (ROWS - row) * ROW_STEP + RH;
}
function pts(centerX: number, centerY: number, hw: number, rh: number): string {
  return `${centerX},${centerY - rh} ${centerX + hw},${centerY} ${centerX},${centerY + rh} ${centerX - hw},${centerY}`;
}

export const BOARD_WIDTH = LEFT_MARGIN + 3 * COL_STEP + HW * 2 + 10;
export const BOARD_HEIGHT = TOP_MARGIN + ROWS * ROW_STEP + RH * 2 + 28;

export function GameBoard({ state, onTileClick }: GameBoardProps) {
  const { characters, barriers, tree, highlightedTiles, attackTargets, barrierTargets } = state;

  return (
    <div
      style={{
        overflowY: "auto",
        overflowX: "hidden",
        background: "#000008",
        borderRadius: 12,
        border: "1px solid #1a1a3a",
        boxShadow: "0 0 30px #0a0a2a",
        width: BOARD_WIDTH,
        maxWidth: "100%",
        flexShrink: 0,
      }}
    >
      <svg width={BOARD_WIDTH} height={BOARD_HEIGHT} style={{ display: "block" }}>
        <defs>
          {/* Glow filter for selected characters */}
          <filter id="glow-blue" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <filter id="glow-red" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <filter id="glow-white" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          {/* Gradient for bridge */}
          <linearGradient id="bridgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.3" />
            <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.3" />
          </linearGradient>
          <radialGradient id="tileGrad-normal" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#12122a" />
            <stop offset="100%" stopColor="#08080f" />
          </radialGradient>
          <radialGradient id="tileGrad-greymon" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#1a3070" />
            <stop offset="100%" stopColor="#0a1540" />
          </radialGradient>
          <radialGradient id="tileGrad-crusher" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#3d2000" />
            <stop offset="100%" stopColor="#1e1000" />
          </radialGradient>
          <radialGradient id="tileGrad-ice" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#4a0000" />
            <stop offset="100%" stopColor="#1a0000" />
          </radialGradient>
          <radialGradient id="tileGrad-highlight" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#0f3a1f" />
            <stop offset="100%" stopColor="#061a0e" />
          </radialGradient>
          <radialGradient id="tileGrad-target" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#3a0f0f" />
            <stop offset="100%" stopColor="#1a0606" />
          </radialGradient>
        </defs>

        {/* Background */}
        <rect width={BOARD_WIDTH} height={BOARD_HEIGHT} fill="#000008" />

        {/* Stars in background (decorative) */}
        {[...Array(24)].map((_, i) => {
          const sx = 20 + (i * 53) % (BOARD_WIDTH - 40);
          const sy = 20 + (i * 79 + i * i * 3) % (BOARD_HEIGHT - 40);
          return <circle key={i} cx={sx} cy={sy} r={0.8} fill="#ffffff" opacity={0.2 + (i % 4) * 0.1} />;
        })}

        {/* Bridges at rows 4 and 8 */}
        {[4, 8].map(bridgeRow => {
          const y = cy(bridgeRow);
          const gap = COL_STEP - HW * 2;
          return (
            <g key={`bridge-${bridgeRow}`}>
              {/* Left→Center */}
              <rect x={cx(0) + HW - 1} y={y - 7} width={gap + 2} height={14} rx={3} fill="url(#bridgeGrad)" />
              <rect x={cx(0) + HW - 1} y={y - 1} width={gap + 2} height={2} fill="#3b82f6" opacity={0.9} />
              <text x={cx(0) + HW + gap / 2} y={y - 11} textAnchor="middle" fill="#3b82f6" fontSize="8" fontFamily="monospace" letterSpacing="0.5">BRIDGE</text>
              {/* Center→Right */}
              <rect x={cx(1) + HW - 1} y={y - 7} width={gap + 2} height={14} rx={3} fill="url(#bridgeGrad)" />
              <rect x={cx(1) + HW - 1} y={y - 1} width={gap + 2} height={2} fill="#3b82f6" opacity={0.9} />
              <text x={cx(1) + HW + gap / 2} y={y - 11} textAnchor="middle" fill="#3b82f6" fontSize="8" fontFamily="monospace" letterSpacing="0.5">BRIDGE</text>
            </g>
          );
        })}

        {/* Tiles */}
        {Array.from({ length: ROWS }, (_, i) => {
          const row = ROWS - i;
          const rowCy = cy(row);

          return (
            <g key={row}>
              {/* Row number label */}
              <text x={LEFT_MARGIN - 10} y={rowCy + 4} textAnchor="end" fill="#2a2a4a" fontSize="11" fontFamily="monospace">{row}</text>

              {[0, 1, 2].map(col => {
                const tileCx = cx(col);
                const tileCy = rowCy;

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
                const isSelected = state.selectedActionCharId !== null &&
                  charOnTile && (state.selectedActionCharId === charOnTile.id || state.selectedCharacterId === charOnTile.id);
                const isCurrentSelected = state.selectedCharacterId === charOnTile?.id || state.selectedActionCharId === charOnTile?.id;

                // Fill gradient
                let fillId = "url(#tileGrad-normal)";
                if (isTargetable) fillId = "url(#tileGrad-target)";
                else if (isHighlighted) fillId = "url(#tileGrad-highlight)";
                else if (isTreeTile) fillId = "url(#tileGrad-greymon)";
                else if (isGreymonTile) fillId = "url(#tileGrad-greymon)";
                else if (isCrusherTile) fillId = "url(#tileGrad-crusher)";
                else if (isIceBehemoth) fillId = "url(#tileGrad-ice)";

                // Stroke
                let stroke = "#1e1e3a";
                let strokeW = 1.5;
                if (isTargetable) { stroke = "#ef4444"; strokeW = 2.5; }
                else if (isHighlighted) { stroke = "#22c55e"; strokeW = 2.5; }
                else if (isTreeTile) { stroke = "#7c3aed"; strokeW = 2; }
                else if (isGreymonTile) { stroke = "#1d4ed8"; strokeW = 2; }
                else if (isCrusherTile) { stroke = "#d97706"; strokeW = 2; }
                else if (isIceBehemoth) { stroke = "#dc2626"; strokeW = 2; }

                const isClickable = isHighlighted || isTargetable || (charOnTile?.team === state.currentTeam);

                // Start zone labels
                const isToneriStart = (row <= 3 && col === 0);
                const isKolanStart = (row <= 3 && col === 2);

                return (
                  <g key={col}>
                    {/* Tile glow for special tiles */}
                    {isGreymonTile && !charOnTile && (
                      <polygon points={pts(tileCx, tileCy, HW + 6, RH + 6)} fill="#1d4ed8" opacity={0.08} />
                    )}
                    {isIceBehemoth && !charOnTile && (
                      <polygon points={pts(tileCx, tileCy, HW + 6, RH + 6)} fill="#dc2626" opacity={0.1} />
                    )}
                    {isHighlighted && (
                      <polygon points={pts(tileCx, tileCy, HW + 5, RH + 5)} fill="#22c55e" opacity={0.12} />
                    )}
                    {isTargetable && (
                      <polygon points={pts(tileCx, tileCy, HW + 5, RH + 5)} fill="#ef4444" opacity={0.15} />
                    )}

                    {/* Main tile */}
                    <polygon
                      points={pts(tileCx, tileCy, HW, RH)}
                      fill={fillId}
                      stroke={stroke}
                      strokeWidth={strokeW}
                      style={{ cursor: isClickable ? "pointer" : "default" }}
                      onClick={() => onTileClick(row, col)}
                    />

                    {/* Inner diamond detail for non-occupied tiles */}
                    {!charOnTile && !barrierOnTile && !isTreePresent && (
                      <polygon
                        points={pts(tileCx, tileCy, HW * 0.45, RH * 0.45)}
                        fill="none"
                        stroke={
                          isGreymonTile ? "#1d4ed844" :
                          isCrusherTile ? "#d9770644" :
                          isIceBehemoth ? "#dc262644" :
                          "#ffffff0a"
                        }
                        strokeWidth={1}
                      />
                    )}

                    {/* Tile labels */}
                    {isGreymonTile && !isTreeTile && !charOnTile && !barrierOnTile && (
                      <g>
                        <text x={tileCx} y={tileCy - 8} textAnchor="middle" fill="#3b82f6" fontSize="12" fontFamily="monospace" fontWeight="bold">G</text>
                        <text x={tileCx} y={tileCy + 8} textAnchor="middle" fill="#1e40af" fontSize="8" fontFamily="monospace">Greymon</text>
                      </g>
                    )}
                    {isCrusherTile && !charOnTile && !barrierOnTile && (
                      <g>
                        <text x={tileCx} y={tileCy - 8} textAnchor="middle" fill="#f59e0b" fontSize="12" fontFamily="monospace" fontWeight="bold">W</text>
                        <text x={tileCx} y={tileCy + 8} textAnchor="middle" fill="#92400e" fontSize="8" fontFamily="monospace">Crusher</text>
                      </g>
                    )}
                    {isIceBehemoth && !charOnTile && !barrierOnTile && (
                      <g>
                        <polygon points={pts(tileCx, tileCy, HW * 0.55, RH * 0.55)} fill="#7f1d1d" opacity={0.8} />
                        <polygon points={pts(tileCx, tileCy, HW * 0.55, RH * 0.55)} fill="none" stroke="#dc2626" strokeWidth={1.5} />
                        <text x={tileCx} y={tileCy - 3} textAnchor="middle" fill="#fca5a5" fontSize="9" fontFamily="monospace" fontWeight="bold">ICE</text>
                        <text x={tileCx} y={tileCy + 9} textAnchor="middle" fill="#dc2626" fontSize="7" fontFamily="monospace">BEHEMOTH</text>
                      </g>
                    )}

                    {/* START zone labels */}
                    {isToneriStart && !charOnTile && !barrierOnTile && (
                      <text x={tileCx} y={tileCy + 4} textAnchor="middle" fill="#2563eb" fontSize="9" fontFamily="monospace" opacity={0.4}>START</text>
                    )}
                    {isKolanStart && !charOnTile && !barrierOnTile && (
                      <text x={tileCx} y={tileCy + 4} textAnchor="middle" fill="#dc2626" fontSize="9" fontFamily="monospace" opacity={0.4}>START</text>
                    )}

                    {/* Tree */}
                    {isTreePresent && !charOnTile && (
                      <g>
                        <polygon points={pts(tileCx, tileCy, HW * 0.6, RH * 0.6)} fill="#1a0a40" stroke="#7c3aed" strokeWidth={2} />
                        <text x={tileCx} y={tileCy - 2} textAnchor="middle" fontSize="20">🌲</text>
                        <text x={tileCx} y={tileCy + 20} textAnchor="middle" fill="#a78bfa" fontSize="9" fontFamily="monospace">HP:{tree.hp}/{tree.maxHp}</text>
                        {/* HP arc */}
                        <rect x={tileCx - 22} y={tileCy + 24} width={44} height={4} rx={2} fill="#1f0840" />
                        <rect x={tileCx - 22} y={tileCy + 24} width={Math.max(0, 44 * (tree.hp / tree.maxHp))} height={4} rx={2} fill="#7c3aed" />
                      </g>
                    )}

                    {/* Barrier */}
                    {barrierOnTile && (
                      <g
                        style={{ cursor: isBarrierTarget ? "pointer" : "default" }}
                        onClick={() => isBarrierTarget && onTileClick(row, col)}
                      >
                        <polygon points={pts(tileCx, tileCy, HW * 0.7, RH * 0.7)} fill="#1c0d00" stroke="#d97706" strokeWidth={barrierOnTile.hp + 1} opacity={0.9} />
                        {isBarrierTarget && <polygon points={pts(tileCx, tileCy, HW * 0.8, RH * 0.8)} fill="none" stroke="#ef4444" strokeWidth={2} opacity={0.7} />}
                        <text x={tileCx} y={tileCy - 5} textAnchor="middle" fontSize="18">🧱</text>
                        <text x={tileCx} y={tileCy + 14} textAnchor="middle" fill="#fcd34d" fontSize="9" fontFamily="monospace">{barrierOnTile.hp}/{barrierOnTile.maxHp}</text>
                      </g>
                    )}

                    {/* Character */}
                    {charOnTile && (() => {
                      const isSelChar = isCurrentSelected;
                      const teamColor = charOnTile.team === "toneri" ? "#2563eb" : "#dc2626";
                      const teamColorBright = charOnTile.team === "toneri" ? "#60a5fa" : "#f87171";
                      const hpPct = charOnTile.hp / charOnTile.maxHp;
                      const hpColor = hpPct > 0.5 ? "#22c55e" : hpPct > 0.25 ? "#f59e0b" : "#ef4444";
                      const classIcon = charOnTile.charClass === "scout" ? "🏹" : charOnTile.charClass === "warrior" ? "⚔️" : "🔮";
                      const shortName = charOnTile.name;
                      const filterUrl = charOnTile.team === "toneri" ? "url(#glow-blue)" : "url(#glow-red)";
                      const isActive = charOnTile.team === state.currentTeam;

                      return (
                        <g
                          style={{ cursor: "pointer" }}
                          onClick={() => onTileClick(row, col)}
                          filter={isSelChar ? filterUrl : undefined}
                        >
                          {/* Outer glow ring for selected */}
                          {isSelChar && (
                            <polygon points={pts(tileCx, tileCy, HW + 8, RH + 8)} fill="none" stroke={teamColorBright} strokeWidth={2} opacity={0.6} />
                          )}
                          {/* Target ring */}
                          {isCharTarget && (
                            <polygon points={pts(tileCx, tileCy, HW + 6, RH + 6)} fill="none" stroke="#ef4444" strokeWidth={2.5} opacity={0.9} />
                          )}
                          {/* Active team pulse outline */}
                          {isActive && !isSelChar && (
                            <polygon points={pts(tileCx, tileCy, HW + 4, RH + 4)} fill="none" stroke={teamColor} strokeWidth={1} opacity={0.3} />
                          )}
                          {/* Character body */}
                          <polygon points={pts(tileCx, tileCy, HW * 0.82, RH * 0.82)} fill={teamColor} opacity={0.95} />
                          {/* Inner highlight */}
                          <polygon points={pts(tileCx, tileCy, HW * 0.55, RH * 0.55)} fill={teamColorBright} opacity={0.2} />
                          {/* Class icon */}
                          <text x={tileCx} y={tileCy - 4} textAnchor="middle" fontSize="16">{classIcon}</text>
                          {/* Name */}
                          <text x={tileCx} y={tileCy + 13} textAnchor="middle" fill="white" fontSize="9" fontFamily="monospace" fontWeight="bold">{shortName}</text>
                          {/* HP bar */}
                          <rect x={tileCx - HW * 0.72} y={tileCy + RH - 11} width={HW * 1.44} height={5} rx={2.5} fill="#0a0a14" />
                          <rect x={tileCx - HW * 0.72} y={tileCy + RH - 11} width={Math.max(0, HW * 1.44 * hpPct)} height={5} rx={2.5} fill={hpColor} />
                          {/* HP text */}
                          <text x={tileCx} y={tileCy + RH + 4} textAnchor="middle" fill={hpColor} fontSize="8" fontFamily="monospace">{charOnTile.hp}</text>
                        </g>
                      );
                    })()}
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Column labels */}
        {["Left", "Ctr", "Right"].map((label, col) => (
          <text key={col} x={cx(col)} y={BOARD_HEIGHT - 4} textAnchor="middle" fill="#2a2a4a" fontSize="10" fontFamily="monospace">{label}</text>
        ))}

        {/* Tree target label at top */}
        <text x={cx(1)} y={TOP_MARGIN + 8} textAnchor="middle" fill="#7c3aed" fontSize="9" fontFamily="monospace" opacity={0.7}>▲ DARK DUST TREE</text>
      </svg>
    </div>
  );
}
