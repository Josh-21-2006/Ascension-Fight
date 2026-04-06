import React, { useState } from "react";

interface LoreScreenProps {
  onContinue: () => void;
}

const LORE_PAGES = [
  {
    title: "The Dark Dust Tree",
    icon: "🌲",
    text: `In the realm of Aethon, at the edge of the Veilwood, stands the Dark Dust Tree — an ancient sentinel whose roots are said to reach the underworld itself.

For centuries it has held the boundary between the living and the forgotten. Its bark whispers prophecy. Its leaves scatter stardust that seals the rift below.

But the tree is dying. And both armies have arrived to decide its fate.`,
  },
  {
    title: "Team Toneri — Guardians",
    icon: "🔵",
    text: `The Guardians of Toneri are sworn protectors of the Dark Dust Tree. They believe it must be reached, fortified, and defended before the rift beneath it tears the world apart.

Led by the warrior-sage Toneri, they advance through the Veilwood knowing that if even one Guardian reaches the Tree, the ancient ritual can begin.

Their code: reach the tree or die holding the line.`,
  },
  {
    title: "Team Kolan — The Reclaimers",
    icon: "🔴",
    text: `The Reclaimers of Kolan believe the Tree has already been corrupted. They march not to protect it — but to burn it to its roots and seal the rift their own way: through destruction.

General Kolan has dispatched three elite units with one command: eliminate Toneri's guardians, or reduce the Dark Dust Tree to ash before they can reach it.

The Tree's survival is their failure.`,
  },
  {
    title: "Anixia — The Witness",
    icon: "🟣",
    text: `Anixia is neither ally nor enemy. She is the Witness — an ancient spirit bound to the Veilwood who has observed every battle fought beneath these darkened skies.

She narrates. She judges. She predicts.

And when you face her in combat, she fights with the cold precision of someone who has watched a thousand battles and learned every mistake you will make.

Will you prove her wrong?`,
  },
];

export function LoreScreen({ onContinue }: LoreScreenProps) {
  const [page, setPage] = useState(0);
  const current = LORE_PAGES[page];
  const isLast = page === LORE_PAGES.length - 1;

  return (
    <div style={{
      height: "100dvh",
      background: "#030310",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "monospace",
      padding: "16px",
      overflow: "hidden",
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{ color: "#7c3aed", fontSize: 22, fontWeight: "bold", letterSpacing: 4 }}>ASCENSION</div>
        <div style={{ color: "#2a2a4a", fontSize: 10, letterSpacing: 2, marginTop: 2 }}>BATTLE OF THE GUARDIAN</div>
      </div>

      {/* Lore card */}
      <div style={{
        background: "linear-gradient(160deg, #080818, #050510)",
        border: "1px solid #1a1a3a",
        borderRadius: 14,
        padding: "28px 32px",
        maxWidth: 520,
        width: "100%",
        boxShadow: "0 0 60px #7c3aed18",
        position: "relative",
      }}>
        {/* Page indicator dots */}
        <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 20 }}>
          {LORE_PAGES.map((_, i) => (
            <div key={i} style={{
              width: 7, height: 7, borderRadius: "50%",
              background: i === page ? "#7c3aed" : "#1a1a3a",
              transition: "background 0.3s",
              cursor: "pointer",
            }} onClick={() => setPage(i)} />
          ))}
        </div>

        {/* Icon */}
        <div style={{ textAlign: "center", fontSize: 36, marginBottom: 12 }}>{current.icon}</div>

        {/* Title */}
        <div style={{
          color: "#a78bfa",
          fontWeight: "bold",
          fontSize: 15,
          letterSpacing: 2,
          textAlign: "center",
          marginBottom: 16,
          textTransform: "uppercase",
        }}>
          {current.title}
        </div>

        {/* Text */}
        <div style={{
          color: "#9ca3af",
          fontSize: 12,
          lineHeight: 1.75,
          textAlign: "center",
          whiteSpace: "pre-line",
        }}>
          {current.text}
        </div>
      </div>

      {/* Navigation */}
      <div style={{ display: "flex", gap: 12, marginTop: 24, alignItems: "center" }}>
        {page > 0 && (
          <button onClick={() => setPage(p => p - 1)} style={{
            background: "none",
            border: "1px solid #1a1a3a",
            borderRadius: 8,
            padding: "8px 20px",
            color: "#6b7280",
            fontSize: 12,
            cursor: "pointer",
            fontFamily: "monospace",
          }}>
            ← Back
          </button>
        )}

        {!isLast ? (
          <button onClick={() => setPage(p => p + 1)} style={{
            background: "linear-gradient(135deg, #4c1d95, #7c3aed)",
            border: "none",
            borderRadius: 8,
            padding: "10px 28px",
            color: "white",
            fontSize: 13,
            cursor: "pointer",
            fontFamily: "monospace",
            fontWeight: "bold",
            letterSpacing: 1,
          }}>
            Next →
          </button>
        ) : (
          <button onClick={onContinue} style={{
            background: "linear-gradient(135deg, #1d4ed8, #7c3aed)",
            border: "none",
            borderRadius: 8,
            padding: "10px 32px",
            color: "white",
            fontSize: 13,
            cursor: "pointer",
            fontFamily: "monospace",
            fontWeight: "bold",
            letterSpacing: 1,
            boxShadow: "0 0 20px #7c3aed40",
          }}>
            ⚔️ Choose Your Team
          </button>
        )}

        {isLast && (
          <button onClick={onContinue} style={{
            background: "none",
            border: "none",
            color: "#374151",
            fontSize: 11,
            cursor: "pointer",
            fontFamily: "monospace",
          }}>
            Skip lore
          </button>
        )}
      </div>
    </div>
  );
}
