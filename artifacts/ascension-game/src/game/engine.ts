import { GameState, Character, Team, Card, Barrier, TileCoord, CharClass, CLASS_DEFS, TeamSelection } from "./types";
import { buildDeck, drawCards } from "./cards";
import { findReachableTiles, getTileDistance, isAdjacentToIceBehemoth } from "./grid";

// ─── Starting positions ───────────────────────────────────────────────────────
// Toneri: bottom of board (row 1-2)
const TONERI_STARTS: TileCoord[] = [
  { row: 1, col: 0 },
  { row: 1, col: 2 },
  { row: 2, col: 1 },
];

// Kolan: top of board (rows 14-15), mirroring Toneri
// Row 15 col 1 is reserved for the Dark Dust Tree
const KOLAN_STARTS: TileCoord[] = [
  { row: 15, col: 0 },
  { row: 15, col: 2 },
  { row: 14, col: 1 },
];

// ─── Build characters from team selections ────────────────────────────────────
function buildCharacter(
  id: string,
  name: string,
  charClass: CharClass,
  team: Team,
  row: number,
  col: number
): Character {
  const def = CLASS_DEFS[charClass];
  return {
    id,
    name,
    charClass,
    team,
    row,
    col,
    hp: def.hp,
    maxHp: def.hp,
    ap: def.ap,
    dp: def.dp,
    mp: def.mp,
    baseAp: def.ap,
    baseDp: def.dp,
    baseMp: def.mp,
    inventory: [],
    isAlive: true,
    tempDp: 0,
    tileBuff: 0,
  };
}

