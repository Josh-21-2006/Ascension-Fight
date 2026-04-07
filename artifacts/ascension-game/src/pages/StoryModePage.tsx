import React, { useState, useEffect, useRef } from "react";
import {
  SCENES, INITIAL_STATS, MAP_LOCATIONS,
  resolveAffinity, StoryStats, Affinity, Condition,
} from "../story/storyData";

interface StoryModePageProps {
  onExit: () => void;
}

type ToneEntry = "light" | "shadow";

const CONDITION_COLORS: Record<Condition, string> = {
  Normal: "#9ca3af",
  Curious: "#60a5fa",
  Bonded: "#a78bfa",
  Wanted: "#ef4444",
  "Levelled Up": "#22c55e",
};

const AFFINITY_COLORS: Record<Affinity, string> = {
  None: "#4b5563",
  Light: "#fbbf24",
  Dark: "#7c3aed",
  Both: "#a78bfa",
};

export function StoryModePage({ onExit }: StoryModePageProps) {
  const [sceneId, setSceneId] = useState("library");
  const [stats, setStats] = useState<StoryStats>(INITIAL_STATS);
  const [toneHistory, setToneHistory] = useState<ToneEntry[]>([]);
  const [visibleParagraphs, setVisibleParagraphs] = useState(0);
  const [choicesVisible, setChoicesVisible] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [flashedStats, setFlashedStats] = useState<string[]>([]);
  const logEndRef = useRef<HTMLDivElement>(null);
  const revealTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const scene = SCENES[sceneId];

  // Reveal paragraphs one by one
  useEffect(() => {
    setVisibleParagraphs(0);
    setChoicesVisible(false);
    if (revealTimer.current) clearInterval(revealTimer.current);

    let count = 0;
    revealTimer.current = setInterval(() => {
      count++;
      setVisibleParagraphs(count);
      logEndRef.current?.scrollIntoView({ behavior: "smooth" });
      if (count >= scene.paragraphs.length) {
        clearInterval(revealTimer.current!);
        setTimeout(() => setChoicesVisible(true), 500);
      }
    }, 950);

    return () => { if (revealTimer.current) clearInterval(revealTimer.current); };
  }, [sceneId]);

  // Apply stats on scene entrance
  useEffect(() => {
    if (!scene.statsAfter) return;
    const changed: string[] = [];
    setStats(prev => {
      const next = { ...prev, ...scene.statsAfter } as StoryStats;
      if (scene.statsAfter!.hp !== undefined && scene.statsAfter!.hp !== prev.hp) changed.push("HP");
      if (scene.statsAfter!.atk !== undefined && scene.statsAfter!.atk !== prev.atk) changed.push("ATK");
      if (scene.statsAfter!.mind !== undefined && scene.statsAfter!.mind !== prev.mind) changed.push("MIND");
      if (scene.statsAfter!.rank && scene.statsAfter!.rank !== prev.rank) changed.push("RANK");
      if (scene.statsAfter!.condition && scene.statsAfter!.condition !== prev.condition) changed.push("STATE");
      if (scene.statsAfter!.familiar && scene.statsAfter!.familiar !== prev.familiar) changed.push("FAMILIAR");
      if (scene.statsAfter!.weapons?.length) changed.push("WEAPONS");
      return next;
    });
    if (changed.length) {
      setFlashedStats(changed);
      setTimeout(() => setFlashedStats([]), 2000);
    }
  }, [sceneId]);

  function skipToEnd() {
    if (revealTimer.current) clearInterval(revealTimer.current);
    setVisibleParagraphs(scene.paragraphs.length);
    setTimeout(() => setChoicesVisible(true), 200);
  }

  function handleChoice(tone: ToneEntry, nextId: string) {
    if (isTransitioning) return;
    setIsTransitioning(true);
    const newHistory = [...toneHistory, tone];
    setToneHistory(newHistory);
    if (SCENES[nextId]?.isEnding) {
      setStats(prev => ({ ...prev, affinity: resolveAffinity(newHistory) }));
    }
    setTimeout(() => {
      setSceneId(nextId);
      setIsTransitioning(false);
    }, 550);
  }

  function handleRestart() {
    setSceneId("library");
    setStats(INITIAL_STATS);
    setToneHistory([]);
    setFlashedStats([]);
    setChoicesVisible(false);
    setVisibleParagraphs(0);
  }

  const isFlash = (key: string) => flashedStats.includes(key);

  return (
    <div style={{
      height: "100dvh", background: "#020208", color: "#e5e7eb",
      fontFamily: "Georgia, 'Times New Roman', serif",
      display: "flex", flexDirection: "column", overflow: "hidden",
      opacity: isTransitioning ? 0 : 1, transition: "opacity 0.5s",
    }}>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div style={{
        background: "#05050f", borderBottom: "1px solid #12122a",
        padding: "4px 12px", display: "flex", justifyContent: "space-between",
        alignItems: "center", flexShrink: 0, gap: 8,
      }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ color: "#7c3aed", fontSize: 12, fontWeight: "bold", letterSpacing: 3, fontFamily: "monospace" }}>ASCENSION</span>
          <span style={{ color: "#2a2a4a", fontSize: 9, fontFamily: "monospace" }}>·</span>
          <span style={{ color: "#374151", fontSize: 9, fontFamily: "monospace", letterSpacing: 1 }}>RISE OF THE GUARDIAN</span>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {visibleParagraphs < scene.paragraphs.length && (
            <button onClick={skipToEnd} style={hdrBtn}>Skip ↓</button>
          )}
          <button onClick={handleRestart} style={hdrBtn}>↺</button>
          <button onClick={onExit} style={hdrBtn}>↩ Menu</button>
        </div>
      </div>

      {/* ── Map progress ───────────────────────────────────────────────── */}
      <div style={{
        background: "#04040d", borderBottom: "1px solid #0d0d1e",
        padding: "5px 14px", display: "flex", alignItems: "center",
        flexShrink: 0, overflowX: "auto", gap: 0,
      }}>
        {MAP_LOCATIONS.map((loc, i) => {
          const active = i === scene.mapStep;
          const done = i < scene.mapStep;
          return (
            <React.Fragment key={loc}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, minWidth: 70 }}>
                <div style={{
                  width: 9, height: 9, borderRadius: "50%",
                  background: active ? "#7c3aed" : done ? "#4c1d95" : "#1a1a2e",
                  border: `2px solid ${active ? "#a78bfa" : done ? "#5b21b6" : "#222244"}`,
                  boxShadow: active ? "0 0 10px #7c3aed" : "none",
                  transition: "all 0.4s",
                }} />
                <span style={{
                  color: active ? "#c4b5fd" : done ? "#4c1d95" : "#1e1e3f",
                  fontSize: 8, fontFamily: "monospace", whiteSpace: "nowrap",
                  fontWeight: active ? "bold" : "normal",
                }}>{loc}</span>
              </div>
              {i < MAP_LOCATIONS.length - 1 && (
                <div style={{
                  flex: 1, height: 1, minWidth: 14,
                  background: done ? "#4c1d95" : "#141428",
                  margin: "0 2px", marginBottom: 12, transition: "background 0.4s",
                }} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* ── Body ───────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", minHeight: 0, overflow: "hidden" }}>

        {/* Status Sidebar */}
        <div style={{
          width: 150, flexShrink: 0, borderRight: "1px solid #0d0d1e",
          background: "#030309", padding: "10px 10px",
          display: "flex", flexDirection: "column", gap: 8, overflowY: "auto",
        }}>
          <div style={{ color: "#1f2937", fontSize: 8, fontFamily: "monospace", letterSpacing: 2 }}>STATUS TAB</div>

          <SRow label="NAME" value={stats.name} mono />
          <SRow label="TIER" value={stats.tier} color="#a78bfa" flash={isFlash("RANK")} />
          <SRow label="RANK" value={stats.rank} color="#f59e0b" flash={isFlash("RANK")} />

          <BarRow label="HP" val={stats.hp} max={stats.maxHp} color="#22c55e" flash={isFlash("HP")} />
          <BarRow label="MIND" val={stats.mind} max={stats.maxMind} color="#7c3aed" flash={isFlash("MIND")} />

          <SRow label="ATK" value={String(stats.atk)} color="#ef4444" flash={isFlash("ATK")} />

          <div style={{ borderTop: "1px solid #0d0d1e", paddingTop: 6 }}>
            <SRow label="AFFINITY" value={stats.affinity}
              color={AFFINITY_COLORS[stats.affinity]}
              glow={stats.affinity !== "None"} />
            <div style={{ marginTop: 4 }}>
              <span style={{ color: "#1f2937", fontSize: 7, fontFamily: "monospace" }}>STATE</span>
              <div style={{
                marginTop: 2, background: CONDITION_COLORS[stats.condition] + "18",
                border: `1px solid ${CONDITION_COLORS[stats.condition]}44`,
                borderRadius: 3, padding: "2px 5px",
                color: CONDITION_COLORS[stats.condition], fontSize: 8,
                fontFamily: "monospace", textAlign: "center",
                boxShadow: isFlash("STATE") ? `0 0 8px ${CONDITION_COLORS[stats.condition]}` : "none",
              }}>{stats.condition}</div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid #0d0d1e", paddingTop: 6 }}>
            <span style={{ color: "#1f2937", fontSize: 7, fontFamily: "monospace" }}>ELEMENTAL</span>
            <div style={{ display: "flex", gap: 3, flexWrap: "wrap", marginTop: 3 }}>
              {stats.affinity === "None"
                ? <span style={{ color: "#1f2937", fontSize: 8, fontFamily: "monospace" }}>—</span>
                : <>
                  <Tag label="LIGHT" color="#fbbf24" />
                  <Tag label="DARK" color="#7c3aed" />
                </>
              }
            </div>
          </div>

          <div style={{ borderTop: "1px solid #0d0d1e", paddingTop: 6 }}>
            <span style={{ color: "#1f2937", fontSize: 7, fontFamily: "monospace" }}>FAMILIAR</span>
            <div style={{
              marginTop: 3, color: isFlash("FAMILIAR") ? "#22c55e" : (stats.familiar === "None" ? "#1f2937" : "#86efac"),
              fontSize: 9, fontFamily: "monospace",
              textShadow: isFlash("FAMILIAR") ? "0 0 8px #22c55e" : "none",
            }}>{stats.familiar}</div>
          </div>

          {stats.weapons.length > 0 && (
            <div style={{ borderTop: "1px solid #0d0d1e", paddingTop: 6 }}>
              <span style={{ color: "#1f2937", fontSize: 7, fontFamily: "monospace" }}>WEAPONS</span>
              {stats.weapons.map(w => (
                <div key={w} style={{
                  marginTop: 3, color: isFlash("WEAPONS") ? "#f59e0b" : "#78716c",
                  fontSize: 8, fontFamily: "monospace", lineHeight: 1.4,
                  textShadow: isFlash("WEAPONS") ? "0 0 8px #f59e0b" : "none",
                }}>{w}</div>
              ))}
            </div>
          )}
        </div>

        {/* Main story panel */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>

          {/* Location + title */}
          <div style={{
            padding: "7px 18px 5px", borderBottom: "1px solid #0d0d1e",
            background: "#040410", flexShrink: 0,
          }}>
            <div style={{ color: "#1f2937", fontSize: 8, fontFamily: "monospace", letterSpacing: 2 }}>
              {scene.chapter.toUpperCase()} · {scene.location.toUpperCase()}
            </div>
            <div style={{ color: "#c4b5fd", fontSize: 16, letterSpacing: 0.5, marginTop: 2 }}>
              {scene.title}
            </div>
          </div>

          {/* Story log */}
          <div style={{
            flex: 1, overflowY: "auto", padding: "16px 20px 8px",
            display: "flex", flexDirection: "column", gap: 12,
          }}>
            {scene.paragraphs.slice(0, visibleParagraphs).map((para, i) => {
              const isCharSheet = para.startsWith("BASE TIER");
              const isBold = para === "Contact." || para === "He hated that sound."
                || para.startsWith("\"I am the Guardian")
                || para.startsWith("Two weeks later")
                || para.startsWith("BASE TIER")
                || para === "Kolan trained without mercy."
                || para.startsWith("\"Tch.");
              return (
                <p key={i} style={{
                  margin: 0,
                  lineHeight: isCharSheet ? 2 : 1.85,
                  fontSize: isCharSheet ? 11 : 14,
                  color: isCharSheet ? "#fbbf24" : "#d1d5db",
                  fontFamily: isCharSheet ? "monospace" : "Georgia, serif",
                  fontWeight: isBold ? "bold" : "normal",
                  fontStyle: (para.startsWith('"') || para.startsWith('"')) ? "italic" : "normal",
                  background: isCharSheet ? "#0c0820" : "transparent",
                  border: isCharSheet ? "1px solid #2d1b6e" : "none",
                  borderRadius: isCharSheet ? 6 : 0,
                  padding: isCharSheet ? "8px 12px" : 0,
                  animation: "fadeIn 0.65s ease-out",
                }}>
                  {para}
                </p>
              );
            })}

            {/* Typing indicator */}
            {visibleParagraphs < scene.paragraphs.length && (
              <div style={{ display: "flex", gap: 4, alignItems: "center", opacity: 0.35, marginTop: 4 }}>
                {[0, 0.2, 0.4].map(d => (
                  <div key={d} style={{ width: 4, height: 4, borderRadius: "50%", background: "#7c3aed", animation: `pulse 0.8s ${d}s infinite` }} />
                ))}
              </div>
            )}

            <div ref={logEndRef} />
          </div>

          {/* Choices / Ending */}
          <div style={{
            borderTop: "1px solid #0d0d1e", background: "#030309",
            padding: "10px 14px", flexShrink: 0,
            opacity: choicesVisible ? 1 : 0, transition: "opacity 0.5s",
            pointerEvents: choicesVisible ? "auto" : "none",
          }}>
            {scene.isEnding ? (
              <EndingPanel stats={stats} onRestart={handleRestart} onExit={onExit} />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                <div style={{ color: "#1f2937", fontSize: 8, fontFamily: "monospace", letterSpacing: 1, marginBottom: 2 }}>
                  CHOOSE YOUR PATH
                </div>
                {scene.choices?.map((choice, i) => (
                  <ChoiceBtn key={i} text={choice.text} tone={choice.tone} index={i}
                    onClick={() => handleChoice(choice.tone, choice.nextId)} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { 0%{opacity:0;transform:translateY(5px)} 100%{opacity:1;transform:none} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.15} }
      `}</style>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────

function SRow({ label, value, color, flash, glow, mono }: {
  label: string; value: string; color?: string; flash?: boolean; glow?: boolean; mono?: boolean;
}) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
      <span style={{ color: "#1f2937", fontSize: 7, fontFamily: "monospace", flexShrink: 0 }}>{label}</span>
      <span style={{
        color: flash ? "#fbbf24" : (color ?? "#6b7280"),
        fontSize: 8, fontFamily: mono ? "monospace" : "inherit",
        textAlign: "right", transition: "color 0.3s",
        textShadow: (glow || flash) ? `0 0 8px ${flash ? "#fbbf24" : (color ?? "#fff")}` : "none",
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 90,
      }}>{value}</span>
    </div>
  );
}

function BarRow({ label, val, max, color, flash }: { label: string; val: number; max: number; color: string; flash: boolean }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
        <span style={{ color: "#1f2937", fontSize: 7, fontFamily: "monospace" }}>{label}</span>
        <span style={{ color: flash ? "#fbbf24" : "#4b5563", fontSize: 8, fontFamily: "monospace" }}>{val}/{max}</span>
      </div>
      <div style={{ background: "#0a0a14", borderRadius: 2, height: 3, overflow: "hidden" }}>
        <div style={{ width: `${(val / max) * 100}%`, height: "100%", background: color, transition: "width 0.6s" }} />
      </div>
    </div>
  );
}

function Tag({ label, color }: { label: string; color: string }) {
  return (
    <span style={{
      background: color + "18", border: `1px solid ${color}44`,
      borderRadius: 3, padding: "1px 4px", color, fontSize: 7, fontFamily: "monospace",
    }}>{label}</span>
  );
}

function ChoiceBtn({ text, tone, index, onClick }: { text: string; tone: "light" | "shadow"; index: number; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  const c = tone === "light" ? "#d97706" : "#8b5cf6";
  const bc = tone === "light" ? "#78350f" : "#2e1065";
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: hover ? bc + "28" : "transparent",
        border: `1px solid ${hover ? c + "88" : bc}`,
        borderRadius: 6, padding: "9px 14px",
        color: c, fontSize: 13, cursor: "pointer",
        fontFamily: "Georgia, 'Times New Roman', serif",
        textAlign: "left", lineHeight: 1.5, transition: "all 0.2s",
        animation: `fadeIn 0.4s ease-out ${index * 0.15}s both`,
      }}
    >
      <span style={{ color: tone === "light" ? "#92400e" : "#4c1d95", marginRight: 8, fontSize: 11 }}>
        {index === 0 ? "◈" : "◇"}
      </span>
      {text}
    </button>
  );
}

function EndingPanel({ stats, onRestart, onExit }: { stats: StoryStats; onRestart: () => void; onExit: () => void }) {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ color: "#7c3aed", fontSize: 11, fontFamily: "monospace", letterSpacing: 3, marginBottom: 10 }}>
        — END OF CHAPTER 4 —
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginBottom: 10 }}>
        {[
          { l: "RANK", v: stats.rank, c: "#f59e0b" },
          { l: "ATK", v: String(stats.atk), c: "#ef4444" },
          { l: "HP", v: String(stats.hp), c: "#22c55e" },
          { l: "AFFINITY", v: stats.affinity, c: "#a78bfa" },
          { l: "STATE", v: stats.condition, c: "#60a5fa" },
          { l: "FAMILIAR", v: stats.familiar, c: "#86efac" },
        ].map(({ l, v, c }) => (
          <div key={l} style={{
            background: "#07070f", border: "1px solid #1a1a3a", borderRadius: 6,
            padding: "4px 10px", display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
          }}>
            <span style={{ color: "#374151", fontSize: 7, fontFamily: "monospace" }}>{l}</span>
            <span style={{ color: c, fontSize: 10, fontFamily: "monospace", fontWeight: "bold" }}>{v}</span>
          </div>
        ))}
      </div>
      {stats.weapons.length > 0 && (
        <div style={{ color: "#78716c", fontSize: 10, fontFamily: "monospace", marginBottom: 10 }}>
          Weapons: {stats.weapons.join(" · ")}
        </div>
      )}
      <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
        <button onClick={onRestart} style={endBtn("#7c3aed")}>↺ Play Again</button>
        <button onClick={onExit} style={endBtn("#374151")}>↩ Menu</button>
      </div>
    </div>
  );
}

const hdrBtn: React.CSSProperties = {
  background: "none", border: "1px solid #1a1a3a", borderRadius: 5,
  padding: "2px 8px", color: "#374151", fontSize: 9, cursor: "pointer", fontFamily: "monospace",
};

function endBtn(color: string): React.CSSProperties {
  return {
    background: color + "22", border: `1px solid ${color}66`, borderRadius: 6,
    padding: "6px 18px", color, fontSize: 11, cursor: "pointer",
    fontFamily: "monospace", letterSpacing: 1,
  };
}
