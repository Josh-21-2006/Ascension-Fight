import React, { useEffect, useRef } from "react";

interface GameLogProps {
  log: string[];
}

export function GameLog({ log }: GameLogProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [log]);

  const getLogColor = (entry: string): string => {
    if (entry.includes("⚔️")) return "#fbbf24";
    if (entry.includes("💀")) return "#ef4444";
    if (entry.includes("🏆")) return "#a78bfa";
    if (entry.includes("🧱")) return "#d97706";
    if (entry.includes("⚡")) return "#eab308";
    if (entry.includes("🧊")) return "#60a5fa";
    if (entry.includes("🛡️")) return "#3b82f6";
    if (entry.includes("🌲")) return "#7c3aed";
    if (entry.includes("---")) return "#6b7280";
    return "#d1d5db";
  };

  return (
    <div
      style={{
        background: "#0a0a14",
        border: "1px solid #1f2937",
        borderRadius: 8,
        padding: 8,
        height: 180,
        overflowY: "auto",
        fontFamily: "monospace",
        fontSize: 11,
      }}
    >
      {log.map((entry, i) => (
        <div
          key={i}
          style={{
            color: getLogColor(entry),
            padding: "1px 0",
            lineHeight: 1.5,
          }}
        >
          {entry}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
