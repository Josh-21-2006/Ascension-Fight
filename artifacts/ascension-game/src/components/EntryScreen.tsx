import React, { useState } from "react";

interface EntryScreenProps {
  onBoardGame: () => void;
  onStoryMode: () => void;
}

export function EntryScreen({ onBoardGame, onStoryMode }: EntryScreenProps) {
  const [hoverBoard, setHoverBoard] = useState(false);
  const [hoverStory, setHoverStory] = useState(false);

  return (
    <div style={{
      minHeight: "100dvh", background: "#020208",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      fontFamily: "monospace", overflow: "hidden",
      position: "relative",
    }}>

      {/* Ambient glow */}
      <div style={{
        position: "absolute", width: 340, height: 340,
        borderRadius: "50%", background: "#7c3aed08",
        filter: "blur(80px)", top: "25%", left: "50%", transform: "translateX(-50%)",
        pointerEvents: "none",
      }} />

      {/* Title block */}
      <div style={{ textAlign: "center", marginBottom: 48, zIndex: 1 }}>
        <div style={{ color: "#7c3aed", fontSize: 32, fontWeight: "bold", letterSpacing: 6, marginBottom: 6 }}>
          ASCENSION
        </div>
        <div style={{ color: "#2a2a5a", fontSize: 11, letterSpacing: 4, marginBottom: 18 }}>
          BATTLE OF THE GUARDIAN
        </div>
        <div style={{
          color: "#4b5563", fontSize: 12, maxWidth: 340, lineHeight: 1.8,
          fontFamily: "Georgia, serif", fontStyle: "italic", textAlign: "center",
        }}>
          Two armies. One ancient tree. A story that begins long before the battle.
        </div>
      </div>

      {/* Mode cards */}
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", zIndex: 1 }}>

        {/* Story Mode */}
        <button
          onClick={onStoryMode}
          onMouseEnter={() => setHoverStory(true)}
          onMouseLeave={() => setHoverStory(false)}
          style={{
            background: hoverStory ? "#0c0520" : "#070512",
            border: `1px solid ${hoverStory ? "#7c3aed" : "#2e1065"}`,
            borderRadius: 12, padding: "22px 28px", cursor: "pointer",
            width: 220, textAlign: "left",
            boxShadow: hoverStory ? "0 0 28px #7c3aed22, inset 0 0 18px #7c3aed08" : "none",
            transition: "all 0.25s",
          }}
        >
          <div style={{ color: "#a78bfa", fontSize: 11, letterSpacing: 2, marginBottom: 8 }}>STORY MODE</div>
          <div style={{ color: hoverStory ? "#e5e7eb" : "#9ca3af", fontSize: 14, fontFamily: "Georgia, serif", lineHeight: 1.6, marginBottom: 12 }}>
            Follow Kolan Inniki — orphan, cleanup boy, vessel of the Guardian. A cinematic novel adventure.
          </div>
          <div style={{
            color: "#7c3aed", fontSize: 11, display: "flex", alignItems: "center", gap: 5,
            opacity: hoverStory ? 1 : 0.5, transition: "opacity 0.2s",
          }}>
            <span>Begin Chapter 1</span>
            <span>→</span>
          </div>
        </button>

        {/* Board Game */}
        <button
          onClick={onBoardGame}
          onMouseEnter={() => setHoverBoard(true)}
          onMouseLeave={() => setHoverBoard(false)}
          style={{
            background: hoverBoard ? "#0a0f20" : "#060810",
            border: `1px solid ${hoverBoard ? "#3b82f6" : "#1e3a8a"}`,
            borderRadius: 12, padding: "22px 28px", cursor: "pointer",
            width: 220, textAlign: "left",
            boxShadow: hoverBoard ? "0 0 28px #3b82f622, inset 0 0 18px #3b82f608" : "none",
            transition: "all 0.25s",
          }}
        >
          <div style={{ color: "#60a5fa", fontSize: 11, letterSpacing: 2, marginBottom: 8 }}>BOARD GAME</div>
          <div style={{ color: hoverBoard ? "#e5e7eb" : "#9ca3af", fontSize: 14, fontFamily: "Georgia, serif", lineHeight: 1.6, marginBottom: 12 }}>
            Tactical turn-based battle across the diamond grid. VS Anixia AI or a friend.
          </div>
          <div style={{
            color: "#3b82f6", fontSize: 11, display: "flex", alignItems: "center", gap: 5,
            opacity: hoverBoard ? 1 : 0.5, transition: "opacity 0.2s",
          }}>
            <span>Select your team</span>
            <span>→</span>
          </div>
        </button>
      </div>

      {/* Footer hint */}
      <div style={{
        position: "absolute", bottom: 18, color: "#1a1a3a",
        fontSize: 9, letterSpacing: 1, fontFamily: "monospace",
      }}>
        ASCENSION v2.0 · PWA · Offline Capable
      </div>

      <style>{`
        @keyframes fadeIn { 0%{opacity:0;transform:translateY(12px)} 100%{opacity:1;transform:none} }
      `}</style>
    </div>
  );
}
