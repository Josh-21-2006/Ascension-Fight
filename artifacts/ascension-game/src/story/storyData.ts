// ── Story data for Ascension: Story Mode ──────────────────────────────────

export type Affinity = "None" | "Light" | "Shadow" | "Balanced";
export type Condition = "Normal" | "Drawn" | "Shaken" | "Possessed" | "Awakened";

export interface StoryStats {
  rank: string;
  hp: number;
  maxHp: number;
  mind: number;
  maxMind: number;
  affinity: Affinity;
  condition: Condition;
}

export interface StoryChoice {
  text: string;
  tone: "light" | "shadow";
  nextId: string;
}

export interface StoryScene {
  id: string;
  title: string;
  location: string;
  mapStep: number; // 0-indexed position on the map
  paragraphs: string[]; // shown one by one
  statsAfter?: Partial<StoryStats>;
  choices?: StoryChoice[];
  isEnding?: boolean;
}

export const MAP_LOCATIONS = [
  "Greyholm",
  "Veilwood",
  "Thornmount",
  "Orb Cave",
  "Awakened",
];

export const INITIAL_STATS: StoryStats = {
  rank: "Apprentice",
  hp: 100,
  maxHp: 100,
  mind: 40,
  maxMind: 100,
  affinity: "None",
  condition: "Normal",
};

// Scene registry — keyed by id
export const SCENES: Record<string, StoryScene> = {

  // ── Scene 1: Dawn ─────────────────────────────────────────────────────────
  dawn: {
    id: "dawn",
    title: "Dawn",
    location: "Village of Greyholm",
    mapStep: 0,
    paragraphs: [
      "The village of Greyholm had not changed in twenty years. Its stone walls, its brackish well, its rooftops stained by morning fog — all exactly as they had always been.",
      "Except for the dream.",
      "Aiden sat up before sunrise, chest tight. The dream had returned — an orb of pale light, deep inside a mountain, calling without words. Three nights in a row now.",
      "Elder Maren had warned him not to speak of it. The Veilwood was no place for an apprentice. But the pull did not know the difference between wisdom and caution.",
    ],
    choices: [
      {
        text: "Leave before first light. No explanations.",
        tone: "shadow",
        nextId: "veilwood",
      },
      {
        text: "Find Elder Maren. Ask her what the dream means.",
        tone: "light",
        nextId: "veilwood",
      },
    ],
  },

  // ── Scene 2: Veilwood ─────────────────────────────────────────────────────
  // tone injected at runtime via lastTone
  veilwood: {
    id: "veilwood",
    title: "The Veilwood Path",
    location: "Veilwood — Eastern Edge",
    mapStep: 1,
    paragraphs: [
      "__TONE__",
      "The Veilwood swallowed the path within fifty paces. Ancient trees pressed close, their roots warped into shapes that suggested arms and reaching hands.",
      "Somewhere above, beyond the canopy, the mountain waited. The pull in his chest had not lessened. If anything, walking toward it made it stronger — a quiet certainty, like following a voice you had heard all your life but never named.",
    ],
    statsAfter: { condition: "Drawn" },
    choices: [
      {
        text: "Stay on the visible trail. No shortcuts.",
        tone: "light",
        nextId: "thornmount",
      },
      {
        text: "Cut through the undergrowth. Something pulls you that way.",
        tone: "shadow",
        nextId: "thornmount",
      },
    ],
  },

  // ── Scene 3: Thornmount ───────────────────────────────────────────────────
  thornmount: {
    id: "thornmount",
    title: "Thornmount",
    location: "Thornmount — Lower Slope",
    mapStep: 2,
    paragraphs: [
      "The trees broke at the mountain's base. Thornmount rose in silence, its upper ridge lost in low cloud. A cold wind moved downslope, carrying the faint smell of something mineral and old.",
      "Halfway up the switchback trail, Aiden stopped.",
      "The sensation in his chest was no longer faint. It pulsed — steady, like a second heartbeat — somewhere above him, inside the rock. Around him, the stone bore markings that predated any language he recognised. Something had happened here long before the first keeper ever walked these slopes.",
      "He pressed a palm flat against the carved surface. The rock was warm.",
    ],
    statsAfter: { mind: 55, maxMind: 100 },
    choices: [
      {
        text: "Trace the markings first. Understand before you act.",
        tone: "light",
        nextId: "cave",
      },
      {
        text: "Follow the pulse without hesitation.",
        tone: "shadow",
        nextId: "cave",
      },
    ],
  },

  // ── Scene 4: Orb Cave ─────────────────────────────────────────────────────
  cave: {
    id: "cave",
    title: "The Orb Cave",
    location: "Thornmount — Inner Cave",
    mapStep: 3,
    paragraphs: [
      "The cave entrance was unmarked — a clean fracture in the rock face, barely wide enough for one person. Inside, the air was still and cold, and the walls held their own luminescence: crystal deposits glowing blue-white in the dark.",
      "At the far end of the passage, on a flat shelf of stone, sat the orb.",
      "No larger than a fist. It pulsed with the same rhythm Aiden felt in his chest. Looking at it felt like looking at something that was already looking back.",
      "He crossed the cave floor slowly. The light intensified with each step. Not warmth — not exactly. More like pressure. Like the air itself was paying attention.",
    ],
    statsAfter: { hp: 90, mind: 70 },
    choices: [
      {
        text: "Hold still. Let it come to you.",
        tone: "light",
        nextId: "awakening",
      },
      {
        text: "Reach out and take it.",
        tone: "shadow",
        nextId: "awakening",
      },
    ],
  },

  // ── Scene 5: Awakening ────────────────────────────────────────────────────
  awakening: {
    id: "awakening",
    title: "The Awakening",
    location: "Thornmount — Inner Cave",
    mapStep: 4,
    paragraphs: [
      "Contact.",
      "The light did not explode. It moved through him — a current, deep and clean, like a river finding its bed. For a moment Aiden was aware of everything in the cave at once: the crystal lattice in the walls, the trace minerals in the rock, the full history of the mountain pressing against the outside of his skin.",
      "Then it settled. Quieted. The orb went dark in his hand — spent, or satisfied — and the cave was ordinary again.",
      "But Aiden was not.",
      "Something had been added, or unlocked. He could feel it sitting behind his eyes like a lantern not yet lit. He walked back out into the grey daylight.",
      "The mountain looked the same. The Veilwood looked the same. Greyholm, distant and small, looked the same.",
      "He did not.",
    ],
    statsAfter: {
      rank: "Seeker",
      hp: 100,
      mind: 90,
      condition: "Awakened",
    },
    isEnding: true,
  },
};

// ── Tone paragraphs injected into veilwood scene ──────────────────────────
export const TONE_PARAGRAPHS: Record<string, Record<"light" | "shadow", string>> = {
  veilwood: {
    light:
      "Elder Maren had listened without interrupting. When Aiden finished, she was quiet for a long time. Then she pressed a small carved token into his palm. 'The orb has chosen before,' she said. 'Rarely. And not gently.' She did not stop him from leaving.",
    shadow:
      "No note. No farewell. Aiden slipped through the village gate before the watch changed, the strange token he'd found on his doorstep — left by unknown hands — pressed into his palm.",
  },
};

// Affinity resolved at the end based on choices
export function resolveAffinity(toneHistory: ("light" | "shadow")[]): Affinity {
  const lights = toneHistory.filter(t => t === "light").length;
  const shadows = toneHistory.filter(t => t === "shadow").length;
  if (lights > shadows) return "Light";
  if (shadows > lights) return "Shadow";
  return "Balanced";
}
