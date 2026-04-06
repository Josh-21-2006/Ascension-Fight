import { GameState } from "./types";
import {
  doGrimoirePhase,
  selectCharacterForCards,
  applyCardToCharacter,
  startActionPhase,
  selectCharacterForAction,
  showAttackTargets,
  attackCharacter,
  attackTree,
  showMoveTiles,
  moveCharacter,
  performDefend,
} from "./engine";
import { getTileDistance } from "./grid";

// ─── Anixia AI — plays Kolan's turn automatically ─────────────────────────────

export function aiDoGrimoire(state: GameState): GameState {
  return doGrimoirePhase(state);
}

export function aiDoCards(state: GameState): GameState {
  let st = state;
  const kolanChars = st.characters.filter(c => c.team === "kolan" && c.isAlive);

  for (const char of kolanChars) {
    if (char.inventory.length === 0) continue;
    st = selectCharacterForCards(st, char.id);
    // Re-read fresh inventory after each selection
    const fresh = st.characters.find(c => c.id === char.id)!;
    for (const card of [...fresh.inventory]) {
      st = applyCardToCharacter(st, card.id);
    }
  }

  return startActionPhase(st);
}

export function aiDoAction(state: GameState): GameState {
  const kolanChars = state.characters.filter(c => c.team === "kolan" && c.isAlive);
  const toneriChars = state.characters.filter(c => c.team === "toneri" && c.isAlive);

  if (kolanChars.length === 0) return state;

  // ── Priority 1: Attack a Toneri unit if anyone is in range ──────────────────
  for (const char of kolanChars) {
    const st = selectCharacterForAction(state, char.id);
    const withTargets = showAttackTargets(st);

    // Attack closest enemy
    const reachableEnemies = toneriChars
      .filter(tc => withTargets.attackTargets.includes(tc.id))
      .sort((a, b) =>
        getTileDistance(char.row, char.col, a.row, a.col) -
        getTileDistance(char.row, char.col, b.row, b.col)
      );

    if (reachableEnemies.length > 0) {
      return attackCharacter(withTargets, reachableEnemies[0].id);
    }

    // Attack the tree if very close (within 1 step)
    if (withTargets.attackTargets.includes("tree")) {
      const treeDist = getTileDistance(char.row, char.col, state.tree.row, state.tree.col);
      if (treeDist <= 1) {
        return attackTree(withTargets);
      }
    }
  }

  // ── Priority 2: Move forward toward closest Toneri ───────────────────────────
  // Pick the rearmost Kolan char (lowest row = furthest from action)
  const sorted = [...kolanChars].sort((a, b) => a.row - b.row);

  for (const char of sorted) {
    let st = selectCharacterForAction(state, char.id);
    st = showMoveTiles(st);

    if (st.highlightedTiles.length === 0) continue;

    // Target: closest Toneri char, or fallback to (row 8, col 1) as an aggressive mid-point
    const bestEnemy = toneriChars.length > 0
      ? toneriChars.reduce((best, c) =>
          getTileDistance(char.row, char.col, c.row, c.col) <
          getTileDistance(char.row, char.col, best.row, best.col) ? c : best
        )
      : { row: 8, col: 1 };

    let bestTile = st.highlightedTiles[0];
    let bestDist = Infinity;
    for (const tile of st.highlightedTiles) {
      const d = getTileDistance(tile.row, tile.col, bestEnemy.row, bestEnemy.col);
      if (d < bestDist) { bestDist = d; bestTile = tile; }
    }

    return moveCharacter(st, bestTile.row, bestTile.col);
  }

  // ── Fallback: defend ─────────────────────────────────────────────────────────
  const char = kolanChars[0];
  const st = selectCharacterForAction(state, char.id);
  return performDefend(st, false);
}
