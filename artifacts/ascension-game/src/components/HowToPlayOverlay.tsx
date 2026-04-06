import React, { useState } from "react";

interface Props {
  onClose: () => void;
}

const SECTIONS = [
  {
    title: "Win Conditions",
    icon: "🏆",
    color: "#a78bfa",
    items: [
      { label: "Team Toneri wins by:", detail: "Getting any unit to Row 15 Center (the Dark Dust Tree) — OR eliminating all Kolan units." },
      { label: "Team Kolan wins by:", detail: "Eliminating 2 Toneri units — OR destroying the Dark Dust Tree (reduce its HP to 0)." },
    ],
  },
  {
    title: "Turn Phases",
    icon: "🔄",
    color: "#f59e0b",
    items: [
      { label: "1. Grimoire", detail: "Draw 3 cards from the deck. Each alive character receives one. Cards boost AP, DP, MP, or restore HP." },
      { label: "2. Cards", detail: "Select a character and apply cards to boost them. ATK cards raise AP, DEF raises DP, MOV raises MP, HP heals. Use cards before acting." },
      { label: "3. Action", detail: "Select one character to act. Choose Move (relocate within MP range), Attack (target an enemy, barrier, or tree), or Defend (gain +2 DP or place an Earth Barrier)." },
    ],
  },
  {
    title: "Character Classes",
    icon: "⚔️",
    color: "#60a5fa",
    items: [
      { label: "🏹 Scout", detail: "Fast and mobile (MP:3). Low HP but excellent for flanking. Perfect for racing to the tree on Toneri, or harassing on Kolan." },
      { label: "⚔️ Warrior", detail: "Balanced tank (HP:8, AP:4, DP:3). Good all-rounder. Steady advance or hold-and-attack." },
      { label: "🔮 Mage", detail: "High attack power (AP:6) but fragile. Keep back, buff with ATK cards, and punish enemies from range. Distance reduces damage dealt." },
    ],
  },
  {
    title: "Combat Mechanics",
    icon: "💥",
    color: "#ef4444",
    items: [
      { label: "Damage formula:", detail: "Damage = AP + Tile Bonus − Distance − Enemy DP. If damage > 0 and defender has cards, they may react with a DEF card." },
      { label: "Reactive Defense:", detail: "When attacked with potential damage, the defender can spend a DEF card to reduce it. Decide fast — the AI auto-spends." },
      { label: "Ally Bolster:", detail: "Attacking your own teammate gives them +2 DP until end of turn. Use this to shield a weak unit." },
    ],
  },
  {
    title: "Special Tiles",
    icon: "🗺️",
    color: "#22c55e",
    items: [
      { label: "🌟 Greymon Tile (rows 4 & 15):", detail: "+2 AP on attacks from this tile, and HP cards heal 4 instead of the card value. Seize these positions." },
      { label: "⚡ Crusher Tile (row 8, center):", detail: "Entering this tile deals 2 damage instantly. Avoid it or ensure you have HP to spare before crossing." },
      { label: "🧊 Ice Behemoth Zone (rows 6–7, edge):", detail: "Moving adjacent to the Ice Behemoth deals 3 cold damage. Route around it or rush past before it reacts." },
      { label: "🧱 Earth Barriers:", detail: "Cost 1 DEF card to erect. Block movement and absorb hits. Toneri uses these to slow Kolan; Kolan to wall off Toneri." },
    ],
  },
  {
    title: "Tips & Strategies",
    icon: "💡",
    color: "#fbbf24",
    items: [
      { label: "Toneri rush:", detail: "Pick 2 Scouts + 1 Warrior. Apply MOV cards first, charge down the flank. Reach Row 15 before Kolan can react." },
      { label: "Kolan attrition:", detail: "Pick 2 Warriors + 1 Mage. Advance steadily. Use DEF cards as barriers to funnel Toneri into your Mage's kill zone." },
      { label: "Card economy:", detail: "Always apply cards before acting. Even a +1 MOV card matters. Don't skip the card phase." },
      { label: "Distance matters:", detail: "Mages deal less damage from far away. Get them into rows 5–8 to hit hard. Scouts can harass from range cheaply." },
      { label: "Watch the Tree:", detail: "If Toneri is at row 12+, Kolan should switch to tree attacks immediately to race the clock." },
    ],
  },
];

