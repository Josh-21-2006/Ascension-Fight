import React from "react";
import { Character } from "../game/types";
import { getCardLabel, getCardColor } from "../game/cards";

interface ReactiveDefenseModalProps {
  target: Character;
  rawDamage: number;
  onDecide: (useCard: boolean, cardId?: string) => void;
}

export function ReactiveDefenseModal({ target, rawDamage, onDecide }: ReactiveDefenseModalProps) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.85)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          background: "#0f172a",
          border: "2px solid #3b82f6",
          borderRadius: 12,
          padding: 24,
          maxWidth: 360,
          width: "90%",
        }}
      >
        <div style={{ color: "#f87171", fontWeight: "bold", fontSize: 16, marginBottom: 8, fontFamily: "monospace" }}>
          ⚔️ INCOMING ATTACK!
        </div>
        <div style={{ color: "#d1d5db", marginBottom: 16, fontFamily: "monospace", fontSize: 13 }}>
          <strong style={{ color: "#fbbf24" }}>{target.name}</strong> is about to take{" "}
          <strong style={{ color: "#ef4444" }}>{rawDamage}</strong> damage.
        </div>
        <div style={{ color: "#9ca3af", marginBottom: 16, fontSize: 12, fontFamily: "monospace" }}>
          Discard a card to add its value to your DP for this hit?
        </div>

        {target.inventory.length > 0 ? (
          <>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              {target.inventory.map(card => (
                <button
                  key={card.id}
                  onClick={() => onDecide(true, card.id)}
                  style={{
                    background: getCardColor(card.type) + "33",
                    border: `1px solid ${getCardColor(card.type)}`,
                    borderRadius: 6,
                    padding: "6px 12px",
                    color: getCardColor(card.type),
                    fontSize: 13,
                    fontFamily: "monospace",
                    cursor: "pointer",
                    transition: "background 0.1s",
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLButtonElement).style.background = getCardColor(card.type) + "55";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLButtonElement).style.background = getCardColor(card.type) + "33";
                  }}
                >
                  Use {getCardLabel(card)}
                </button>
              ))}
            </div>
            <button
              onClick={() => onDecide(false)}
              style={{
                background: "#1f2937",
                border: "1px solid #374151",
                borderRadius: 6,
                padding: "8px 16px",
                color: "#9ca3af",
                fontSize: 13,
                fontFamily: "monospace",
                cursor: "pointer",
                width: "100%",
              }}
            >
              No — Take the hit
            </button>
          </>
        ) : (
          <button
            onClick={() => onDecide(false)}
            style={{
              background: "#1f2937",
              border: "1px solid #374151",
              borderRadius: 6,
              padding: "8px 16px",
              color: "#9ca3af",
              fontSize: 13,
              fontFamily: "monospace",
              cursor: "pointer",
              width: "100%",
            }}
          >
            No cards — Take the hit
          </button>
        )}
      </div>
    </div>
  );
}
