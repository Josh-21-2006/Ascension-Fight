import React from "react";
import { Character } from "../game/types";
import { getCardLabel, getCardColor } from "../game/cards";

interface DefendModalProps {
  character: Character;
  onPlaceBarrier: (cardId: string) => void;
  onGainDP: () => void;
  onCancel: () => void;
}

export function DefendModal({ character, onPlaceBarrier, onGainDP, onCancel }: DefendModalProps) {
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
          maxWidth: 380,
          width: "90%",
        }}
      >
        <div style={{ color: "#60a5fa", fontWeight: "bold", fontSize: 16, marginBottom: 8, fontFamily: "monospace" }}>
          🛡️ DEFEND ACTION
        </div>
        <div style={{ color: "#d1d5db", marginBottom: 16, fontFamily: "monospace", fontSize: 13 }}>
          <strong style={{ color: "#93c5fd" }}>{character.name}</strong> defends. Choose:
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ color: "#9ca3af", fontSize: 11, marginBottom: 8, fontFamily: "monospace" }}>
            PLACE EARTH BARRIER (discard a card — barrier HP = card value + 1):
          </div>
          {character.inventory.length > 0 ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {character.inventory.map(card => (
                <button
                  key={card.id}
                  onClick={() => onPlaceBarrier(card.id)}
                  style={{
                    background: getCardColor(card.type) + "33",
                    border: `1px solid ${getCardColor(card.type)}`,
                    borderRadius: 6,
                    padding: "6px 10px",
                    color: getCardColor(card.type),
                    fontSize: 12,
                    fontFamily: "monospace",
                    cursor: "pointer",
                  }}
                >
                  {getCardLabel(card)} → {card.value + 1}HP barrier
                </button>
              ))}
            </div>
          ) : (
            <div style={{ color: "#4b5563", fontSize: 12, fontFamily: "monospace" }}>
              No cards available for barrier.
            </div>
          )}
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ color: "#9ca3af", fontSize: 11, marginBottom: 8, fontFamily: "monospace" }}>
            OR SKIP — gain +2 DP this round:
          </div>
          <button
            onClick={onGainDP}
            style={{
              background: "#1e3a5f",
              border: "1px solid #3b82f6",
              borderRadius: 6,
              padding: "8px 16px",
              color: "#93c5fd",
              fontSize: 13,
              fontFamily: "monospace",
              cursor: "pointer",
              width: "100%",
            }}
          >
            Gain +2 DP
          </button>
        </div>

        <button
          onClick={onCancel}
          style={{
            background: "#111",
            border: "1px solid #374151",
            borderRadius: 6,
            padding: "6px 16px",
            color: "#6b7280",
            fontSize: 12,
            fontFamily: "monospace",
            cursor: "pointer",
            width: "100%",
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
