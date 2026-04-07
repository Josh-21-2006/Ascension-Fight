import React, { useState, useEffect, useRef } from "react";
import {
  SCENES, INITIAL_STATS, MAP_LOCATIONS,
  resolveAffinity, StoryStats, Affinity, Condition,
} from "../story/storyData";
import { useAmbientSound } from "../story/useAmbientSound";
import { SceneBackground } from "../story/SceneBackground";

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
  const [soundOn, setSoundOn] = useState(false);
  const [soundStarted, setSoundStarted] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);
  const revealTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const scene = SCENES[sceneId];
  useAmbientSound(sceneId, soundOn && soundStarted);

  // Reveal paragraphs one by one
  useEffect(() => {
    setVisibleParagraphs(0);
    setChoicesVisible(false);
    if (revealTimer.current) clearInterval(revealTimer.current);
    let count = 0;
    revealTimer.current = setInterval(() => {
      count++;
      setVisibleParagraphs(count);
      requestAnimationFrame(() => logEndRef.current?.scrollIntoView({ behavior: "smooth" }));
      if (count >= scene.paragraphs.length) {
        clearInterval(revealTimer.current!);
        setTimeout(() => setChoicesVisible(true), 500);
      }
    }, 950);
    return () => { if (revealTimer.current) clearInterval(revealTimer.current); };
  }, [sceneId]);

  // Apply stat deltas on scene load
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
      setTimeout(() => setFlashedStats([]), 2200);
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
    }, 600);
  }

  function handleRestart() {
    setSceneId("library");
    setStats(INITIAL_STATS);
    setToneHistory([]);
    setFlashedStats([]);
    setChoicesVisible(false);
    setVisibleParagraphs(0);
  }

  function handleToggleSound() {
    if (!soundStarted) setSoundStarted(true);
    setSoundOn(p => !p);
  }

  const isFlash = (key: string) => flashedStats.includes(key);

  return (
    <div style={{
      height: "100dvh", color: "#e5e7eb",
      fontFamily: "Georgia, 'Times New Roman', serif",
      display: "flex", flexDirection: "column", overflow: "hidden",
      position: "relative",
      opacity: isTransitioning ? 0 : 1,
      transition: "opacity 0.55s ease",
    }}>
      {/* Animated scene background */}
      <SceneBackground sceneId={sceneId} />

      {/* Dark overlay so text stays readable */}
      <div style={{
        position: "absolute", inset: 0,
        background: "rgba(0,0,0,0.55)",
        backdropFilter: "blur(0.5px)",
        pointerEvents: "none",
        zIndex: 0,
      }} />

      {/* All content above background */}
      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", height: "100%" }}>

        {/* ── Header ──────────────────────────────────────────────────── */}
        <div style={{
          background: "rgba(5,5,15,0.85)",
          borderBottom: "1px solid rgba(124,58,237,0.2)",
          padding: "4px 12px", display: "flex", justifyContent: "space-between",
          alignItems: "center", flexShrink: 0, gap: 8,
          backdropFilter: "blur(8px)",
        }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ color: "#7c3aed", fontSize: 12, fontWeight: "bold", letterSpacing: 3, fontFamily: "monospace" }}>ASCENSION</span>
            <span style={{ color: "#2a2a4a", fontSize: 9, fontFamily: "monospace" }}>·</span>
            <span style={{ color: "#374151", fontSize: 9, fontFamily: "monospace", letterSpacing: 1 }}>RISE OF THE GUARDIAN</span>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {visibleParagraphs < scene.paragraphs.length && (
              <button onClick={skipToEnd} style={hdrBtn("#4b5563")}>Skip ↓</button>
            )}
            <button
              onClick={handleToggleSound}
              title={soundOn ? "Mute ambient sound" : "Enable ambient sound"}
              style={hdrBtn(soundOn ? "#7c3aed" : "#374151")}
            >
              {soundOn ? "♪ On" : "♪ Off"}
            </button>
            <button onClick={handleRestart} style={hdrBtn("#374151")}>↺</button>
            <button onClick={onExit} style={hdrBtn("#374151")}>↩ Menu</button>
          </div>
        </div>

        {/* ── Map progress ─────────────────────────────────────────────── */}
        <div style={{
          background: "rgba(4,4,13,0.8)",
          borderBottom: "1px solid rgba(124,58,237,0.15)",
          padding: "5px 14px", display: "flex", alignItems: "center",
          flexShrink: 0, overflowX: "auto", gap: 0,
          backdropFilter: "blur(6px)",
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
                    border: `2px solid ${active ? "#c4b5fd" : done ? "#5b21b6" : "#222244"}`,
                    boxShadow: active ? "0 0 12px #7c3aed" : "none",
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

        {/* ── Body ────────────────────────────────────────────────────── */}
        <div style={{ flex: 1, display: "flex", minHeight: 0, overflow: "hidden" }}>

          {/* Status Sidebar */}
          <div style={{
            width: 148, flexShrink: 0,
            borderRight: "1px solid rgba(124,58,237,0.15)",
            background: "rgba(3,3,9,0.82)",
            padding: "10px 10px",
            display: "flex", flexDirection: "column", gap: 8, overflowY: "auto",
            backdropFilter: "blur(8px)",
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
                  marginTop: 2,
                  background: CONDITION_COLORS[stats.condition] + "18",
                  border: `1px solid ${CONDITION_COLORS[stats.condition]}44`,
                  borderRadius: 3, padding: "2px 5px",
                  color: CONDITION_COLORS[stats.condition], fontSize: 8,
                  fontFamily: "monospace", textAlign: "center",
                  boxShadow: isFlash("STATE") ? `0 0 10px ${CONDITION_COLORS[stats.condition]}` : "none",
                  transition: "box-shadow 0.3s",
                }}>{stats.condition}</div>
              </div>
            </div>

            <div style={{ borderTop: "1px solid #0d0d1e", paddingTop: 6 }}>
              <span style={{ color: "#1f2937", fontSize: 7, fontFamily: "monospace" }}>ELEMENTAL</span>
              <div style={{ display: "flex", gap: 3, flexWrap: "wrap", marginTop: 3 }}>
                {stats.affinity === "None"
                  ? <span style={{ color: "#1f2937", fontSize: 8, fontFamily: "monospace" }}>—</span>
                  : <><Tag label="LIGHT" color="#fbbf24" /><Tag label="DARK" color="#7c3aed" /></>}
              </div>
            </div>

            <div style={{ borderTop: "1px solid #0d0d1e", paddingTop: 6 }}>
              <span style={{ color: "#1f2937", fontSize: 7, fontFamily: "monospace" }}>FAMILIAR</span>
              <div style={{
                marginTop: 3, fontSize: 9, fontFamily: "monospace",
                color: isFlash("FAMILIAR") ? "#22c55e" : (stats.familiar === "None" ? "#1f2937" : "#86efac"),
                textShadow: isFlash("FAMILIAR") ? "0 0 8px #22c55e" : "none",
              }}>{stats.familiar}</div>
            </div>

            {stats.weapons.length > 0 && (
              <div style={{ borderTop: "1px solid #0d0d1e", paddingTop: 6 }}>
                <span style={{ color: "#1f2937", fontSize: 7, fontFamily: "monospace" }}>WEAPONS</span>
                {stats.weapons.map(w => (
                  <div key={w} style={{
                    marginTop: 3, fontSize: 8, fontFamily: "monospace",
                    color: isFlash("WEAPONS") ? "#f59e0b" : "#78716c",
                    textShadow: isFlash("WEAPONS") ? "0 0 8px #f59e0b" : "none",
                    lineHeight: 1.4,
                  }}>{w}</div>
                ))}
              </div>
            )}

            {/* Path tracker */}
            {toneHistory.length > 0 && (
              <div style={{ borderTop: "1px solid #0d0d1e", paddingTop: 6 }}>
                <span style={{ color: "#1f2937", fontSize: 7, fontFamily: "monospace" }}>PATH</span>
                {toneHistory.map((t, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 3 }}>
                    <div style={{ width: 5, height: 5, borderRadius: "50%", background: t === "light" ? "#fbbf24" : "#7c3aed", flexShrink: 0 }} />
                    <span style={{ color: t === "light" ? "#78716c" : "#4c1d95", fontSize: 7, fontFamily: "monospace" }}>
                      {t === "light" ? "Light" : "Shadow"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Story column ── */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>

            {/* Location + title banner */}
            <div style={{
              padding: "7px 18px 5px",
              borderBottom: "1px solid rgba(124,58,237,0.15)",
              background: "rgba(4,4,16,0.75)",
              flexShrink: 0, backdropFilter: "blur(6px)",
            }}>
              <div style={{ color: "#2d2d5a", fontSize: 8, fontFamily: "monospace", letterSpacing: 2 }}>
                {scene.chapter.toUpperCase()} · {scene.location.toUpperCase()}
              </div>
              <div style={{ color: "#c4b5fd", fontSize: 17, letterSpacing: 0.5, marginTop: 2, fontWeight: 500 }}>
                {scene.title}
              </div>
            </div>

            {/* Story paragraphs */}
            <div style={{
              flex: 1, overflowY: "auto", padding: "18px 22px 8px",
              display: "flex", flexDirection: "column", gap: 14,
              background: "rgba(2,2,8,0.45)",
            }}>
              {scene.paragraphs.slice(0, visibleParagraphs).map((para, i) => {
                const isCharSheet = para.startsWith("BASE TIER");
                const isSingleBold = ["Contact.", "He hated that sound.", "Kolan trained without mercy.", "Two weeks later,"].some(s => para.startsWith(s));
                const isDialog = para.startsWith('"') || para.startsWith('\u201c');
                return (
                  <p key={i} style={{
                    margin: 0,
                    lineHeight: isCharSheet ? 2.1 : 1.9,
                    fontSize: isCharSheet ? 11 : 14,
                    color: isCharSheet ? "#fbbf24" : (isDialog ? "#e2e8f0" : "#d1d5db"),
                    fontFamily: isCharSheet ? "monospace" : "Georgia, serif",
                    fontWeight: isSingleBold ? "bold" : "normal",
                    fontStyle: isDialog ? "italic" : "normal",
                    background: isCharSheet ? "rgba(12,8,32,0.85)" : "transparent",
                    border: isCharSheet ? "1px solid #2d1b6e" : "none",
                    borderRadius: isCharSheet ? 6 : 0,
                    padding: isCharSheet ? "10px 14px" : 0,
                    animation: "fadeInUp 0.65s ease-out",
                    letterSpacing: isCharSheet ? 0.5 : 0,
                  }}>{para}</p>
                );
              })}

              {/* Typing indicator */}
              {visibleParagraphs < scene.paragraphs.length && (
                <div style={{ display: "flex", gap: 5, alignItems: "center", opacity: 0.4, marginTop: 4 }}>
                  {[0, 0.25, 0.5].map(d => (
                    <div key={d} style={{
                      width: 5, height: 5, borderRadius: "50%", background: "#7c3aed",
                      animation: `typingDot 0.9s ${d}s ease-in-out infinite`,
                    }} />
                  ))}
                </div>
              )}
              <div ref={logEndRef} />
            </div>

            {/* ── Choices / Ending ── */}
            <div style={{
              borderTop: "1px solid rgba(124,58,237,0.15)",
              background: "rgba(3,3,9,0.88)",
              padding: "10px 14px", flexShrink: 0,
              opacity: choicesVisible ? 1 : 0,
              transform: choicesVisible ? "translateY(0)" : "translateY(10px)",
              transition: "opacity 0.5s, transform 0.5s",
              pointerEvents: choicesVisible ? "auto" : "none",
              backdropFilter: "blur(8px)",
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
      </div>

      <style>{`
        @keyframes fadeInUp{0%{opacity:0;transform:translateY(8px)}100%{opacity:1;transform:none}}
        @keyframes typingDot{0%,100%{transform:scale(1);opacity:0.4}50%{transform:scale(1.4);opacity:1}}
      `}</style>
    </div>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────

function SRow({ label, value, color, flash, glow, mono }: {
  label: string; value: string; color?: string; flash?: boolean; glow?: boolean; mono?: boolean;
}) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
      <span style={{ color: "#1f2937", fontSize: 7, fontFamily: "monospace", flexShrink: 0 }}>{label}</span>
      <span style={{
        color: flash ? "#fbbf24" : (color ?? "#6b7280"),
        fontSize: 8, fontFamily: mono ? "monospace" : "inherit",
        textAlign: "right", transition: "color 0.3s, text-shadow 0.3s",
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
        <span style={{ color: flash ? "#fbbf24" : "#374151", fontSize: 8, fontFamily: "monospace", transition: "color 0.3s" }}>{val}/{max}</span>
      </div>
      <div style={{ background: "#060612", borderRadius: 2, height: 3, overflow: "hidden" }}>
        <div style={{ width: `${(val / max) * 100}%`, height: "100%", background: color, transition: "width 0.7s ease" }} />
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

function ChoiceBtn({ text, tone, index, onClick }: {
  text: string; tone: "light" | "shadow"; index: number; onClick: () => void;
}) {
  const [hover, setHover] = useState(false);
  const c = tone === "light" ? "#d97706" : "#8b5cf6";
  const bc = tone === "light" ? "#78350f" : "#2e1065";
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: hover ? bc + "30" : "transparent",
        border: `1px solid ${hover ? c + "88" : bc}`,
        borderRadius: 6, padding: "9px 14px",
        color: c, fontSize: 13, cursor: "pointer",
        fontFamily: "Georgia, 'Times New Roman', serif",
        textAlign: "left", lineHeight: 1.55, transition: "all 0.2s",
        animation: `fadeInUp 0.4s ease-out ${index * 0.15}s both`,
        boxShadow: hover ? `0 0 14px ${c}20` : "none",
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
      <div style={{
        color: "#7c3aed", fontSize: 11, fontFamily: "monospace", letterSpacing: 3, marginBottom: 10,
        animation: "fadeInUp 0.6s ease-out",
      }}>
        — END OF CHAPTER 4 —
      </div>
      <div style={{ display: "flex", gap: 7, justifyContent: "center", flexWrap: "wrap", marginBottom: 10 }}>
        {[
          { l: "RANK", v: stats.rank, c: "#f59e0b" },
          { l: "ATK", v: String(stats.atk), c: "#ef4444" },
          { l: "HP", v: String(stats.hp), c: "#22c55e" },
          { l: "AFFINITY", v: stats.affinity, c: AFFINITY_COLORS[stats.affinity] },
          { l: "STATE", v: stats.condition, c: CONDITION_COLORS[stats.condition] },
          { l: "FAMILIAR", v: stats.familiar, c: "#86efac" },
        ].map(({ l, v, c }, i) => (
          <div key={l} style={{
            background: "rgba(7,7,15,0.9)", border: "1px solid #1a1a3a", borderRadius: 6,
            padding: "4px 10px", display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
            animation: `fadeInUp 0.4s ease-out ${i * 0.08}s both`,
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

function hdrBtn(color: string): React.CSSProperties {
  return {
    background: "none", border: `1px solid ${color}44`, borderRadius: 5,
    padding: "2px 8px", color, fontSize: 9, cursor: "pointer", fontFamily: "monospace",
    transition: "all 0.2s",
  };
}

function endBtn(color: string): React.CSSProperties {
  return {
    background: color + "22", border: `1px solid ${color}66`, borderRadius: 6,
    padding: "6px 18px", color, fontSize: 11, cursor: "pointer",
    fontFamily: "monospace", letterSpacing: 1,
  };
}