export function createInitialState(
  toneriPicks: CharClass[],
  kolanPicks: CharClass[]
): GameState {
  const deck = buildDeck();

  const classLabels: Record<CharClass, string> = {
    scout: "Scout",
    warrior: "Warrior",
    mage: "Mage",
  };

  const characters: Character[] = [
    ...toneriPicks.map((cls, i) =>
      buildCharacter(
        `t${i + 1}`,
        `T-${classLabels[cls]}${toneriPicks.slice(0, i).filter(c => c === cls).length > 0 ? toneriPicks.slice(0, i).filter(c => c === cls).length + 1 : ""}`,
        cls,
        "toneri",
        TONERI_STARTS[i].row,
        TONERI_STARTS[i].col
      )
    ),
    ...kolanPicks.map((cls, i) =>
      buildCharacter(
        `k${i + 1}`,
        `K-${classLabels[cls]}${kolanPicks.slice(0, i).filter(c => c === cls).length > 0 ? kolanPicks.slice(0, i).filter(c => c === cls).length + 1 : ""}`,
        cls,
        "kolan",
        KOLAN_STARTS[i].row,
        KOLAN_STARTS[i].col
      )
    ),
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
  for (const b of state.barriers) {
    impassable.add(`${b.row}-${b.col}`);
  }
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

  const toneriAtTree = tAlive.some(c => c.row === 15 && c.col === 1);
  if (toneriAtTree) return { winner: "toneri", reason: "Team Toneri reached the Dark Dust Tree!" };
  if (kAlive.length === 0) return { winner: "toneri", reason: "All Kolan units eliminated!" };

  const toniDead = state.characters.filter(c => c.team === "toneri" && !c.isAlive).length;
  if (toniDead >= 2) return { winner: "kolan", reason: "Kolan eliminated 2 Toneri units!" };
  if (state.tree.hp <= 0) return { winner: "kolan", reason: "Kolan destroyed the Dark Dust Tree!" };

  return null;
}

// ─── Grimoire Phase ───────────────────────────────────────────────────────────

export function doGrimoirePhase(state: GameState): GameState {
  let deck = [...state.deck];
  const { drawn, remaining } = drawCards(deck, 2);
  deck = remaining;

  if (deck.length < 4) deck = [...deck, ...buildDeck()];

  const teamChars = state.characters.filter(c => c.isAlive && c.team === state.currentTeam);
  const updatedChars = [...state.characters];
  const newLog = [...state.log];
  let cardIdx = 0;

  for (const char of teamChars) {
    if (cardIdx >= drawn.length) break;
    const charIdx = updatedChars.findIndex(c => c.id === char.id);
    const charCopy = { ...updatedChars[charIdx] };
    const inv = [...charCopy.inventory];

    const card = drawn[cardIdx++];
    if (inv.length >= 4) {
      const discarded = inv.shift()!;
      newLog.push(`${charCopy.name} discarded ${discarded.type.toUpperCase()} (inventory full).`);
    }
    inv.push(card);
    charCopy.inventory = inv;
    updatedChars[charIdx] = charCopy;
    newLog.push(`${charCopy.name} drew ${card.type.toUpperCase()} +${card.value}.`);
  }

  return {
    ...state,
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

// ─── Card Phase ───────────────────────────────────────────────────────────────

export function selectCharacterForCards(state: GameState, charId: string): GameState {
  const char = state.characters.find(c => c.id === charId);
  if (!char || char.team !== state.currentTeam || !char.isAlive) return state;
  return { ...state, selectedCharacterId: charId };
}

export function applyCardToCharacter(state: GameState, cardId: string): GameState {
  const char = state.characters.find(c => c.id === state.selectedCharacterId);
  if (!char || char.team !== state.currentTeam) return state;

  const cardIdx = char.inventory.findIndex(c => c.id === cardId);
  if (cardIdx === -1) return state;
  const card = char.inventory[cardIdx];

  const newLog = [...state.log];
  const updatedChars = [...state.characters];
  const charIdx = updatedChars.findIndex(c => c.id === char.id);
  const charCopy = { ...updatedChars[charIdx] };
  const newInv = charCopy.inventory.filter(c => c.id !== cardId);
  const applied = { ...state.appliedCards };
  const isGreymon = isOnGreymonTile(charCopy.row);

  switch (card.type) {
    case "atk":
      charCopy.ap = charCopy.baseAp + card.value + applied.atk;
      applied.atk += card.value;
      newLog.push(`${charCopy.name} applied ATK +${card.value} → AP:${charCopy.ap}`);
      break;
    case "def":
      charCopy.dp = charCopy.baseDp + card.value + applied.def;
      applied.def += card.value;
      newLog.push(`${charCopy.name} applied DEF +${card.value} → DP:${charCopy.dp}`);
      break;
    case "mov":
      charCopy.mp = charCopy.baseMp + card.value + applied.mov;
      applied.mov += card.value;
      newLog.push(`${charCopy.name} applied MOV +${card.value} → MP:${charCopy.mp}`);
      break;
    case "hp": {
      const restore = isGreymon ? 4 : card.value;
      charCopy.hp = Math.min(charCopy.maxHp, charCopy.hp + restore);
      applied.hp += restore;
      newLog.push(`${charCopy.name} restored ${restore} HP → ${charCopy.hp}${isGreymon ? " (Greymon!)" : ""}`);
      break;
    }
  }

  charCopy.inventory = newInv;
  updatedChars[charIdx] = charCopy;

  return {
    ...state,
    characters: updatedChars,
    appliedCards: applied,
    usedMoveCard: state.usedMoveCard || card.type === "mov",
    log: newLog,
  };
}

export function startActionPhase(state: GameState): GameState {
  return {
    ...state,
    phase: { type: "action" },
    selectedActionCharId: null,
    highlightedTiles: [],
    attackTargets: [],
    barrierTargets: [],
    log: [...state.log, `${state.currentTeam === "toneri" ? "🔵 Toneri" : "🔴 Kolan"}: Choose a character to act.`],
  };
}

// ─── Action Phase ─────────────────────────────────────────────────────────────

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

export function showMoveTiles(state: GameState): GameState {
  const char = state.characters.find(c => c.id === state.selectedActionCharId);
  if (!char) return state;
  if (state.usedMoveCard) {
    return { ...state, log: [...state.log, "Cannot move: Move card already used this turn."] };
  }
  const impassable = getImpassableTileSet(state, char.id);
  const occupied = getOccupiedTileSet(state, char.id);
  const reachable = findReachableTiles(char.row, char.col, char.mp, impassable, occupied);
  return { ...state, highlightedTiles: reachable, attackTargets: [], barrierTargets: [] };
}

export function moveCharacter(state: GameState, targetRow: number, targetCol: number): GameState {
  const char = state.characters.find(c => c.id === state.selectedActionCharId);
  if (!char) return state;

  const impassable = getImpassableTileSet(state, char.id);
  const occupied = getOccupiedTileSet(state, char.id);
  const reachable = findReachableTiles(char.row, char.col, char.mp, impassable, occupied);
  if (!reachable.some(t => t.row === targetRow && t.col === targetCol)) return state;

  const updatedChars = [...state.characters];
  const charIdx = updatedChars.findIndex(c => c.id === char.id);
  const charCopy = { ...updatedChars[charIdx], row: targetRow, col: targetCol };

  const newLog = [...state.log];
  newLog.push(`${charCopy.name} → row ${targetRow} ${["L","C","R"][targetCol]}`);

  let finalHp = charCopy.hp;
  if (targetRow === 8) {
    finalHp = Math.max(0, charCopy.hp - 2);
    newLog.push(`⚡ Crusher! ${charCopy.name} loses 2 HP → ${finalHp}`);
  }

  charCopy.hp = finalHp;
  charCopy.tileBuff = isOnGreymonTile(targetRow) ? 2 : 0;
  updatedChars[charIdx] = charCopy;

  if (finalHp <= 0) {
    updatedChars[charIdx] = { ...charCopy, isAlive: false };
    newLog.push(`💀 ${charCopy.name} defeated by Crusher!`);
  }

  const newState = {
    ...state,
    characters: updatedChars,
    highlightedTiles: [],
    attackTargets: [],
    barrierTargets: [],
    log: newLog,
  };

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
  const newLog = [...state.log, `🧊 Ice Behemoth! ${char.name} takes 3 damage → ${newHp} HP`];
  if (newHp <= 0) newLog.push(`💀 ${char.name} defeated by Ice Behemoth!`);
  return { ...state, characters: updatedChars, log: newLog };
}

export function showAttackTargets(state: GameState): GameState {
  const char = state.characters.find(c => c.id === state.selectedActionCharId);
  if (!char) return state;

  const enemyTeam: Team = char.team === "toneri" ? "kolan" : "toneri";
  const enemies = getAliveCharacters(state, enemyTeam).map(e => e.id);
  const enemyBarriers = state.barriers
    .filter(b => {
      const owner = state.characters.find(c => c.id === b.ownerId);
      return owner && owner.team !== char.team;
    })
    .map(b => b.id);

  const treeTarget = char.team === "kolan" && state.tree.hp > 0 ? ["tree"] : [];
  const allies = getAliveCharacters(state, char.team)
    .filter(c => c.id !== char.id)
    .map(c => c.id);

  return {
    ...state,
    attackTargets: [...enemies, ...allies, ...treeTarget],
    barrierTargets: enemyBarriers,
    highlightedTiles: [],
  };
}

function calcDamage(attacker: Character, targetDp: number, distance: number): number {
  const tileBuff = isOnGreymonTile(attacker.row) ? 2 : 0;
  return Math.max(0, attacker.ap + tileBuff - distance - targetDp);
}

export function attackCharacter(state: GameState, targetId: string): GameState {
  const attacker = state.characters.find(c => c.id === state.selectedActionCharId);
  const target = state.characters.find(c => c.id === targetId);
  if (!attacker || !target) return state;

  // Ally attack = give defense
  if (attacker.team === target.team) {
    const updatedChars = [...state.characters];
    const tIdx = updatedChars.findIndex(c => c.id === target.id);
    updatedChars[tIdx] = { ...updatedChars[tIdx], tempDp: updatedChars[tIdx].tempDp + 2 };
    return endTurn({
      ...state,
      characters: updatedChars,
      attackTargets: [],
      barrierTargets: [],
      highlightedTiles: [],
      log: [...state.log, `🛡️ ${attacker.name} bolsters ${target.name} (+2 DP)`],
    });
  }

  const dist = getTileDistance(attacker.row, attacker.col, target.row, target.col);
  const effectiveDp = target.dp + target.tempDp;
  const rawDmg = attacker.ap + (isOnGreymonTile(attacker.row) ? 2 : 0) - dist - effectiveDp;

  if (target.inventory.length > 0 && rawDmg > 0) {
    return {
      ...state,
      pendingReactiveDefense: { attackerId: attacker.id, targetId: target.id, rawDamage: rawDmg },
      attackTargets: [],
      barrierTargets: [],
      highlightedTiles: [],
      log: [...state.log, `⚔️ ${attacker.name} attacks ${target.name}! Potential damage: ${rawDmg}. Reactive defense?`],
    };
  }

  return applyDamageToChar(state, attacker, target, Math.max(0, rawDmg), dist);
}

export function resolveReactiveDefense(state: GameState, useCard: boolean, cardId?: string): GameState {
  const pending = state.pendingReactiveDefense;
  if (!pending) return state;

  const attacker = state.characters.find(c => c.id === pending.attackerId)!;
  const target = state.characters.find(c => c.id === pending.targetId)!;
  const dist = getTileDistance(attacker.row, attacker.col, target.row, target.col);

  let finalDmg = pending.rawDamage;
  const newLog = [...state.log];
  let updatedChars = [...state.characters];
  const tIdx = updatedChars.findIndex(c => c.id === target.id);
  const targetCopy = { ...updatedChars[tIdx] };

  if (useCard && cardId) {
    const card = targetCopy.inventory.find(c => c.id === cardId);
    if (card) {
      targetCopy.inventory = targetCopy.inventory.filter(c => c.id !== cardId);
      finalDmg = Math.max(0, finalDmg - card.value);
      newLog.push(`${target.name} uses ${card.type.toUpperCase()} +${card.value} as reactive defense → damage: ${finalDmg}`);
      updatedChars[tIdx] = targetCopy;
    }
  } else {
    newLog.push(`${target.name} takes the hit.`);
  }

  return applyDamageToChar(
    { ...state, characters: updatedChars, pendingReactiveDefense: null, log: newLog },
    attacker, targetCopy, finalDmg, dist
  );
}

function applyDamageToChar(
  state: GameState, attacker: Character, target: Character, dmg: number, dist: number
): GameState {
  const updatedChars = [...state.characters];
  const tIdx = updatedChars.findIndex(c => c.id === target.id);
  const newHp = Math.max(0, target.hp - dmg);
  updatedChars[tIdx] = { ...target, hp: newHp, isAlive: newHp > 0 };

  const log = [...state.log,
    `⚔️ ${attacker.name} hits ${target.name} for ${dmg} dmg (AP:${attacker.ap}${isOnGreymonTile(attacker.row)?"+2G":""} - dist:${dist} - DP:${target.dp + target.tempDp}) → HP:${newHp}`
  ];
  if (newHp <= 0) log.push(`💀 ${target.name} defeated!`);

  return endTurn({ ...state, characters: updatedChars, attackTargets: [], barrierTargets: [], highlightedTiles: [], log });
}

export function attackTree(state: GameState): GameState {
  const attacker = state.characters.find(c => c.id === state.selectedActionCharId);
  if (!attacker || attacker.team !== "kolan") return state;

  const dist = getTileDistance(attacker.row, attacker.col, state.tree.row, state.tree.col);
  const dmg = Math.max(0, attacker.ap + (isOnGreymonTile(attacker.row) ? 2 : 0) - dist);
  const newHp = Math.max(0, state.tree.hp - dmg);

  const log = [...state.log, `⚔️ ${attacker.name} attacks the Dark Dust Tree for ${dmg}! Tree HP: ${state.tree.hp}→${newHp}`];
  if (newHp <= 0) log.push(`🌲 The Dark Dust Tree has been destroyed!`);

  return endTurn({ ...state, tree: { ...state.tree, hp: newHp }, attackTargets: [], barrierTargets: [], highlightedTiles: [], log });
}

export function attackBarrier(state: GameState, barrierId: string): GameState {
  const attacker = state.characters.find(c => c.id === state.selectedActionCharId);
  const barrier = state.barriers.find(b => b.id === barrierId);
  if (!attacker || !barrier) return state;

  const dist = getTileDistance(attacker.row, attacker.col, barrier.row, barrier.col);
  const dmg = Math.max(0, attacker.ap + (isOnGreymonTile(attacker.row) ? 2 : 0) - dist);
  const newBarrierHp = Math.max(0, barrier.hp - dmg);

  let newBarriers = state.barriers.map(b => b.id === barrierId ? { ...b, hp: newBarrierHp } : b);
  const log = [...state.log, `⚔️ ${attacker.name} attacks barrier for ${dmg}! HP: ${barrier.hp}→${newBarrierHp}`];
  if (newBarrierHp <= 0) {
    newBarriers = newBarriers.filter(b => b.id !== barrierId);
    log.push(`🧱 Barrier destroyed!`);
  }

  return endTurn({ ...state, barriers: newBarriers, attackTargets: [], barrierTargets: [], highlightedTiles: [], log });
}

export function performDefend(state: GameState, placeBarrier: boolean, cardId?: string): GameState {
  const char = state.characters.find(c => c.id === state.selectedActionCharId);
  if (!char) return state;

  const updatedChars = [...state.characters];
  const charIdx = updatedChars.findIndex(c => c.id === char.id);
  const charCopy = { ...updatedChars[charIdx] };
  const log = [...state.log];

  if (placeBarrier && cardId) {
    const tileOccupied = state.barriers.some(b => b.row === char.row && b.col === char.col);
    if (tileOccupied) {
      return { ...state, log: [...log, "Tile already has a barrier."] };
    }
    const card = charCopy.inventory.find(c => c.id === cardId);
    if (!card) return state;

    charCopy.inventory = charCopy.inventory.filter(c => c.id !== cardId);
    updatedChars[charIdx] = charCopy;

    const barrierHp = Math.min(card.value + 1, 4);
    const newBarrier: Barrier = {
      id: `barrier-${Date.now()}`,
      row: char.row,
      col: char.col,
      hp: barrierHp,
      maxHp: barrierHp,
      ownerId: char.id,
    };

    log.push(`🧱 ${char.name} placed Earth Barrier (${barrierHp} HP) at row ${char.row} ${["L","C","R"][char.col]}`);
    return endTurn({ ...state, characters: updatedChars, barriers: [...state.barriers, newBarrier], highlightedTiles: [], attackTargets: [], barrierTargets: [], log });
  } else {
    charCopy.tempDp += 2;
    updatedChars[charIdx] = charCopy;
    log.push(`🛡️ ${char.name} defends! +2 DP this round (total DP: ${charCopy.dp + charCopy.tempDp})`);
    return endTurn({ ...state, characters: updatedChars, highlightedTiles: [], attackTargets: [], barrierTargets: [], log });
  }
}

export function endTurn(state: GameState): GameState {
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

  const updatedChars = state.characters.map(c => {
    if (c.team === state.currentTeam && c.isAlive) {
      return {
        ...c,
        tempDp: 0,
        tileBuff: isOnGreymonTile(c.row) ? 2 : 0,
        ap: c.baseAp,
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
    log: [...state.log, `─── Turn ${state.turn + 1}: ${nextTeam === "toneri" ? "🔵 Team Toneri" : "🔴 Team Kolan"} ───`],
  };
}
