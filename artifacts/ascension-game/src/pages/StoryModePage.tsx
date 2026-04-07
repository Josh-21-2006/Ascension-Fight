import React, { useState, useEffect, useRef } from "react";
import {
  SCENES, INITIAL_STATS, MAP_LOCATIONS, TONE_PARAGRAPHS,
  resolveAffinity, StoryStats, Affinity, Condition,
} from "../story/storyData";

interface StoryModePageProps {
  onExit: () => void;
}

type ToneEntry = "light" | "shadow";

const CONDITION_COLORS: Record<Condition, string> = {
  Normal: "#9ca3af",
  Drawn: "#f59e0b",
  Shaken: "#ef4444",
  Possessed: "#a78bfa",
  Awakened: "#22c55e",
};

const AFFINITY_COLORS: Record<Affinity, string> = {
  None: "#4b5563",
  Light: "#fbbf24",
  Shadow: "#7c3aed",
  Balanced: "#60a5fa",
};

export function StoryModePage({ onExit }: StoryModePageProps) {
  const [sceneId, setSceneId] = useState("dawn");
  const [stats, setStats] = useState<StoryStats>(INITIAL_STATS);
  const [toneHistory, setToneHistory] = useState<ToneEntry[]>([]);
  const [lastTone, setLastTone] = useState<ToneEntry>("light");
  const [visibleParagraphs, setVisibleParagraphs] = useState(0);
  const [choicesVisible, setChoicesVisible] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [statsFlash, setStatsFlash] = useState<string[]>([]);
  const logEndRef = useRef<HTMLDivElement>(null);

  const scene = SCENES[sceneId];

  // Build paragraphs with tone injection
  const paragraphs = scene.paragraphs.map(p => {
    if (p === "__TONE__") {
      return TONE_PARAGRAPHS[scene.id]?.[lastTone] ?? p;
    }
    return p;
  });

  // Reveal paragraphs one by one with a delay
  useEffect(() => {
    setVisibleParagraphs(0);
    setChoicesVisible(false);

    let count = 0;
    const interval = setInterval(() => {
      count++;
      setVisibleParagraphs(count);
      logEndRef.current?.scrollIntoView({ behavior: "smooth" });
      if (count >= paragraphs.length) {
        clearInterval(interval);
        setTimeout(() => setChoicesVisible(true), 500);
      }
    }, 900);

    return () => clearInterval(interval);
  }, [sceneId]);

  // Apply stats on scene entrance
  useEffect(() => {
    if (scene.statsAfter) {
      const changed: string[] = [];
      setStats(prev => {
        const next = { ...prev, ...scene.statsAfter } as StoryStats;
        if (scene.statsAfter!.mind !== undefined && scene.statsAfter!.mind !== prev.mind) changed.push("Mind");
        if (scene.statsAfter!.hp !== undefined && scene.statsAfter!.hp !== prev.hp) changed.push("HP");
        if (scene.statsAfter!.rank && scene.statsAfter!.rank !== prev.rank) changed.push("Rank");
        if (scene.statsAfter!.condition && scene.statsAfter!.condition !== prev.condition) changed.push("Condition");
        return next;
      });
      if (changed.length) {
        setStatsFlash(changed);
        setTimeout(() => setStatsFlash([]), 2200);
      }
    }
  }, [sceneId]);

  function handleChoice(tone: ToneEntry, nextId: string) {
    if (isTransitioning) return;
    setIsTransitioning(true);
    const newHistory = [...toneHistory, tone];
    setToneHistory(newHistory);
    setLastTone(tone);

    // Apply affinity on ending approach
    if (SCENES[nextId]?.isEnding) {
      const aff = resolveAffinity(newHistory);
      setStats(prev => ({ ...prev, affinity: aff }));
    }

    setTimeout(() => {
      setSceneId(nextId);
      setIsTransitioning(false);
    }, 600);
  }

  function handleRestart() {
    setSceneId("dawn");
    setStats(INITIAL_STATS);
    setToneHistory([]);
    setLastTone("light");
    setStatsFlash([]);
    setChoicesVisible(false);
    setVisibleParagraphs(0);
  }

  return (
    <div style={{
      height: "100dvh", background: "#020208", color: "#e5e7eb",
      fontFamily: "Georgia, 'Times New Roman', serif",
      display: "flex", flexDirection: "column", overflow: "hidden",
      opacity: isTransitioning ? 0 : 1, transition: "opacity 0.5s",
    }}>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div style={{
        background: "#08080f", borderBottom: "1px solid #13132a",
        padding: "5px 12px", display: "flex", justifyContent: "space-between",
        alignItems: "center", flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ color: "#7c3aed", fontWeight: "bold", fontSize: 12, letterSpacing: 3, fontFamily: "monospace" }}>ASCENSION</span>
          <span style={{ color: "#2a2a4a", fontSize: 9, fontFamily: "monospace" }}>—</span>
          <span style={{ color: "#4b5563", fontSize: 9, fontFamily: "monospace", letterSpacing: 1 }}>STORY MODE</span>
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <button onClick={handleRestart} style={hdrBtn}>↺ Restart</button>
          <button onClick={onExit} style={hdrBtn}>↩ Menu</button>
        </div>
      </div>

      {/* ── Map Progress ────────────────────────────────────────────────── */}
      <div style={{
        background: "#05050e", borderBottom: "1px solid #0f0f1c",
        padding: "5px 14px", display: "flex", alignItems: "center",
        gap: 0, flexShrink: 0, overflowX: "auto",
      }}>
        {MAP_LOCATIONS.map((loc, i) => {
          const active = i === scene.mapStep;
          const done = i < scene.mapStep;
          return (
            <React.Fragment key={loc}>
              <div style={{
                display: "flex", flexDirection: "column", alignItems: "center",
                gap: 2, minWidth: 60,
              }}>
                <div style={{
                  width: 10, height: 10, borderRadius: "50%",
                  background: active ? "#7c3aed" : done ? "#4c1d95" : "#1a1a2e",
                  border: `2px solid ${active ? "#a78bfa" : done ? "#5b21b6" : "#2a2a4a"}`,
                  boxShadow: active ? "0 0 8px #7c3aed88" : "none",
                  transition: "all 0.4s",
                }} />
                <span style={{
                  color: active ? "#c4b5fd" : done ? "#5b21b6" : "#2a2a4a",
                  fontSize: 8, fontFamily: "monospace", whiteSpace: "nowrap",
                  fontWeight: active ? "bold" : "normal",
                }}>{loc}</span>
              </div>
              {i < MAP_LOCATIONS.length - 1 && (
                <div style={{
                  flex: 1, height: 1, minWidth: 18,
                  background: done ? "#5b21b6" : "#1a1a2e",
                  margin: "0 2px", marginBottom: 12,
                  transition: "background 0.4s",
                }} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* ── Main content area ────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", minHeight: 0, overflow: "hidden" }}>

        {/* Status panel — left sidebar */}
        <div style={{
          width: 148, flexShrink: 0, borderRight: "1px solid #0f0f1c",
          background: "#030309", padding: "12px 10px",
          display: "flex", flexDirection: "column", gap: 10, overflowY: "auto",
        }}>
          <div style={{ color: "#2a2a5a", fontSize: 8, fontFamily: "monospace", letterSpacing: 2, marginBottom: 2 }}>STATUS</div>

          <StatRow label="Name" value="Aiden" flash={false} />
          <StatRow label="Rank" value={stats.rank} flash={statsFlash.includes("Rank")} valueColor="#f59e0b" />

          {/* HP bar */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
              <span style={{ color: "#4b5563", fontSize: 8, fontFamily: "monospace" }}>HP</span>
              <span style={{ color: statsFlash.includes("HP") ? "#ef4444" : "#9ca3af", fontSize: 9, fontFamily: "monospace" }}>{stats.hp}/{stats.maxHp}</span>
            </div>
            <div style={{ background: "#0a0a14", borderRadius: 3, height: 4, overflow: "hidden" }}>
              <div style={{ width: `${(stats.hp / stats.maxHp) * 100}%`, height: "100%", background: "#22c55e", transition: "width 0.6s" }} />
            </div>
          </div>

          {/* Mind bar */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
              <span style={{ color: "#4b5563", fontSize: 8, fontFamily: "monospace" }}>MIND</span>
              <span style={{ color: statsFlash.includes("Mind") ? "#a78bfa" : "#9ca3af", fontSize: 9, fontFamily: "monospace" }}>{stats.mind}/{stats.maxMind}</span>
            </div>
            <div style={{ background: "#0a0a14", borderRadius: 3, height: 4, overflow: "hidden" }}>
              <div style={{ width: `${(stats.mind / stats.maxMind) * 100}%`, height: "100%", background: "#7c3aed", transition: "width 0.6s" }} />
            </div>
          </div>

          {/* Affinity */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ color: "#4b5563", fontSize: 8, fontFamily: "monospace" }}>AFFINITY</span>
            <span style={{
              color: AFFINITY_COLORS[stats.affinity], fontSize: 9, fontFamily: "monospace",
              fontWeight: "bold",
              textShadow: stats.affinity !== "None" ? `0 0 8px ${AFFINITY_COLORS[stats.affinity]}` : "none",
            }}>{stats.affinity}</span>
          </div>

          {/* Condition */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ color: "#4b5563", fontSize: 8, fontFamily: "monospace" }}>STATE</span>
            <span style={{
              color: CONDITION_COLORS[stats.condition], fontSize: 9, fontFamily: "monospace",
              background: CONDITION_COLORS[stats.condition] + "18",
              border: `1px solid ${CONDITION_COLORS[stats.condition]}44`,
              borderRadius: 3, padding: "1px 5px",
              textShadow: stats.condition === "Awakened" ? `0 0 10px ${CONDITION_COLORS[stats.condition]}` : "none",
            }}>
              {stats.condition}
            </span>
          </div>

          {/* Divider */}
          <div style={{ borderTop: "1px solid #0f0f1c", paddingTop: 8 }}>
            <div style={{ color: "#2a2a5a", fontSize: 8, fontFamily: "monospace", letterSpacing: 2, marginBottom: 6 }}>PATH</div>
            {toneHistory.length === 0 && <div style={{ color: "#1a1a3a", fontSize: 9, fontFamily: "monospace" }}>—</div>}
            {toneHistory.map((t, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 3 }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: t === "light" ? "#fbbf24" : "#7c3aed" }} />
                <span style={{ color: t === "light" ? "#78716c" : "#5b21b6", fontSize: 8, fontFamily: "monospace" }}>
                  {t === "light" ? "Light" : "Shadow"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Story log — main column ── */}
        <div style={{
          flex: 1, display: "flex", flexDirection: "column",
          overflow: "hidden", minWidth: 0,
        }}>

          {/* Location + scene title */}
          <div style={{
            padding: "8px 18px 6px", borderBottom: "1px solid #0f0f1c",
            background: "#04040d", flexShrink: 0,
          }}>
            <div style={{ color: "#2a2a5a", fontSize: 8, fontFamily: "monospace", letterSpacing: 2 }}>
              {scene.location.toUpperCase()}
            </div>
            <div style={{ color: "#c4b5fd", fontSize: 15, letterSpacing: 1, marginTop: 1 }}>
              {scene.title}
            </div>
          </div>

          {/* Paragraphs */}
          <div style={{
            flex: 1, overflowY: "auto", padding: "18px 20px 8px",
            display: "flex", flexDirection: "column", gap: 14,
          }}>
            {paragraphs.slice(0, visibleParagraphs).map((para, i) => (
              <p key={i} style={{
                margin: 0, lineHeight: 1.8, fontSize: 14,
                color: i === 0 && scene.id === "awakening" && para === "Contact."
                  ? "#c4b5fd"
                  : "#d1d5db",
                animation: "fadeIn 0.7s ease-out",
                fontStyle: para === "Contact." ? "italic" : "normal",
                fontWeight: para === "Contact." ? "bold" : "normal",
              }}>
                {para}
              </p>
            ))}

            {/* Typing indicator while paragraphs are still loading */}
            {visibleParagraphs < paragraphs.length && (
              <div style={{ display: "flex", gap: 4, alignItems: "center", opacity: 0.4 }}>
                <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#7c3aed", animation: "pulse 0.8s infinite" }} />
                <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#7c3aed", animation: "pulse 0.8s 0.2s infinite" }} />
                <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#7c3aed", animation: "pulse 0.8s 0.4s infinite" }} />
              </div>
            )}

            <div ref={logEndRef} />
          </div>

          {/* ── Choices ── */}
          <div style={{
            borderTop: "1px solid #0f0f1c", background: "#030309",
            padding: "10px 16px", flexShrink: 0,
            opacity: choicesVisible ? 1 : 0, transition: "opacity 0.6s",
            pointerEvents: choicesVisible ? "auto" : "none",
          }}>
            {scene.isEnding ? (
              /* Ending screen */
              <div style={{ textAlign: "center", padding: "6px 0" }}>
                <div style={{
                  color: "#a78bfa", fontSize: 12, fontFamily: "monospace",
                  letterSpacing: 2, marginBottom: 8,
                }}>
                  — END OF CHAPTER ONE —
                </div>
                <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                  <EndingStat label="Rank" value={stats.rank} />
                  <EndingStat label="Affinity" value={stats.affinity} color={AFFINITY_COLORS[stats.affinity]} />
                  <EndingStat label="State" value={stats.condition} color={CONDITION_COLORS[stats.condition]} />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 12 }}>
                  <button onClick={handleRestart} style={endBtn("#7c3aed")}>Play Again</button>
                  <button onClick={onExit} style={endBtn("#4b5563")}>Return to Menu</button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                <div style={{ color: "#1f2937", fontSize: 9, fontFamily: "monospace", letterSpacing: 1, marginBottom: 2 }}>CHOOSE YOUR PATH</div>
                {scene.choices?.map((choice, i) => (
                  <button
                    key={i}
                    onClick={() => handleChoice(choice.tone, choice.nextId)}
                    style={{
                      background: "transparent",
                      border: `1px solid ${choice.tone === "light" ? "#78350f" : "#2e1065"}`,
                      borderRadius: 6, padding: "9px 14px",
                      color: choice.tone === "light" ? "#d97706" : "#7c3aed",
                      fontSize: 13, cursor: "pointer",
                      fontFamily: "Georgia, 'Times New Roman', serif",
                      textAlign: "left", lineHeight: 1.5,
                      transition: "all 0.2s",
                      animation: `fadeIn 0.4s ease-out ${i * 0.15}s both`,
                    }}
                    onMouseEnter={e => {
                      const el = e.currentTarget;
                      el.style.background = choice.tone === "light" ? "#78350f18" : "#2e106518";
                      el.style.borderColor = choice.tone === "light" ? "#d9780680" : "#7c3aed80";
                    }}
                    onMouseLeave={e => {
                      const el = e.currentTarget;
                      el.style.background = "transparent";
                      el.style.borderColor = choice.tone === "light" ? "#78350f" : "#2e1065";
                    }}
                  >
                    <span style={{ color: choice.tone === "light" ? "#92400e" : "#4c1d95", marginRight: 8, fontSize: 11 }}>
                      {i === 0 ? "◈" : "◇"}
                    </span>
                    {choice.text}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { 0%{opacity:0;transform:translateY(6px)} 100%{opacity:1;transform:none} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.2} }
      `}</style>
    </div>
  );
}

// ── Small helpers ──────────────────────────────────────────────────────────

function StatRow({ label, value, flash, valueColor }: { label: string; value: string; flash: boolean; valueColor?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ color: "#4b5563", fontSize: 8, fontFamily: "monospace" }}>{label.toUpperCase()}</span>
      <span style={{
        color: flash ? "#fbbf24" : (valueColor ?? "#9ca3af"),
        fontSize: 9, fontFamily: "monospace",
        transition: "color 0.3s",
        textShadow: flash ? "0 0 8px #fbbf24" : "none",
      }}>{value}</span>
    </div>
  );
}

function EndingStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{
      background: "#07070f", border: "1px solid #1a1a3a", borderRadius: 6,
      padding: "5px 12px", display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
    }}>
      <span style={{ color: "#4b5563", fontSize: 8, fontFamily: "monospace" }}>{label.toUpperCase()}</span>
      <span style={{ color: color ?? "#c4b5fd", fontSize: 11, fontFamily: "monospace", fontWeight: "bold" }}>{value}</span>
    </div>
  );
}

const hdrBtn: React.CSSProperties = {
  background: "none", border: "1px solid #1a1a3a", borderRadius: 5,
  padding: "2px 8px", color: "#4b5563", fontSize: 9, cursor: "pointer",
  fontFamily: "monospace",
};

function endBtn(color: string): React.CSSProperties {
  return {
    background: color + "22", border: `1px solid ${color}66`, borderRadius: 6,
    padding: "6px 18px", color, fontSize: 11, cursor: "pointer",
    fontFamily: "monospace", letterSpacing: 1,
  };
}
