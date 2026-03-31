import { GameState, Character, Team, Card, CardType, Barrier, TileCoord, AppliedCards } from "./types";
import { buildDeck, drawCards } from "./cards";
import { findReachableTiles, getTileDistance, isAdjacentToIceBehemoth, getAdjacentTiles, ICE_BEHEMOTH_TILES } from "./grid";

// ─── Initial Setup ────────────────────────────────────────────────────────────

export function createInitialState(): GameState {
  const deck = buildDeck();

  const characters: Character[] = [
    // Team Toneri starts at rows 1-2 (bottom: col 0 and col 2)
    {
      id: "t1",
      name: "Toneri-1",
      team: "toneri",
      row: 1,
      col: 0,
      hp: 12,
      maxHp: 12,
      ap: 4,
      dp: 2,
      mp: 3,
      baseAp: 4,
      baseDp: 2,
      baseMp: 3,
      inventory: [],
      isAlive: true,
      tempDp: 0,
      tileBuff: 0,
    },
    {
      id: "t2",
      name: "Toneri-2",
      team: "toneri",
      row: 2,
      col: 0,
      hp: 12,
      maxHp: 12,
      ap: 4,
      dp: 2,
      mp: 3,
      baseAp: 4,
      baseDp: 2,
      baseMp: 3,
      inventory: [],
      isAlive: true,
      tempDp: 0,
      tileBuff: 0,
    },
    {
      id: "t3",
      name: "Toneri-3",
      team: "toneri",
      row: 1,
      col: 2,
      hp: 12,
      maxHp: 12,
      ap: 4,
      dp: 2,
      mp: 3,
      baseAp: 4,
      baseDp: 2,
      baseMp: 3,
      inventory: [],
      isAlive: true,
      tempDp: 0,
      tileBuff: 0,
    },
    // Team Kolan starts at rows 13-14 (top area, not ON the tree)
    {
      id: "k1",
      name: "Kolan-1",
      team: "kolan",
      row: 13,
      col: 0,
      hp: 12,
      maxHp: 12,
      ap: 4,
      dp: 2,
      mp: 3,
      baseAp: 4,
      baseDp: 2,
      baseMp: 3,
      inventory: [],
      isAlive: true,
      tempDp: 0,
      tileBuff: 0,
    },
    {
      id: "k2",
      name: "Kolan-2",
      team: "kolan",
      row: 14,
      col: 2,
      hp: 12,
      maxHp: 12,
      ap: 4,
      dp: 2,
      mp: 3,
      baseAp: 4,
      baseDp: 2,
      baseMp: 3,
      inventory: [],
      isAlive: true,
      tempDp: 0,
      tileBuff: 0,
    },
    {
      id: "k3",
      name: "Kolan-3",
      team: "kolan",
      row: 14,
      col: 1,
      hp: 12,
      maxHp: 12,
      ap: 4,
      dp: 2,
      mp: 3,
      baseAp: 4,
      baseDp: 2,
      baseMp: 3,
      inventory: [],
      isAlive: true,
      tempDp: 0,
      tileBuff: 0,
    },
  ];

  return {
    turn: 1,
    currentTeam: "toneri",
    phase: { type: "grimoire" },
    characters,
    barriers: [],
    tree: { row: 15, col: 1, hp: 10, maxHp: 10 },
    deck,
    drawnCards: [],
    selectedCharacterId: null,
    selectedActionCharId: null,
    appliedCards: { atk: 0, def: 0, mov: 0, hp: 0 },
    usedMoveCard: false,
    log: ["Game started! Team Toneri goes first."],
    winner: null,
    winReason: null,
    pendingReactiveDefense: null,
    highlightedTiles: [],
    attackTargets: [],
    barrierTargets: [],
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function getAliveCharacters(state: GameState, team?: Team): Character[] {
  return state.characters.filter(c => c.isAlive && (team === undefined || c.team === team));
}

function isOnGreymonTile(row: number): boolean {
  return row === 4 || row === 15;
}

function getImpassableTileSet(state: GameState, movingCharId: string): Set<string> {
  const impassable = new Set<string>();
  // Barriers are impassable
  for (const b of state.barriers) {
    impassable.add(`${b.row}-${b.col}`);
  }
  // Enemy characters block passage (can't move through enemies)
  const mover = state.characters.find(c => c.id === movingCharId)!;
  for (const c of state.characters) {
    if (c.isAlive && c.id !== movingCharId && c.team !== mover.team) {
      impassable.add(`${c.row}-${c.col}`);
    }
  }
  return impassable;
}

function getOccupiedTileSet(state: GameState, movingCharId: string): Set<string> {
  const occupied = new Set<string>();
  for (const c of state.characters) {
    if (c.isAlive && c.id !== movingCharId) {
      occupied.add(`${c.row}-${c.col}`);
    }
  }
  for (const b of state.barriers) {
    occupied.add(`${b.row}-${b.col}`);
  }
  return occupied;
}

export function checkWinCondition(state: GameState): { winner: Team; reason: string } | null {
  const tAlive = getAliveCharacters(state, "toneri");
  const kAlive = getAliveCharacters(state, "kolan");

  // Team Toneri wins: one unit reaches row 15 center OR all Kolan eliminated
  const toneriAtTree = tAlive.some(c => c.row === 15 && c.col === 1);
  if (toneriAtTree) return { winner: "toneri", reason: "Team Toneri reached the Dark Dust Tree!" };
  if (kAlive.length === 0) return { winner: "toneri", reason: "All Kolan units eliminated!" };

  // Team Kolan wins: eliminate 2 Toneri OR destroy the tree
  const toniDead = state.characters.filter(c => c.team === "toneri" && !c.isAlive).length;
  if (toniDead >= 2) return { winner: "kolan", reason: "Kolan eliminated 2 Toneri units!" };
  if (state.tree.hp <= 0) return { winner: "kolan", reason: "Kolan destroyed the Dark Dust Tree!" };

  return null;
}

// ─── Phase Handlers ───────────────────────────────────────────────────────────

export function doGrimoirePhase(state: GameState): GameState {
  // Draw 2 cards, distribute to current team members
  let newState = { ...state };
  let deck = [...state.deck];

  // Draw 2 cards for the current team
  const { drawn, remaining } = drawCards(deck, 2);
  deck = remaining;

  // If deck is empty, rebuild
  if (deck.length < 4) {
    deck = [...deck, ...buildDeck()];
  }

  // Distribute drawn cards to team characters with inventory space
  const teamChars = newState.characters.filter(c => c.isAlive && c.team === state.currentTeam);
  const updatedChars = [...newState.characters];
  let cardIdx = 0;

  const newLog = [...state.log];

  for (const char of teamChars) {
    if (cardIdx >= drawn.length) break;
    const charIdx = updatedChars.findIndex(c => c.id === char.id);
    const charCopy = { ...updatedChars[charIdx] };
    const inv = [...charCopy.inventory];

    // Add card, discard oldest if over 4
    const card = drawn[cardIdx++];
    if (inv.length >= 4) {
      const discarded = inv.shift()!;
      newLog.push(`${charCopy.name} discarded ${discarded.type.toUpperCase()} card (full inventory).`);
    }
    inv.push(card);
    charCopy.inventory = inv;
    updatedChars[charIdx] = charCopy;
    newLog.push(`${charCopy.name} drew a ${card.type.toUpperCase()} +${card.value} card.`);
  }

  return {
    ...newState,
    characters: updatedChars,
    deck,
    drawnCards: drawn,
    phase: { type: "card" },
    selectedCharacterId: null,
    appliedCards: { atk: 0, def: 0, mov: 0, hp: 0 },
    usedMoveCard: false,
    log: newLog,
  };
}

// Select a character to apply cards to (card phase)
export function selectCharacterForCards(state: GameState, charId: string): GameState {
  const char = state.characters.find(c => c.id === charId);
  if (!char || char.team !== state.currentTeam || !char.isAlive) return state;
  return { ...state, selectedCharacterId: charId };
}

// Apply a card from inventory to selected character
export function applyCardToCharacter(state: GameState, cardId: string): GameState {
  const char = state.characters.find(c => c.id === state.selectedCharacterId);
  if (!char) return state;
  if (char.team !== state.currentTeam) return state;

  const cardIdx = char.inventory.findIndex(c => c.id === cardId);
  if (cardIdx === -1) return state;
  const card = char.inventory[cardIdx];

  const newLog = [...state.log];
  const updatedChars = [...state.characters];
  const charIdx = updatedChars.findIndex(c => c.id === char.id);
  const charCopy = { ...updatedChars[charIdx] };
  const newInv = charCopy.inventory.filter(c => c.id !== cardId);

  const isGreymon = isOnGreymonTile(charCopy.row);
  const applied = { ...state.appliedCards };

  switch (card.type) {
    case "atk":
      charCopy.ap = charCopy.baseAp + card.value + applied.atk;
      applied.atk += card.value;
      newLog.push(`${charCopy.name} applied ATK +${card.value} (AP now ${charCopy.ap}).`);
      break;
    case "def":
      charCopy.dp = charCopy.baseDp + card.value + applied.def;
      applied.def += card.value;
      newLog.push(`${charCopy.name} applied DEF +${card.value} (DP now ${charCopy.dp}).`);
      break;
    case "mov":
      charCopy.mp = charCopy.baseMp + card.value + applied.mov;
      applied.mov += card.value;
      newLog.push(`${charCopy.name} applied MOV +${card.value} (MP now ${charCopy.mp}).`);
      break;
    case "hp": {
      const hpRestore = isGreymon ? 4 : card.value;
      charCopy.hp = Math.min(charCopy.maxHp, charCopy.hp + hpRestore);
      applied.hp += hpRestore;
      newLog.push(`${charCopy.name} restored ${hpRestore} HP (now ${charCopy.hp}).${isGreymon ? " (Greymon tile bonus!)" : ""}`);
      break;
    }
  }

  charCopy.inventory = newInv;
  updatedChars[charIdx] = charCopy;

  const usedMoveCard = state.usedMoveCard || card.type === "mov";

  return {
    ...state,
    characters: updatedChars,
    appliedCards: applied,
    usedMoveCard,
    log: newLog,
  };
}

// Advance from card phase to action phase
export function startActionPhase(state: GameState): GameState {
  return {
    ...state,
    phase: { type: "action" },
    selectedActionCharId: null,
    highlightedTiles: [],
    attackTargets: [],
    barrierTargets: [],
    log: [...state.log, `${state.currentTeam === "toneri" ? "Team Toneri" : "Team Kolan"}: Choose a character to act.`],
  };
}

// Select character for action phase
export function selectCharacterForAction(state: GameState, charId: string): GameState {
  const char = state.characters.find(c => c.id === charId);
  if (!char || char.team !== state.currentTeam || !char.isAlive) return state;
  return {
    ...state,
    selectedActionCharId: charId,
    highlightedTiles: [],
    attackTargets: [],
    barrierTargets: [],
  };
}

// Show move tiles for selected character
export function showMoveTiles(state: GameState): GameState {
  const char = state.characters.find(c => c.id === state.selectedActionCharId);
  if (!char) return state;
  if (state.usedMoveCard) {
    return { ...state, log: [...state.log, "Cannot move: a Move card was already used this turn."] };
  }

  const impassable = getImpassableTileSet(state, char.id);
  const occupied = getOccupiedTileSet(state, char.id);
  const reachable = findReachableTiles(char.row, char.col, char.mp, impassable, occupied);

  return { ...state, highlightedTiles: reachable, attackTargets: [], barrierTargets: [] };
}

// Move character to tile
export function moveCharacter(state: GameState, targetRow: number, targetCol: number): GameState {
  const char = state.characters.find(c => c.id === state.selectedActionCharId);
  if (!char) return state;

  const impassable = getImpassableTileSet(state, char.id);
  const occupied = getOccupiedTileSet(state, char.id);
  const reachable = findReachableTiles(char.row, char.col, char.mp, impassable, occupied);
  const isReachable = reachable.some(t => t.row === targetRow && t.col === targetCol);
  if (!isReachable) return state;

  const updatedChars = [...state.characters];
  const charIdx = updatedChars.findIndex(c => c.id === char.id);
  const charCopy = { ...updatedChars[charIdx], row: targetRow, col: targetCol };

  const newLog = [...state.log];
  newLog.push(`${charCopy.name} moved to row ${targetRow}, col ${["L", "C", "R"][targetCol]}.`);

  // Apply crusher effect: row 8 = movement ends, lose 2 HP
  let finalHp = charCopy.hp;
  if (targetRow === 8) {
    finalHp = Math.max(0, charCopy.hp - 2);
    newLog.push(`⚡ Crusher! ${charCopy.name} hit a Crusher tile and lost 2 HP (now ${finalHp}).`);
  }

  // Apply greymon tile buff (already handled in card phase for HP; AP buff applied here)
  const tileBuff = isOnGreymonTile(targetRow) ? 2 : 0;
  charCopy.hp = finalHp;
  charCopy.tileBuff = tileBuff;
  updatedChars[charIdx] = charCopy;

  // Check if the character is now dead
  if (finalHp <= 0) {
    updatedChars[charIdx] = { ...charCopy, isAlive: false };
    newLog.push(`💀 ${charCopy.name} was defeated by the Crusher!`);
  }

  const newState = {
    ...state,
    characters: updatedChars,
    highlightedTiles: [],
    attackTargets: [],
    barrierTargets: [],
    log: newLog,
  };

  // Apply ice behemoth damage at end of movement
  return applyIceBehemothIfNeeded(endTurn(newState), charCopy.id, targetRow, targetCol);
}

function applyIceBehemothIfNeeded(state: GameState, charId: string, row: number, col: number): GameState {
  if (!isAdjacentToIceBehemoth(row, col)) return state;

  const charIdx = state.characters.findIndex(c => c.id === charId);
  if (charIdx === -1) return state;
  const char = state.characters[charIdx];
  if (!char.isAlive) return state;

  const newHp = Math.max(0, char.hp - 3);
  const updatedChars = [...state.characters];
  updatedChars[charIdx] = { ...char, hp: newHp, isAlive: newHp > 0 };

  const newLog = [...state.log, `🧊 Ice Behemoth! ${char.name} takes 3 damage from nearby Ice Behemoth (HP: ${newHp}).`];
  if (newHp <= 0) newLog.push(`💀 ${char.name} was defeated by the Ice Behemoth!`);

  return { ...state, characters: updatedChars, log: newLog };
}

// Show attack targets
export function showAttackTargets(state: GameState): GameState {
  const char = state.characters.find(c => c.id === state.selectedActionCharId);
  if (!char) return state;

  const enemyTeam: Team = char.team === "toneri" ? "kolan" : "toneri";
  const enemies = getAliveCharacters(state, enemyTeam).map(e => e.id);

  // Can also target barriers (enemy barriers)
  const enemyBarriers = state.barriers.filter(b => {
    const owner = state.characters.find(c => c.id === b.ownerId);
    return owner && owner.team !== char.team;
  }).map(b => b.id);

  // Kolan can target the tree
  const canTargetTree = char.team === "kolan" && state.tree.hp > 0;
  const treeTargets = canTargetTree ? ["tree"] : [];

  // Toneri can target tree too IF there's a Kolan ON the tree tile... but actually
  // the tree is at row 15, col 1 - Toneri goes there to WIN, Kolan attacks it.
  // Also Toneri can attack allies (to give defense)? The spec says "Attack: Target enemy, teammate (to give defense), or Barrier/Tree"
  // "give defense" means boosting an ally's DP, let's interpret as targeting an ally adds DP to them
  const allies = getAliveCharacters(state, char.team)
    .filter(c => c.id !== char.id)
    .map(c => c.id);

  return {
    ...state,
    attackTargets: [...enemies, ...allies, ...treeTargets],
    barrierTargets: enemyBarriers,
    highlightedTiles: [],
  };
}

// Calculate attack damage
function calcDamage(
  attacker: Character,
  targetDp: number,
  distance: number,
  isGreymonAttacker: boolean
): number {
  const tileBuff = isGreymonAttacker ? 2 : 0;
  const rawDmg = attacker.ap + tileBuff - distance - targetDp;
  return Math.max(0, rawDmg);
}

// Perform attack on enemy character
export function attackCharacter(state: GameState, targetId: string): GameState {
  const attacker = state.characters.find(c => c.id === state.selectedActionCharId);
  const target = state.characters.find(c => c.id === targetId);
  if (!attacker || !target) return state;

  const dist = getTileDistance(attacker.row, attacker.col, target.row, target.col);
  const isGreymon = isOnGreymonTile(attacker.row);
  const effectiveDp = target.dp + target.tempDp;
  const rawDmg = attacker.ap + (isGreymon ? 2 : 0) - dist - effectiveDp;

  // Check if target is ally (giving defense)
  if (attacker.team === target.team) {
    // Give defense: ally gets +2 DP this round
    const updatedChars = [...state.characters];
    const tIdx = updatedChars.findIndex(c => c.id === target.id);
    updatedChars[tIdx] = { ...updatedChars[tIdx], tempDp: updatedChars[tIdx].tempDp + 2 };
    return endTurn({
      ...state,
      characters: updatedChars,
      attackTargets: [],
      barrierTargets: [],
      highlightedTiles: [],
      log: [...state.log, `${attacker.name} gave defense to ${target.name} (+2 DP this round).`],
    });
  }

  // Enemy attack: check if target has reactive defense
  if (target.inventory.length > 0 && rawDmg > 0) {
    return {
      ...state,
      pendingReactiveDefense: {
        attackerId: attacker.id,
        targetId: target.id,
        rawDamage: rawDmg,
      },
      attackTargets: [],
      barrierTargets: [],
      highlightedTiles: [],
      log: [...state.log, `${attacker.name} attacks ${target.name}! Raw damage: ${Math.max(0, rawDmg)}. ${target.name}'s team: discard a card for reactive defense?`],
    };
  }

  // Direct hit
  return applyDamageToCharacter(state, attacker, target, Math.max(0, rawDmg), dist);
}

// Reactive defense: discard a DEF card from target's inventory
export function resolveReactiveDefense(state: GameState, useCard: boolean, cardId?: string): GameState {
  const pending = state.pendingReactiveDefense;
  if (!pending) return state;

  const attacker = state.characters.find(c => c.id === pending.attackerId)!;
  const target = state.characters.find(c => c.id === pending.targetId)!;
  const dist = getTileDistance(attacker.row, attacker.col, target.row, target.col);

  let finalDmg = pending.rawDamage;
  let newLog = [...state.log];
  let updatedChars = [...state.characters];
  const tIdx = updatedChars.findIndex(c => c.id === target.id);
  const targetCopy = { ...updatedChars[tIdx] };

  if (useCard && cardId) {
    const cardIdx = targetCopy.inventory.findIndex(c => c.id === cardId);
    if (cardIdx !== -1) {
      const card = targetCopy.inventory[cardIdx];
      const newInv = targetCopy.inventory.filter(c => c.id !== cardId);
      targetCopy.inventory = newInv;
      finalDmg = Math.max(0, finalDmg - card.value);
      newLog.push(`${target.name} used ${card.type.toUpperCase()} +${card.value} as reactive defense! Damage reduced to ${finalDmg}.`);
      updatedChars[tIdx] = targetCopy;
    }
  } else {
    newLog.push(`${target.name} did not use reactive defense.`);
  }

  const stateWithUpdatedChars = { ...state, characters: updatedChars, pendingReactiveDefense: null, log: newLog };
  return applyDamageToCharacter(stateWithUpdatedChars, attacker, targetCopy, finalDmg, dist);
}

function applyDamageToCharacter(
  state: GameState,
  attacker: Character,
  target: Character,
  dmg: number,
  dist: number
): GameState {
  const updatedChars = [...state.characters];
  const tIdx = updatedChars.findIndex(c => c.id === target.id);
  const targetCopy = { ...updatedChars[tIdx] };

  const newHp = Math.max(0, targetCopy.hp - dmg);
  targetCopy.hp = newHp;
  targetCopy.isAlive = newHp > 0;
  updatedChars[tIdx] = targetCopy;

  const newLog = [...state.log];
  newLog.push(`⚔️ ${attacker.name} attacks ${target.name} for ${dmg} damage (AP:${attacker.ap} - dist:${dist} - DP:${target.dp + target.tempDp}). HP: ${target.hp}→${newHp}.`);
  if (!targetCopy.isAlive) newLog.push(`💀 ${target.name} has been defeated!`);

  return endTurn({
    ...state,
    characters: updatedChars,
    attackTargets: [],
    barrierTargets: [],
    highlightedTiles: [],
    log: newLog,
  });
}

// Attack the Dark Dust Tree (Kolan only)
export function attackTree(state: GameState): GameState {
  const attacker = state.characters.find(c => c.id === state.selectedActionCharId);
  if (!attacker || attacker.team !== "kolan") return state;

  const dist = getTileDistance(attacker.row, attacker.col, state.tree.row, state.tree.col);
  const isGreymon = isOnGreymonTile(attacker.row);
  // Tree has 0 DP
  const dmg = Math.max(0, attacker.ap + (isGreymon ? 2 : 0) - dist);
  const newTreeHp = Math.max(0, state.tree.hp - dmg);

  const newLog = [...state.log, `⚔️ ${attacker.name} attacks the Dark Dust Tree for ${dmg} damage! Tree HP: ${state.tree.hp}→${newTreeHp}.`];
  if (newTreeHp <= 0) newLog.push(`🌲 The Dark Dust Tree has been destroyed!`);

  return endTurn({
    ...state,
    tree: { ...state.tree, hp: newTreeHp },
    attackTargets: [],
    barrierTargets: [],
    highlightedTiles: [],
    log: newLog,
  });
}

// Attack a barrier
export function attackBarrier(state: GameState, barrierId: string): GameState {
  const attacker = state.characters.find(c => c.id === state.selectedActionCharId);
  const barrier = state.barriers.find(b => b.id === barrierId);
  if (!attacker || !barrier) return state;

  const dist = getTileDistance(attacker.row, attacker.col, barrier.row, barrier.col);
  const isGreymon = isOnGreymonTile(attacker.row);
  // Barriers have DP based on card value - distance (the spec: thicker/stronger based on DEF points - distance)
  // Simplified: barrier just has HP = 2 (from spec: 2 HP)
  const dmg = Math.max(0, attacker.ap + (isGreymon ? 2 : 0) - dist);
  const newBarrierHp = Math.max(0, barrier.hp - dmg);

  let newBarriers = state.barriers.map(b =>
    b.id === barrierId ? { ...b, hp: newBarrierHp } : b
  );

  const newLog = [...state.log];
  newLog.push(`⚔️ ${attacker.name} attacks a barrier for ${dmg} damage! Barrier HP: ${barrier.hp}→${newBarrierHp}.`);

  if (newBarrierHp <= 0) {
    newBarriers = newBarriers.filter(b => b.id !== barrierId);
    newLog.push(`🧱 Barrier destroyed!`);
  }

  return endTurn({
    ...state,
    barriers: newBarriers,
    attackTargets: [],
    barrierTargets: [],
    highlightedTiles: [],
    log: newLog,
  });
}

// Defend action: place earth barrier OR gain +2 DP
export function performDefend(state: GameState, placeBarrier: boolean, cardId?: string): GameState {
  const char = state.characters.find(c => c.id === state.selectedActionCharId);
  if (!char) return state;

  const updatedChars = [...state.characters];
  const charIdx = updatedChars.findIndex(c => c.id === char.id);
  const charCopy = { ...updatedChars[charIdx] };

  const newLog = [...state.log];

  if (placeBarrier && cardId) {
    // Check if tile is already occupied
    const tileOccupied = state.barriers.some(b => b.row === char.row && b.col === char.col);
    if (tileOccupied) {
      newLog.push(`Cannot place barrier: tile already has a barrier.`);
      return { ...state, log: newLog };
    }

    const card = charCopy.inventory.find(c => c.id === cardId);
    if (!card) return state;

    // Remove card from inventory
    charCopy.inventory = charCopy.inventory.filter(c => c.id !== cardId);
    updatedChars[charIdx] = charCopy;

    // Create barrier with HP based on card value
    const barrierHp = Math.min(card.value + 1, 4); // 2-5 HP based on card strength
    const newBarrier = {
      id: `barrier-${Date.now()}`,
      row: char.row,
      col: char.col,
      hp: barrierHp,
      maxHp: barrierHp,
      ownerId: char.id,
    };

    newLog.push(`🧱 ${char.name} placed an Earth Barrier at row ${char.row} with ${barrierHp} HP!`);

    return endTurn({
      ...state,
      characters: updatedChars,
      barriers: [...state.barriers, newBarrier],
      highlightedTiles: [],
      attackTargets: [],
      barrierTargets: [],
      log: newLog,
    });
  } else {
    // Gain +2 DP for the round
    charCopy.tempDp = charCopy.tempDp + 2;
    updatedChars[charIdx] = charCopy;

    newLog.push(`🛡️ ${char.name} defends! Gains +2 DP this round (total DP: ${charCopy.dp + charCopy.tempDp}).`);

    return endTurn({
      ...state,
      characters: updatedChars,
      highlightedTiles: [],
      attackTargets: [],
      barrierTargets: [],
      log: newLog,
    });
  }
}

// End the current turn and switch teams
export function endTurn(state: GameState): GameState {
  // Check win condition
  const winResult = checkWinCondition(state);
  if (winResult) {
    return {
      ...state,
      phase: { type: "gameover" },
      winner: winResult.winner,
      winReason: winResult.reason,
      log: [...state.log, `🏆 GAME OVER: ${winResult.reason}`],
    };
  }

  const nextTeam: Team = state.currentTeam === "toneri" ? "kolan" : "toneri";

  // Reset temp DP and tile buffs for current team chars at end of their turn
  const updatedChars = state.characters.map(c => {
    if (c.team === state.currentTeam && c.isAlive) {
      return {
        ...c,
        tempDp: 0,
        tileBuff: isOnGreymonTile(c.row) ? 2 : 0,
        // Reset AP/DP/MP back to base (cards applied each turn are fresh)
        ap: c.baseAp + (isOnGreymonTile(c.row) ? 0 : 0), // tile buff is separate
        dp: c.baseDp,
        mp: c.baseMp,
      };
    }
    return c;
  });

  return {
    ...state,
    characters: updatedChars,
    currentTeam: nextTeam,
    turn: state.turn + 1,
    phase: { type: "grimoire" },
    selectedCharacterId: null,
    selectedActionCharId: null,
    appliedCards: { atk: 0, def: 0, mov: 0, hp: 0 },
    usedMoveCard: false,
    highlightedTiles: [],
    attackTargets: [],
    barrierTargets: [],
    log: [...state.log, `--- Turn ${state.turn + 1}: ${nextTeam === "toneri" ? "Team Toneri" : "Team Kolan"}'s turn ---`],
  };
}
