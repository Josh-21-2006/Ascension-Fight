import { TileType, TileCoord } from "./types";

// Diamond grid: 15 rows, 3 columns (0=left, 1=center, 2=right)
// Water gaps: columns are only connected at Row 4 and Row 8 (bridges)
// Row numbering: 1 (bottom/start) to 15 (top/Dark Dust Tree)

// Which columns exist on each row (not all rows have all 3 cols)
// Based on the diamond pattern in the image:
// Rows 1-15, cols 0,1,2
// Water gaps separate columns except at bridge rows 4 and 8

// The diamond grid has tiles only at certain positions
// From the image: it appears to be a full 15x3 grid but with water gaps
// Water gaps: horizontal connections between left/center and center/right columns
// are only available at rows 4 and 8 (bridge rows)

export function getTileType(row: number, col: number): TileType {
  if (!isTileExists(row, col)) return "water";
  if (row === 15 || row === 4) return "greymon"; // blue tiles
  if (row === 8) return "crusher"; // yellow tiles
  // Red signs: rows 7, 8, 11 (ice behemoth adjacency hazard markers)
  return "normal";
}

export function isTileExists(row: number, col: number): boolean {
  if (row < 1 || row > 15) return false;
  if (col < 0 || col > 2) return false;
  return true;
}

// Can a unit move from (r1,c1) to an adjacent tile (r2,c2)?
// Movement rules:
// - Can move up/down within same column (any row)
// - Can move left/right ONLY at bridge rows 4 and 8
// - Water gaps prevent cross-column movement at all other rows
export function isAdjacent(r1: number, c1: number, r2: number, c2: number): boolean {
  if (!isTileExists(r1, c1) || !isTileExists(r2, c2)) return false;
  
  // Same column, adjacent rows (up or down)
  if (c1 === c2 && Math.abs(r1 - r2) === 1) return true;
  
  // Cross-column movement (left/right) only at bridge rows
  if (Math.abs(c1 - c2) === 1 && r1 === r2) {
    if (r1 === 4 || r1 === 8) return true;
  }
  
  return false;
}

// BFS pathfinding respecting impassable tiles (barriers, water gaps)
export function findReachableTiles(
  startRow: number,
  startCol: number,
  mp: number,
  impassableTiles: Set<string>, // "row-col" format
  occupiedTiles: Set<string> // tiles occupied by units (can't land on enemy, but can pass through ally? Let's make occupied impassable to land on)
): TileCoord[] {
  const reachable: Map<string, number> = new Map();
  const queue: Array<{ row: number; col: number; stepsLeft: number }> = [];
  
  queue.push({ row: startRow, col: startCol, stepsLeft: mp });
  reachable.set(`${startRow}-${startCol}`, mp);
  
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.stepsLeft === 0) continue;
    
    // Check all 4 possible moves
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
  
  // Return tiles that can be landed on (not the start tile, not impassable, not occupied)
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

export function getAdjacentTiles(row: number, col: number): TileCoord[] {
  const result: TileCoord[] = [];
  
  // Up
  if (isTileExists(row + 1, col)) result.push({ row: row + 1, col });
  // Down
  if (isTileExists(row - 1, col)) result.push({ row: row - 1, col });
  // Left/Right only at bridge rows
  if (row === 4 || row === 8) {
    if (isTileExists(row, col - 1)) result.push({ row, col: col - 1 });
    if (isTileExists(row, col + 1)) result.push({ row, col: col + 1 });
  }
  
  return result;
}

// Manhattan-like distance along the grid (for attack damage penalty)
// This is the shortest path distance in terms of tiles traversed
export function getTileDistance(
  r1: number, c1: number,
  r2: number, c2: number
): number {
  // BFS distance
  const visited = new Set<string>();
  const queue: Array<{ row: number; col: number; dist: number }> = [];
  queue.push({ row: r1, col: c1, dist: 0 });
  visited.add(`${r1}-${c1}`);
  
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.row === r2 && curr.col === c2) return curr.dist;
    
    const neighbors = getAdjacentTiles(curr.row, curr.col);
    for (const n of neighbors) {
      const key = `${n.row}-${n.col}`;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ row: n.row, col: n.col, dist: curr.dist + 1 });
      }
    }
  }
  
  return 999; // unreachable
}

// Check if row is an ice behemoth row (red signs: rows 7, 8, 11)
export function isIceBehemothRow(row: number): boolean {
  return row === 7 || row === 8 || row === 11;
}

// Check if a unit ending their turn is adjacent to an ice behemoth sign
// Ice behemoth signs are in rows 7, 8, 11 (cols 0 and 2 based on image)
export function isAdjacentToIceBehemoth(row: number, col: number): boolean {
  const hazardTiles: TileCoord[] = [
    { row: 7, col: 0 }, { row: 7, col: 2 },
    { row: 8, col: 0 }, { row: 8, col: 2 },
    { row: 11, col: 0 }, { row: 11, col: 2 },
  ];
  
  for (const hazard of hazardTiles) {
    if (isAdjacent(row, col, hazard.row, hazard.col)) return true;
    if (row === hazard.row && col === hazard.col) return true; // on the sign itself
  }
  
  return false;
}

export const ICE_BEHEMOTH_TILES: TileCoord[] = [
  { row: 7, col: 0 }, { row: 7, col: 2 },
  { row: 8, col: 0 }, { row: 8, col: 2 },
  { row: 11, col: 0 }, { row: 11, col: 2 },
];
