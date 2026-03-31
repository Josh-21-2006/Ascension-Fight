import React from "react";
import { GameState, TileCoord } from "../game/types";
import { ICE_BEHEMOTH_TILES } from "../game/grid";

interface GameBoardProps {
  state: GameState;
  onTileClick: (row: number, col: number) => void;
}

const TILE_W = 58;
const TILE_H = 48;
const GAP = 3;
const COL_OFFSET = 14;
const ROW_LABEL_W = 24;
const ROWS = 15;
const COLS = 3;

function tileX(col: number): number {
  return ROW_LABEL_W + col * (TILE_W + GAP);
}

function tileY(row: number): number {
  // row 15 at top (i=0), row 1 at bottom (i=14)
  const i = ROWS - row;
  return i * (TILE_H + GAP) + 8;
}

const SVG_W = ROW_LABEL_W + COLS * (TILE_W + GAP) + 8;
const SVG_H = ROWS * (TILE_H + GAP) + 30;

export function GameBoard({ state, onTileClick }: GameBoardProps) {
  const { characters, barriers, tree, highlightedTiles, attackTargets, barrierTargets } = state;

  return (
    <div
      style={{
        overflowY: "auto",
        overflowX: "hidden",
        maxHeight: "calc(100vh - 200px)",
        width: SVG_W + 4,
      }}
    >
      <svg width={SVG_W} height={SVG_H}>
        {/* Water gap visualization — vertical bands between columns */}
        {/* Water between col 0 and col 1 (except rows 4 and 8) */}
        {/* Water between col 1 and col 2 (except rows 4 and 8) */}
        {Array.from({ length: ROWS }, (_, i) => {
          const row = ROWS - i;
          const isBridge = row === 4 || row === 8;
          const y = tileY(row);

          if (!isBridge) {
            return (
              <g key={row}>
                {/* Water gap between col 0 and col 1 */}
                <rect
                  x={tileX(0) + TILE_W + 1}
                  y={y}
                  width={GAP}
                  height={TILE_H}
                  fill="#0a1628"
                />
                {/* Water gap between col 1 and col 2 */}
                <rect
                  x={tileX(1) + TILE_W + 1}
                  y={y}
                  width={GAP}
                  height={TILE_H}
                  fill="#0a1628"
                />
              </g>
            );
          }
          return null;
        })}

        {/* Tiles */}
        {Array.from({ length: ROWS }, (_, i) => {
          const row = ROWS - i;
          const y = tileY(row);
          const isBridgeRow = row === 4 || row === 8;

          return (
            <g key={row}>
              {/* Row label */}
              <text
                x={ROW_LABEL_W - 4}
                y={y + TILE_H / 2 + 4}
                textAnchor="end"
                fill="#555"
                fontSize="10"
              >
                {row}
              </text>

              {[0, 1, 2].map(col => {
                const x = tileX(col);
                const isHighlighted = highlightedTiles.some(t => t.row === row && t.col === col);
                const isIceBehemoth = ICE_BEHEMOTH_TILES.some(t => t.row === row && t.col === col);
                const isGreymon = (row === 4 || row === 15);
                const isCrusher = row === 8;
                const isTreeTile = row === 15 && col === 1;

                const charOnTile = characters.find(c => c.isAlive && c.row === row && c.col === col);
                const barrierOnTile = barriers.find(b => b.row === row && b.col === col);

                const isAttackTarget = (charOnTile && attackTargets.includes(charOnTile.id)) ||
                  (isTreeTile && attackTargets.includes("tree"));
                const isBarrierTarget = barrierOnTile && barrierTargets.includes(barrierOnTile.id);
                const isTargetable = isAttackTarget || isBarrierTarget;

                // Tile fill color
                let fill = "#141428";
                if (isHighlighted) fill = "#14532d";
                else if (isGreymon) fill = "#1e3a8a";
                else if (isCrusher) fill = "#92400e";
                else if (isIceBehemoth) fill = "#7f1d1d";

                // Stroke
                let stroke = "#2a2a4a";
                let strokeW = 1;
                if (isTargetable) { stroke = "#ef4444"; strokeW = 2; }
                else if (isHighlighted) { stroke = "#22c55e"; strokeW = 2; }
                else if (isBridgeRow && (col === 0 || col === 2)) { stroke = "#1d4ed8"; strokeW = 1.5; }
                else if (isGreymon) { stroke = "#1d4ed8"; strokeW = 1; }
                else if (isCrusher) { stroke = "#d97706"; strokeW = 1; }

                const cx = x + TILE_W / 2;
                const cy = y + TILE_H / 2;

                return (
                  <g key={col}>
                    {/* Tile */}
                    <rect
                      x={x}
                      y={y}
                      width={TILE_W}
                      height={TILE_H}
                      rx={3}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={strokeW}
                      style={{ cursor: (isHighlighted || isTargetable) ? "pointer" : "default" }}
                      onClick={() => onTileClick(row, col)}
                    />

                    {/* Bridge connector indicator */}
                    {isBridgeRow && col < 2 && (
                      <rect
                        x={x + TILE_W}
                        y={y + TILE_H / 2 - 3}
                        width={GAP + 2}
                        height={6}
                        fill="#1d4ed8"
                        opacity={0.8}
                      />
                    )}

                    {/* Ice behemoth diamond */}
                    {isIceBehemoth && (
                      <>
                        <polygon
                          points={`${cx},${cy - 11} ${cx + 9},${cy} ${cx},${cy + 11} ${cx - 9},${cy}`}
                          fill="#dc2626"
                          opacity={0.7}
                        />
                        <text x={cx} y={cy + 4} textAnchor="middle" fill="white" fontSize="7" fontWeight="bold">
                          ICE
                        </text>
                      </>
                    )}

                    {/* Tree tile */}
                    {isTreeTile && tree.hp > 0 && !charOnTile && (
                      <>
                        <text x={cx} y={cy - 2} textAnchor="middle" fontSize="18">
                          🌲
                        </text>
                        <text x={cx} y={cy + 14} textAnchor="middle" fill="#a78bfa" fontSize="8">
                          HP:{tree.hp}
                        </text>
                      </>
                    )}

                    {/* Greymon label (non-tree greymon tiles) */}
                    {isGreymon && !isTreeTile && !charOnTile && (
                      <text x={cx} y={cy + 4} textAnchor="middle" fill="#93c5fd" fontSize="9">
                        [G]
                      </text>
                    )}

                    {/* Crusher label */}
                    {isCrusher && !isIceBehemoth && !charOnTile && (
                      <text x={cx} y={cy + 4} textAnchor="middle" fill="#fcd34d" fontSize="8">
                        ⚡CRUSH
                      </text>
                    )}

                    {/* Barrier */}
                    {barrierOnTile && (
                      <>
                        <rect
                          x={x + 3}
                          y={y + 3}
                          width={TILE_W - 6}
                          height={TILE_H - 6}
                          rx={2}
                          fill="none"
                          stroke="#d97706"
                          strokeWidth={Math.max(2, barrierOnTile.hp * 1.5)}
                          opacity={0.9}
                          style={{ cursor: isBarrierTarget ? "pointer" : "default" }}
                          onClick={() => onTileClick(row, col)}
                        />
                        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="14">
                          🧱
                        </text>
                        <text x={cx} y={cy + 12} textAnchor="middle" fill="#fcd34d" fontSize="8">
                          {barrierOnTile.hp}/{barrierOnTile.maxHp}HP
                        </text>
                      </>
                    )}

                    {/* Character */}
                    {charOnTile && (() => {
                      const isSelected =
                        state.selectedCharacterId === charOnTile.id ||
                        state.selectedActionCharId === charOnTile.id;
                      const isEnemy = attackTargets.includes(charOnTile.id);
                      const isAlly = !isEnemy && attackTargets.includes(charOnTile.id);
                      const teamColor = charOnTile.team === "toneri" ? "#2563eb" : "#dc2626";
                      const ringColor = isSelected ? "#fff" : isEnemy ? "#f87171" : teamColor;
                      const hpPct = charOnTile.hp / charOnTile.maxHp;
                      const hpColor = hpPct > 0.5 ? "#22c55e" : hpPct > 0.25 ? "#f59e0b" : "#ef4444";
                      const shortName = charOnTile.name.replace("Toneri-", "T").replace("Kolan-", "K");

                      return (
                        <g
                          style={{ cursor: "pointer" }}
                          onClick={() => onTileClick(row, col)}
                        >
                          {/* Selection ring */}
                          {isSelected && (
                            <circle cx={cx} cy={cy - 4} r={17} fill="none" stroke="#fff" strokeWidth={2} opacity={0.6} />
                          )}
                          {/* Target ring */}
                          {isEnemy && !isSelected && (
                            <circle cx={cx} cy={cy - 4} r={17} fill="none" stroke="#ef4444" strokeWidth={2} opacity={0.8} />
                          )}
                          {/* Character circle */}
                          <circle cx={cx} cy={cy - 4} r={14} fill={teamColor} opacity={0.95} />
                          {/* Name */}
                          <text
                            x={cx}
                            y={cy - 1}
                            textAnchor="middle"
                            fill="white"
                            fontSize="11"
                            fontWeight="bold"
                          >
                            {shortName}
                          </text>
                          {/* HP bar background */}
                          <rect x={x + 3} y={y + TILE_H - 9} width={TILE_W - 6} height={5} rx={2} fill="#1f2937" />
                          {/* HP bar fill */}
                          <rect
                            x={x + 3}
                            y={y + TILE_H - 9}
                            width={Math.max(0, (TILE_W - 6) * hpPct)}
                            height={5}
                            rx={2}
                            fill={hpColor}
                          />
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
        {["L", "C", "R"].map((label, col) => (
          <text
            key={col}
            x={tileX(col) + TILE_W / 2}
            y={SVG_H - 4}
            textAnchor="middle"
            fill="#4b5563"
            fontSize="11"
          >
            {label}
          </text>
        ))}
      </svg>
    </div>
  );
}
