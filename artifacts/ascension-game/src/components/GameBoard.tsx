import React from "react";
import { GameState, TileCoord } from "../game/types";
import { ICE_BEHEMOTH_TILES } from "../game/grid";

interface GameBoardProps {
  state: GameState;
  onTileClick: (row: number, col: number) => void;
}

// Diamond tile dimensions
const HW = 34;  // half-width of diamond
const RH = 34;  // half-height of diamond (true square rotated 45°)
const COL_STEP = 80; // center-to-center horizontal
const ROW_STEP = 70; // center-to-center vertical
const LEFT_MARGIN = 42; // space for row labels
const TOP_MARGIN = 10;
const ROWS = 15;

function cx(col: number): number {
  return LEFT_MARGIN + col * COL_STEP + HW;
}

function cy(row: number): number {
  // row 15 at top, row 1 at bottom
  return TOP_MARGIN + (ROWS - row) * ROW_STEP + RH;
}

function diamondPoints(centerX: number, centerY: number, hw: number, rh: number): string {
  return [
    `${centerX},${centerY - rh}`,
    `${centerX + hw},${centerY}`,
    `${centerX},${centerY + rh}`,
    `${centerX - hw},${centerY}`,
  ].join(" ");
}

const SVG_W = LEFT_MARGIN + 3 * COL_STEP + HW * 2;
const SVG_H = TOP_MARGIN + ROWS * ROW_STEP + RH * 2 + 24;

