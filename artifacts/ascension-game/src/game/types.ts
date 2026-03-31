export type Team = "toneri" | "kolan";
export type CardType = "atk" | "def" | "mov" | "hp";
export type ActionType = "move" | "attack" | "defend";

export interface Card {
  id: string;
  type: CardType;
  value: number;
}

export interface Character {
  id: string;
  name: string;
  team: Team;
  row: number;
  col: number; // 0=left, 1=center, 2=right
  hp: number;
  maxHp: number;
  ap: number;
  dp: number;
  mp: number;
  baseAp: number;
  baseDp: number;
  baseMp: number;
  inventory: Card[];
  isAlive: boolean;
  tempDp: number; // bonus DP from defend action
  tileBuff: number; // from being on blue tile
}

export interface Barrier {
  id: string;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  ownerId: string; // character who placed it
}

export interface DarkDustTree {
  row: number;
  col: number;
  hp: number;
  maxHp: number;
}

export type TileType =
  | "normal"
  | "water"
  | "bridge"
  | "greymon" // blue row 4 and 15
  | "crusher" // yellow row 8
  | "ice_behemoth_sign"; // red signs rows 7,8,11

export interface TileCoord {
  row: number;
  col: number;
}

export interface GamePhase {
  type: "grimoire" | "card" | "action" | "gameover";
}

export interface AppliedCards {
  atk: number;
  def: number;
  mov: number;
  hp: number;
}

export interface GameState {
  turn: number;
  currentTeam: Team;
  phase: GamePhase;
  characters: Character[];
  barriers: Barrier[];
  tree: DarkDustTree;
  deck: Card[];
  drawnCards: Card[];
  selectedCharacterId: string | null;
  selectedActionCharId: string | null;
  appliedCards: AppliedCards;
  usedMoveCard: boolean;
  log: string[];
  winner: Team | null;
  winReason: string | null;
  pendingReactiveDefense: {
    attackerId: string;
    targetId: string;
    rawDamage: number;
  } | null;
  highlightedTiles: TileCoord[];
  attackTargets: string[]; // character ids or "tree" or barrier ids that can be targeted
  barrierTargets: string[];
}
