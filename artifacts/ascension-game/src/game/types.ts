export type Team = "toneri" | "kolan";
export type GameMode = "vs-player" | "vs-ai";
export type CardType = "atk" | "def" | "mov" | "hp";
export type ActionType = "move" | "attack" | "defend";
export type CharClass = "scout" | "warrior" | "mage";

export interface ClassDef {
  name: string;
  icon: string;
  description: string;
  hp: number;
  ap: number;
  dp: number;
  mp: number;
  flavor: string;
}

export const CLASS_DEFS: Record<CharClass, ClassDef> = {
  scout: {
    name: "Scout",
    icon: "🏹",
    description: "Fast & agile",
    hp: 10,
    ap: 3,
    dp: 1,
    mp: 5,
    flavor: "Moves fast, strikes from range. Glass cannon in open terrain.",
  },
  warrior: {
    name: "Warrior",
    icon: "⚔️",
    description: "Tank & bruiser",
    hp: 16,
    ap: 5,
    dp: 3,
    mp: 3,
    flavor: "Tough frontline fighter. Endures punishment and dishes it out.",
  },
  mage: {
    name: "Mage",
    icon: "🔮",
    description: "High damage sorcerer",
    hp: 10,
    ap: 7,
    dp: 1,
    mp: 3,
    flavor: "Devastating attack power but fragile. Keep behind barriers.",
  },
};

export interface Card {
  id: string;
  type: CardType;
  value: number;
}

export interface Character {
  id: string;
  name: string;
  charClass: CharClass;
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
  tempDp: number;
  tileBuff: number;
}

export interface Barrier {
  id: string;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  ownerId: string;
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
  | "greymon"
  | "crusher"
  | "ice_behemoth_sign";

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
  attackTargets: string[];
  barrierTargets: string[];
}

// ─── Team Selection ───────────────────────────────────────────────────────────
export interface TeamSelection {
  team: Team;
  picks: CharClass[]; // exactly 3
}
