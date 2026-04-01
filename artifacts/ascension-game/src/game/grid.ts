import { TileType, TileCoord } from "./types";

// Diamond grid: 15 rows, variable columns
// Rows 1-3 (start zone) : 4 lanes (cols 0-3)
// Rows 4-12 (battle zone): 3 lanes (cols 0-2)
// Rows 13-15 (tree zone) : 4 lanes (cols 0-3)
// Lane movement is FREE within 4-lane zones.
// Lane movement in 3-lane zone only at bridge rows 4 and 8.

export function getMaxCol(row: number): number {
  return (row >= 1 && row <= 3) || (row >= 13 && row <= 15) ? 3 : 2;
}

export function isTileExists(row: number, col: number): boolean {
  if (row < 1 || row > 15) return false;
  if (col < 0) return false;
  return col <= getMaxCol(row);
}

export function getTileType(row: number, col: number): TileType {
  if (!isTileExists(row, col)) return "water";
  if (row === 15 || row === 4) return "greymon";
  if (row === 8 && col === 1) return "crusher";
  return "normal";
}

export function getAdjacentTiles(row: number, col: number): TileCoord[] {
  const result: TileCoord[] = [];

  // Forward / backward in the same lane
  if (isTileExists(row + 1, col)) result.push({ row: row + 1, col });
  if (isTileExists(row - 1, col)) result.push({ row: row - 1, col });

  // Lateral (same row, adjacent col)
  const maxCol = getMaxCol(row);
  if (maxCol === 3) {
    // 4-lane zones: free movement between all adjacent lanes
    if (col > 0) result.push({ row, col: col - 1 });
    if (col < 3) result.push({ row, col: col + 1 });
  } else {
    // 3-lane zone: lane changes only at bridge rows
    if (row === 4 || row === 8) {
      if (col > 0) result.push({ row, col: col - 1 });
      if (col < 2) result.push({ row, col: col + 1 });
    }
  }

  // Funnel transitions — outer lane (col 3) merges into col 2 at row 3↔4
  if (row === 3 && col === 3) result.push({ row: 4, col: 2 });
  if (row === 4 && col === 2) result.push({ row: 3, col: 3 });

  // Expansion transitions — 3-lane col 2 fans out into col 3 at row 12↔13
  if (row === 12 && col === 2) result.push({ row: 13, col: 3 });
  if (row === 13 && col === 3) result.push({ row: 12, col: 2 });

  return result;
}

export function isAdjacent(r1: number, c1: number, r2: number, c2: number): boolean {
  if (!isTileExists(r1, c1) || !isTileExists(r2, c2)) return false;
  const adj = getAdjacentTiles(r1, c1);
  return adj.some(t => t.row === r2 && t.col === c2);
}

export function findReachableTiles(
  startRow: number,
  startCol: number,
  mp: number,
  impassableTiles: Set<string>,
  occupiedTiles: Set<string>
): TileCoord[] {
  const reachable: Map<string, number> = new Map();
  const queue: Array<{ row: number; col: number; stepsLeft: number }> = [];

  queue.push({ row: startRow, col: startCol, stepsLeft: mp });
  reachable.set(`${startRow}-${startCol}`, mp);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.stepsLeft === 0) continue;

    const neighbors = getAdjacentTiles(current.row, current.col);
    for (const neighbor of neighbors) {
      const key = `${neighbor.row}-${neighbor.col}`;
      const newSteps = current.stepsLeft - 1;

      if (impassableTiles.has(key)) continue;

      if (!reachable.has(key) || reachable.get(key)! < newSteps) {
        reachable.set(key, newSteps);
        if (newSteps >= 0) {
          queue.push({ row: neighbor.row, col: neighbor.col, stepsLeft: newSteps });
        }
      }
    }
  }

  const result: TileCoord[] = [];
  reachable.forEach((_, key) => {
    if (key === `${startRow}-${startCol}`) return;
    if (impassableTiles.has(key)) return;
    if (occupiedTiles.has(key)) return;
    const [r, c] = key.split("-").map(Number);
    result.push({ row: r, col: c });
  });

  return result;
}

export function getTileDistance(r1: number, c1: number, r2: number, c2: number): number {
  const visited = new Set<string>();
  const queue: Array<{ row: number; col: number; dist: number }> = [];
  queue.push({ row: r1, col: c1, dist: 0 });
  visited.add(`${r1}-${c1}`);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.row === r2 && curr.col === c2) return curr.dist;
    for (const n of getAdjacentTiles(curr.row, curr.col)) {
      const key = `${n.row}-${n.col}`;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ row: n.row, col: n.col, dist: curr.dist + 1 });
      }
    }
  }
  return 999;
}

export function isAdjacentToIceBehemoth(row: number, col: number): boolean {
  for (const hazard of ICE_BEHEMOTH_TILES) {
    if (isAdjacent(row, col, hazard.row, hazard.col)) return true;
    if (row === hazard.row && col === hazard.col) return true;
  }
  return false;
}

export const ICE_BEHEMOTH_TILES: TileCoord[] = [
  { row: 7, col: 0 }, { row: 7, col: 2 },
  { row: 8, col: 0 }, { row: 8, col: 2 },
  { row: 11, col: 0 }, { row: 11, col: 2 },
];