export function GameBoard({ state, onTileClick }: GameBoardProps) {
  const { characters, barriers, tree, highlightedTiles, attackTargets, barrierTargets } = state;

  return (
    <div
      style={{
        overflowY: "auto",
        overflowX: "hidden",
        maxHeight: "calc(100vh - 190px)",
        width: SVG_W + 4,
        background: "#000",
        borderRadius: 8,
        border: "1px solid #1a1a2e",
      }}
    >
      <svg width={SVG_W} height={SVG_H}>
        <rect width={SVG_W} height={SVG_H} fill="#000" />

        {/* Water/gap connectors at bridge rows */}
        {[4, 8].map(bridgeRow => {
          const y = cy(bridgeRow);
          return (
            <g key={bridgeRow}>
              {/* Left→Center bridge */}
              <rect
                x={cx(0) + HW - 2}
                y={y - 4}
                width={COL_STEP - HW * 2 + 4}
                height={8}
                fill="#1a4a7a"
                opacity={0.85}
              />
              {/* Center→Right bridge */}
              <rect
                x={cx(1) + HW - 2}
                y={y - 4}
                width={COL_STEP - HW * 2 + 4}
                height={8}
                fill="#1a4a7a"
                opacity={0.85}
              />
              {/* Bridge label */}
              <text x={cx(0) + HW + (COL_STEP - HW * 2) / 2} y={y - 8} textAnchor="middle" fill="#3b82f6" fontSize="7" letterSpacing="1">
                BRIDGE
              </text>
              <text x={cx(1) + HW + (COL_STEP - HW * 2) / 2} y={y - 8} textAnchor="middle" fill="#3b82f6" fontSize="7" letterSpacing="1">
                BRIDGE
              </text>
            </g>
          );
        })}

        {/* Tiles from top (row 15) to bottom (row 1) */}
        {Array.from({ length: ROWS }, (_, i) => {
          const row = ROWS - i;
          const rowCy = cy(row);
          const isBridgeRow = row === 4 || row === 8;

          return (
            <g key={row}>
              {/* Row label */}
              <text
                x={LEFT_MARGIN - 8}
                y={rowCy + 4}
                textAnchor="end"
                fill="#444"
                fontSize="10"
                fontFamily="monospace"
              >
                {row}
              </text>

              {[0, 1, 2].map(col => {
                const tileCx = cx(col);
                const tileCy = rowCy;
                const isHighlighted = highlightedTiles.some(t => t.row === row && t.col === col);
                const isIceBehemoth = ICE_BEHEMOTH_TILES.some(t => t.row === row && t.col === col);
                const isGreymonTile = row === 4 || row === 15;
                const isCrusherTile = row === 8;
                const isTreeTile = row === 15 && col === 1;

                const charOnTile = characters.find(c => c.isAlive && c.row === row && c.col === col);
                const barrierOnTile = barriers.find(b => b.row === row && b.col === col);
                const isTreePresent = isTreeTile && tree.hp > 0;

                const isCharTarget = charOnTile && attackTargets.includes(charOnTile.id);
                const isBarrierTarget = barrierOnTile && barrierTargets.includes(barrierOnTile.id);
                const isTreeTarget = isTreeTile && attackTargets.includes("tree");
                const isTargetable = isCharTarget || isBarrierTarget || isTreeTarget;

                // Diamond fill color
                let fill = "#0d0d1f";
                if (isHighlighted) fill = "#052e16";
                else if (isTreeTile) fill = "#12042a";
                else if (isGreymonTile) fill = "#0c1f52";
                else if (isCrusherTile) fill = "#2c1a00";
                else if (isIceBehemoth) fill = "#2c0000";

                // Stroke
                let stroke = "#2a2a4a";
                let strokeW = 1;
                if (isTargetable) { stroke = "#ef4444"; strokeW = 2.5; }
                else if (isHighlighted) { stroke = "#22c55e"; strokeW = 2.5; }
                else if (isGreymonTile) { stroke = "#1d4ed8"; strokeW = 1.5; }
                else if (isCrusherTile) { stroke = "#d97706"; strokeW = 1.5; }
                else if (isIceBehemoth) { stroke = "#dc2626"; strokeW = 1.5; }
                else { stroke = "#ffffff22"; strokeW = 1; }

                const isClickable = isHighlighted || isTargetable || (charOnTile && charOnTile.team === state.currentTeam);

                return (
                  <g key={col}>
                    {/* Main diamond tile */}
                    <polygon
                      points={diamondPoints(tileCx, tileCy, HW, RH)}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={strokeW}
                      style={{ cursor: isClickable ? "pointer" : "default" }}
                      onClick={() => onTileClick(row, col)}
                    />

                    {/* Tile decorations */}
                    {isGreymonTile && !isTreeTile && !charOnTile && !barrierOnTile && (
                      <>
                        <text x={tileCx} y={tileCy - 6} textAnchor="middle" fill="#3b82f6" fontSize="9" fontFamily="monospace">
                          [G]
                        </text>
                        <text x={tileCx} y={tileCy + 8} textAnchor="middle" fill="#1e40af" fontSize="7">
                          Greymon
                        </text>
                      </>
                    )}

                    {isCrusherTile && !isIceBehemoth && !charOnTile && !barrierOnTile && (
                      <>
                        <text x={tileCx} y={tileCy - 4} textAnchor="middle" fill="#f59e0b" fontSize="9" fontFamily="monospace">
                          [W]
                        </text>
                        <text x={tileCx} y={tileCy + 8} textAnchor="middle" fill="#92400e" fontSize="7">
                          Crusher
                        </text>
                      </>
                    )}

                    {isIceBehemoth && !charOnTile && !barrierOnTile && (
                      <>
                        {/* Inner red diamond */}
                        <polygon
                          points={diamondPoints(tileCx, tileCy, HW * 0.5, RH * 0.5)}
                          fill="#dc2626"
                          opacity={0.7}
                        />
                        <text x={tileCx} y={tileCy + 4} textAnchor="middle" fill="#fff" fontSize="7" fontWeight="bold">
                          ICE
                        </text>
                      </>
                    )}

                    {/* Valley of Bones overlay (rows 5-6) */}
                    {(row === 5 || row === 6) && !charOnTile && !barrierOnTile && (
                      <text x={tileCx} y={tileCy + 4} textAnchor="middle" fill="#2a1a00" fontSize="7">
                        ☠
                      </text>
                    )}

                    {/* Tree */}
                    {isTreePresent && !charOnTile && (
                      <>
                        <text x={tileCx} y={tileCy - 4} textAnchor="middle" fontSize="18">
                          🌲
                        </text>
                        <text x={tileCx} y={tileCy + 16} textAnchor="middle" fill="#7c3aed" fontSize="8" fontFamily="monospace">
                          HP:{tree.hp}
                        </text>
                      </>
                    )}

                    {/* Barrier */}
                    {barrierOnTile && (
                      <>
                        {/* Thick border showing barrier strength */}
                        <polygon
                          points={diamondPoints(tileCx, tileCy, HW * 0.85, RH * 0.85)}
                          fill="none"
                          stroke="#d97706"
                          strokeWidth={Math.max(2.5, barrierOnTile.hp * 2)}
                          opacity={0.9}
                          style={{ cursor: isBarrierTarget ? "pointer" : "default" }}
                          onClick={() => onTileClick(row, col)}
                        />
                        <text x={tileCx} y={tileCy - 4} textAnchor="middle" fontSize="14">
                          🧱
                        </text>
                        <text x={tileCx} y={tileCy + 14} textAnchor="middle" fill="#fcd34d" fontSize="8" fontFamily="monospace">
                          {barrierOnTile.hp}/{barrierOnTile.maxHp}
                        </text>
                      </>
                    )}

                    {/* Character */}
                    {charOnTile && (() => {
                      const isSelected = state.selectedCharacterId === charOnTile.id || state.selectedActionCharId === charOnTile.id;
                      const teamColor = charOnTile.team === "toneri" ? "#1d4ed8" : "#b91c1c";
                      const hpPct = charOnTile.hp / charOnTile.maxHp;
                      const hpColor = hpPct > 0.5 ? "#22c55e" : hpPct > 0.25 ? "#f59e0b" : "#ef4444";

                      // Class icon
                      const classIcon = charOnTile.charClass === "scout" ? "🏹" : charOnTile.charClass === "warrior" ? "⚔️" : "🔮";
                      const shortName = charOnTile.name.replace("T-", "T").replace("K-", "K");

                      return (
                        <g style={{ cursor: "pointer" }} onClick={() => onTileClick(row, col)}>
                          {/* Selection/target ring */}
                          {(isSelected || isCharTarget) && (
                            <polygon
                              points={diamondPoints(tileCx, tileCy, HW * 1.15, RH * 1.15)}
                              fill="none"
                              stroke={isCharTarget ? "#ef4444" : "#ffffff"}
                              strokeWidth={2}
                              opacity={0.9}
                            />
                          )}
                          {/* Character body (inner diamond) */}
                          <polygon
                            points={diamondPoints(tileCx, tileCy, HW * 0.78, RH * 0.78)}
                            fill={teamColor}
                            opacity={0.95}
                          />
                          {/* Class icon */}
                          <text x={tileCx} y={tileCy - 4} textAnchor="middle" fontSize="13">
                            {classIcon}
                          </text>
                          {/* Name label */}
                          <text x={tileCx} y={tileCy + 12} textAnchor="middle" fill="white" fontSize="8" fontFamily="monospace" fontWeight="bold">
                            {shortName}
                          </text>
                          {/* HP bar */}
                          <rect
                            x={tileCx - HW * 0.75}
                            y={tileCy + RH - 8}
                            width={HW * 1.5}
                            height={4}
                            rx={2}
                            fill="#1f2937"
                          />
                          <rect
                            x={tileCx - HW * 0.75}
                            y={tileCy + RH - 8}
                            width={Math.max(0, HW * 1.5 * hpPct)}
                            height={4}
                            rx={2}
                            fill={hpColor}
                          />
                        </g>
                      );
                    })()}

                    {/* START label for Toneri/Kolan starting zones */}
                    {(row === 1 || row === 2) && !charOnTile && !barrierOnTile && (col === 0 || col === 2 || (row === 2 && col === 1)) && (
                      <text x={tileCx} y={tileCy + 4} textAnchor="middle" fill="#1d4ed8" fontSize="7" fontFamily="monospace" opacity={0.5}>
                        START
                      </text>
                    )}
                    {(row === 14 || row === 15) && !charOnTile && !barrierOnTile && col !== 1 && (
                      <text x={tileCx} y={tileCy + 4} textAnchor="middle" fill="#b91c1c" fontSize="7" fontFamily="monospace" opacity={0.5}>
                        START
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Column labels */}
        {["L", "C", "R"].map((label, col) => (
          <text
            key={col}
            x={cx(col)}
            y={SVG_H - 4}
            textAnchor="middle"
            fill="#555"
            fontSize="10"
            fontFamily="monospace"
          >
            {label}
          </text>
        ))}
      </svg>
    </div>
  );
}