export function HowToPlayOverlay({ onClose }: Props) {
  const [section, setSection] = useState(0);
  const current = SECTIONS[section];

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(0,0,0,0.88)",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "monospace",
      padding: 16,
    }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: "#080818",
        border: "1px solid #1a1a3a",
        borderRadius: 14,
        width: "100%",
        maxWidth: 620,
        maxHeight: "90dvh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        boxShadow: "0 0 60px #7c3aed22",
      }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 18px", borderBottom: "1px solid #1a1a3a", flexShrink: 0 }}>
          <div>
            <div style={{ color: "#7c3aed", fontWeight: "bold", fontSize: 15, letterSpacing: 2 }}>HOW TO PLAY</div>
            <div style={{ color: "#4b5563", fontSize: 10 }}>Ascension: Battle of the Guardian</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "1px solid #1f2937", borderRadius: 6, color: "#6b7280", cursor: "pointer", fontSize: 12, padding: "4px 10px", fontFamily: "monospace" }}>
            ✕ Close
          </button>
        </div>

        {/* Tab bar */}
        <div style={{ display: "flex", borderBottom: "1px solid #1a1a3a", overflowX: "auto", flexShrink: 0 }}>
          {SECTIONS.map((s, i) => (
            <button key={i} onClick={() => setSection(i)} style={{
              background: i === section ? s.color + "18" : "none",
              border: "none",
              borderBottom: `2px solid ${i === section ? s.color : "transparent"}`,
              padding: "7px 12px",
              color: i === section ? s.color : "#374151",
              fontSize: 11,
              cursor: "pointer",
              fontFamily: "monospace",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}>
              {s.icon} {s.title}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px" }}>
          <div style={{ color: current.color, fontWeight: "bold", fontSize: 13, letterSpacing: 1, marginBottom: 14 }}>
            {current.icon} {current.title}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {current.items.map((item, i) => (
              <div key={i} style={{ background: current.color + "0c", border: `1px solid ${current.color}28`, borderRadius: 8, padding: "10px 14px" }}>
                <div style={{ color: current.color, fontSize: 11, fontWeight: "bold", marginBottom: 4 }}>{item.label}</div>
                <div style={{ color: "#9ca3af", fontSize: 11, lineHeight: 1.65 }}>{item.detail}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer nav */}
        <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 18px", borderTop: "1px solid #1a1a3a", flexShrink: 0 }}>
          <button onClick={() => setSection(s => Math.max(0, s - 1))} disabled={section === 0} style={{
            background: "none", border: "1px solid #1f2937", borderRadius: 6,
            padding: "5px 14px", color: section === 0 ? "#1f2937" : "#6b7280",
            cursor: section === 0 ? "not-allowed" : "pointer", fontSize: 11, fontFamily: "monospace",
          }}>← Prev</button>
          <span style={{ color: "#374151", fontSize: 10, alignSelf: "center" }}>{section + 1} / {SECTIONS.length}</span>
          {section < SECTIONS.length - 1 ? (
            <button onClick={() => setSection(s => s + 1)} style={{
              background: "linear-gradient(135deg, #4c1d95, #7c3aed)", border: "none",
              borderRadius: 6, padding: "5px 14px", color: "white",
              cursor: "pointer", fontSize: 11, fontFamily: "monospace",
            }}>Next →</button>
          ) : (
            <button onClick={onClose} style={{
              background: "linear-gradient(135deg, #1d4ed8, #7c3aed)", border: "none",
              borderRadius: 6, padding: "5px 14px", color: "white",
              cursor: "pointer", fontSize: 11, fontFamily: "monospace", fontWeight: "bold",
            }}>⚔️ Play!</button>
          )}
        </div>
      </div>
    </div>
  );
}
