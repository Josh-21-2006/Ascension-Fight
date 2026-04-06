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

// ─── Anixia AI — plays Kolan's turn, human-pace ─────────────────────────────

export function aiDoGrimoire(state: GameState): GameState {
  return doGrimoirePhase(state);
}

export function aiDoCards(state: GameState): GameState {
  let st = state;
  const kolanChars = st.characters.filter(c => c.team === "kolan" && c.isAlive);

  for (const char of kolanChars) {
    if (char.inventory.length === 0) continue;
    st = selectCharacterForCards(st, char.id);
    const fresh = st.characters.find(c => c.id === char.id)!;
    // Apply all cards (like a typical human who uses everything they drew)
    for (const card of [...fresh.inventory]) {
      st = applyCardToCharacter(st, card.id);
    }
  }

  return startActionPhase(st);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function aiDoAction(state: GameState): GameState {
  const kolanChars = state.characters.filter(c => c.team === "kolan" && c.isAlive);
  const toneriChars = state.characters.filter(c => c.team === "toneri" && c.isAlive);

  if (kolanChars.length === 0) return state;

  // Shuffle to avoid always acting with the same character
  const shuffled = [...kolanChars].sort(() => Math.random() - 0.5);

  for (const char of shuffled) {
    const st = selectCharacterForAction(state, char.id);
    const withTargets = showAttackTargets(st);

    const reachableEnemies = toneriChars.filter(tc => withTargets.attackTargets.includes(tc.id));

    // ── 80% chance to attack if anyone is in range ──────────────────────────
    if (reachableEnemies.length > 0 && Math.random() < 0.80) {
      // Pick a random reachable enemy (not always the optimal one)
      return attackCharacter(withTargets, pick(reachableEnemies).id);
    }

    // Attack tree opportunistically if close
    if (withTargets.attackTargets.includes("tree") && Math.random() < 0.5) {
      const treeDist = getTileDistance(char.row, char.col, state.tree.row, state.tree.col);
      if (treeDist <= 1) return attackTree(withTargets);
    }

    // ── Try to move ─────────────────────────────────────────────────────────
    let stMove = selectCharacterForAction(state, char.id);
    stMove = showMoveTiles(stMove);

    if (stMove.highlightedTiles.length === 0) continue;

    // 65% toward a random enemy, 35% semi-random forward movement
    if (toneriChars.length > 0 && Math.random() < 0.65) {
      const targetEnemy = pick(toneriChars); // random target (not always closest)

      // Sort by distance, pick from the top 3 best tiles (adds imperfection)
      const sorted = [...stMove.highlightedTiles].sort(
        (a, b) =>
          getTileDistance(a.row, a.col, targetEnemy.row, targetEnemy.col) -
          getTileDistance(b.row, b.col, targetEnemy.row, targetEnemy.col)
      );
      const candidates = sorted.slice(0, Math.min(3, sorted.length));
      const tile = pick(candidates);
      return moveCharacter(stMove, tile.row, tile.col);
    } else {
      // Semi-random: move forward (higher row for Kolan means toward tree/Toneri)
      const sorted = [...stMove.highlightedTiles].sort((a, b) => b.row - a.row);
      const topHalf = sorted.slice(0, Math.max(1, Math.ceil(sorted.length / 2)));
      const tile = pick(topHalf);
      return moveCharacter(stMove, tile.row, tile.col);
    }
  }

  // ── Fallback: defend with a random alive character ───────────────────────
  const char = pick(kolanChars);
  const st = selectCharacterForAction(state, char.id);
  return performDefend(st, false);
}
