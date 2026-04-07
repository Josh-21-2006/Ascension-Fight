// ── Ascension: Rise of the Guardian — Story Mode Data ─────────────────────
// Story follows Kolan Inniki, Chapter 1-4 faithful to the source novel.

export type Affinity = "None" | "Light" | "Dark" | "Both";
export type Condition = "Normal" | "Curious" | "Bonded" | "Wanted" | "Levelled Up";

export interface StoryStats {
  name: string;
  rank: string;
  tier: string;
  hp: number;
  maxHp: number;
  mind: number;
  maxMind: number;
  atk: number;
  affinity: Affinity;
  condition: Condition;
  familiar: string;
  weapons: string[];
}

export interface StoryChoice {
  text: string;
  tone: "light" | "shadow";
  nextId: string;
}

export interface StoryScene {
  id: string;
  chapter: string;
  title: string;
  location: string;
  mapStep: number;
  paragraphs: string[];
  statsAfter?: Partial<StoryStats>;
  choices?: StoryChoice[];
  isEnding?: boolean;
}

export const MAP_LOCATIONS = [
  "Aiden Academy",
  "Cone Mountain",
  "The Cave",
  "Gordon",
  "The Heist",
];

export const INITIAL_STATS: StoryStats = {
  name: "Kolan Inniki",
  rank: "Rank 20",
  tier: "Base Tier",
  hp: 5,
  maxHp: 100,
  mind: 15,
  maxMind: 100,
  atk: 5,
  affinity: "None",
  condition: "Normal",
  familiar: "None",
  weapons: [],
};

export const SCENES: Record<string, StoryScene> = {

  // ── Scene 1: The Library Bell ──────────────────────────────────────────────
  library: {
    id: "library",
    chapter: "Chapter 1",
    title: "The Library Bell",
    location: "Aiden Academy, Gordon",
    mapStep: 0,
    paragraphs: [
      "He was hunched over his book when the bell rang. He hated that sound.",
      "To the students of Aiden Academy it was a signal of freedom. To Kolan Inniki, it was a death knell — the call to begin the gruelling cleanup of the training grounds.",
      "He tucked the book back onto its shelf, straightened the name tag that read Kolan Inniki, offered a polite bow to the librarian, and sprinted toward the pits.",
      "The grounds were a graveyard of ambition. Shards of broken potions, singed training dummies, stray arrows. He moved through it carefully, knowing the theory of every spell he cleaned up — yet he was the one with the mop.",
      "Magic was produced by an energy called essence. A year ago, his foster father had brought a white testing orb to the orphanage. One by one, the children placed their hands on it. Some were sent to the Temple. Others wept.",
      "When it was Kolan's turn, the orb turned black. Not a flicker — a void. A swirling darkness that made his foster parents step back with expressions he never forgot. Fear. Disgust.",
      "Two weeks locked in a cellar, fed once a day. When they dragged him out and found him alive, they looked disappointed. They gave him two rules before throwing him out: always wear gloves. Never visit a Temple. Tell no one you can't use magic — or you will be executed.",
      "Now he lived in a self-made treehouse on Cone Mountain and cleaned training grounds for a living. The silver lining: access to the academy's library. He didn't know how he'd learned to read, but he was grateful for it.",
    ],
    statsAfter: { condition: "Curious" },
    choices: [
      {
        text: "Finish the shift quietly and head to Cone Mountain to meet Nykon.",
        tone: "light",
        nextId: "mountain",
      },
      {
        text: "Grab a few extra books before leaving — knowledge is the only weapon you have.",
        tone: "shadow",
        nextId: "mountain",
      },
    ],
  },

  // ── Scene 2: Cone Mountain ─────────────────────────────────────────────────
  mountain: {
    id: "mountain",
    chapter: "Chapter 1",
    title: "Cone Mountain",
    location: "Cone Mountain, border of Gordon and Aincrad",
    mapStep: 1,
    paragraphs: [
      "He hitched a ride on a passing merchant chariot toward Cone Mountain, watching the last rays of the sun sink below the cloud line.",
      "Kolan and Nykon had been friends since they were toddlers. An odd pair — one human with no magic, one elf — but childhood mischief made things smooth between them. Until a decade ago, when the war changed everything.",
      "The kingdoms of the Continent had fought over the Guardian's orb. The human kingdom of Gordon fired lasers miles across the field. The Guardian was shattered — not killed, the stories said, but broken into pieces across the world. Nykon's family had been on the wrong side of that history.",
      "Kolan waited at the mountain's peak. The watchtower light flickered on in the distance. Nykon had still not arrived.",
      "Then — from deep in the forest below.",
      "\"Kolan! Over here! Help!\"",
      "Nykon had never called from the forest before. That meant trouble. Kolan went down the mountain fast.",
    ],
    choices: [
      {
        text: "Run straight toward Nykon's voice without hesitation.",
        tone: "shadow",
        nextId: "cave",
      },
      {
        text: "Move carefully — the forest between Gordon and Aincrad is wild territory.",
        tone: "light",
        nextId: "cave",
      },
    ],
  },

  // ── Scene 3: The Cave ──────────────────────────────────────────────────────
  cave: {
    id: "cave",
    chapter: "Chapter 1 — 2",
    title: "The Cave",
    location: "Forest Cave, Outskirts of Gordon",
    mapStep: 2,
    paragraphs: [
      "\"Tch. Three days wasted to sleep. Humans have always been fragile vessels.\"",
      "Kolan woke with a start. He was not in his treehouse. He was on a cave floor.",
      "He touched his stomach — it felt hot. He ran outside. Nothing he recognised. No path. No landmark.",
      "\"You're on the outskirts of Gordon. In the forest of Cone Mountain.\"",
      "The voice came from inside his head.",
      "He pinched himself. He was sure it was magic — and every magic had a caster. \"Whoever you are, show yourself. I demand you release your mind spell.\"",
      "\"I am the Guardian, head of the Fellowship. And you, my dear, have become my vessel.\"",
      "Inside the cave: an altar. Fifty-two horned rabbits, dead, drained of blood. Dark magic. He looked at his palm — an incision. A dark essence triangle.",
      "\"The orb was too strong for someone who had not begun levelling,\" the Guardian said. \"You would have died. So I used Dark Magic.\"",
      "Dark magic was hated across the Continent. Its users were hunted and publicly hanged. Kolan didn't know whether to cry or scream. He simply ate the wild grapes he found, and decided: as long as he was alive, there was still hope.",
      "The Guardian stretched forth his arm and a character sheet appeared, glowing in the dark of the cave.",
      "BASE TIER · RANK 20 · INNIKI · Basic Human (+10 Mind) · ATK 5 · HP 5 · MIND 15 · Elemental Prospect: LIGHT MAGIC / DARK MAGIC · Familiar: None",
      "\"Rank 20,\" Kolan said. \"I am at the very bottom.\"",
      "\"You want to magically end up an Apex Mage? It's not happening.\" The Guardian paused. \"I thought you were hungry.\"",
    ],
    statsAfter: {
      affinity: "Both",
      condition: "Bonded",
      hp: 5,
      mind: 15,
      atk: 5,
    },
    choices: [
      {
        text: "\"Fine. What do you want me to do?\"",
        tone: "light",
        nextId: "training",
      },
      {
        text: "\"What if I refuse?\"",
        tone: "shadow",
        nextId: "training",
      },
    ],
  },

  // ── Scene 4: Two Weeks ─────────────────────────────────────────────────────
  training: {
    id: "training",
    chapter: "Chapter 1 — 2",
    title: "Two Weeks",
    location: "Forest of Cone Mountain",
    mapStep: 2,
    paragraphs: [
      "Kolan trained without mercy.",
      "At dawn he hung from thick branches until his arms trembled, then dragged himself up again. He climbed towering trees. He sprinted between trunks, leaped over fallen logs, crawled through roots and thorns until his lungs burned. He carried heavy stones across his shoulders. When his legs could barely hold him, he ran uphill. At night he struck tree trunks until the pain faded into numbness.",
      "\"The orb is completely Arcane magic,\" the Guardian explained, \"but I used dark magic initiation because only darkness can reduce the orb's intensity — and increase your chance of surviving while it settles into you. Right now the orb is too strong for your body. You need to be stronger or you will die.\"",
      "Two weeks later, Kolan had also bonded with something unexpected.",
      "A rhinoceros.",
      "The Guardian had spotted it first. \"Bond with this beast. Rhino Mane will enhance your defense stats.\" It took grapes, dark essence, and a great deal of Kolan's patience — but a dark triangle appeared on the rhinoceros's hide, and the bond was made.",
      "Then an arrow sped past him. Guards — hunting the rhino. A girl on a floating broomstick descended: Princess Cynthia of the Elven Kingdom of Aincrad. Her gruff guardian Baily still had Kolan by the collar.",
      "\"We spent hours looking for that animal,\" Baily growled. \"May I just kill him?\"",
      "\"That's extreme,\" Cynthia said. She looked at Kolan: \"How long have you been out here?\"",
      "\"This is my seventeenth day,\" he said faintly.",
      "Baily handed him a bread loaf without another word. Kolan stared at it for a moment — then snatched it with both hands.",
    ],
    statsAfter: {
      hp: 40,
      atk: 15,
      mind: 20,
      rank: "Rank 20",
      familiar: "Rhinoceros",
    },
    choices: [
      {
        text: "Accept Cynthia's offer to travel with them toward Gordon.",
        tone: "light",
        nextId: "gordon",
      },
      {
        text: "\"I'm so tired I can't walk — unless there's another bread loaf.\"",
        tone: "shadow",
        nextId: "gordon",
      },
    ],
  },

  // ── Scene 5: Gordon ────────────────────────────────────────────────────────
  gordon: {
    id: "gordon",
    chapter: "Chapter 3",
    title: "Gordon",
    location: "Gordon, the Human Kingdom",
    mapStep: 3,
    paragraphs: [
      "He fell asleep in the elven carriage and did not wake until dawn.",
      "Outside the window: Gordon. Its metallic skyline cut through morning mist. Coal smoke. The smell of invention.",
      "He had spent most of the ride talking — too much, as it turned out. When he mentioned that energy couldn't be created or destroyed, Baily gave him an evil grin: \"You're going to die.\"",
      "Cynthia waved off Baily's broomstick and offered Kolan a look that said: you talk too much and you know it.",
      "The carriage stopped at Aiden Academy. Kolan felt the Guardian take over his body mid-sentence to say he'd stop here. He argued about it for a full minute afterward.",
      "\"Guardian, I never gave you the right to use my body.\"",
      "\"If you want me to stop — grow stronger.\"",
      "Cynthia waved goodbye. Baily threw him out of the carriage.",
      "\"You can have your body back,\" the Guardian said. \"It has been a long time since I felt pain.\"",
      "\"Hey — that's not fair, my knees hurt.\"",
      "\"It's your body. Face it.\"",
      "\"Why'd you bring me here, anyway?\"",
      "The Guardian chuckled. \"Because you're going to rob the Academy.\"",
    ],
    statsAfter: { condition: "Wanted" },
    choices: [
      {
        text: "\"I'll never do that.\"",
        tone: "light",
        nextId: "heist",
      },
      {
        text: "\"You ain't giving me a choice, are you.\"",
        tone: "shadow",
        nextId: "heist",
      },
    ],
  },

  // ── Scene 6: The Heist ─────────────────────────────────────────────────────
  heist: {
    id: "heist",
    chapter: "Chapter 3",
    title: "The Heist",
    location: "Aiden Academy Museum, Gordon",
    mapStep: 4,
    paragraphs: [
      "The Guardian guided him to the museum on the second floor — past the elevator, past security, blending into the crowd in a stolen oversized hoodie.",
      "\"Your targets,\" the Guardian said. \"The Violet Crossbow. Twin Fury — the conjoined axes. The Sectioned Sickle. And Nightingale's Black Sword.\"",
      "\"You want to kill me. Those are all S-Rated legendary weapons. If you trigger a sensor, all of Gordon's technology will fry you.\"",
      "\"Relax. I'm the one doing the stealing.\"",
      "The Guardian cut the electricity. Darkness fell across the museum. A magic barrier shattered. Kolan counted three vents firing wind bolts — and a laser passage. The laser made the Guardian tense. Kolan understood why.",
      "\"Light Magic: Light Mirror.\"",
      "The beams bounced off harmlessly. The Guardian moved at the speed of light. S-Rated alarms screamed. A countdown started: 10... 9... 8...",
      "The weapons vanished into the Guardian's pocket dimension. Kolan ran. The metal doors were closing. He had seconds.",
      "\"Don't run — fall.\"",
      "He jumped. Down the entire staircase to the ground floor. In the last moment before impact, the Guardian took over and levitated.",
      "They walked out through the front door. The Guardian reversed the electricity. The guards clawed at their eyes — temporarily blinded by a flash of Light Magic. Kolan felt guilty about that for the entire walk to the chariot.",
      "As they left Aiden, Kolan held back a tear. He wasn't coming back anytime soon.",
      "In the forest, after putting distance between themselves and Gordon, the weapons reappeared on the ground. The Guardian showed Kolan his updated character sheet.",
      "BASE TIER · RANK 16 · ATK 15 · HP 40 · MIND 20 · Familiar: Rhinoceros (Inactive)",
      "\"That's a huge HP jump.\"  \"It's because of the Rhinoceros's passive defense buff.\"  \"Still — how'd I level so quickly?\"  \"Levelling comes from risky, near-death experiences. Stealing from Aiden was probably the catalyst. Don't get used to it.\"",
      "Only two weapons could bond with Kolan's dual essence — Light and Dark. The sickle was Grim the Reaper's and Kolan wanted nothing to do with it. He chose Nightingale's Black Sword and Twin Fury.",
      "He trained with the sword until the Guardian forcibly reversed his essence flow to make him stop. He didn't bother eating when he returned to the inn. He sank into the bed and was gone.",
    ],
    statsAfter: {
      rank: "Rank 16",
      hp: 40,
      atk: 15,
      mind: 20,
      condition: "Levelled Up",
      weapons: ["Nightingale's Black Sword", "Twin Fury"],
    },
    isEnding: true,
  },
};

export function resolveAffinity(tones: ("light" | "shadow")[]): Affinity {
  const l = tones.filter(t => t === "light").length;
  const s = tones.filter(t => t === "shadow").length;
  if (l > s) return "Light";
  if (s > l) return "Dark";
  return "Both";
}
