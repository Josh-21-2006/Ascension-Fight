import React from "react";

// Scene-specific animated backgrounds — 100% CSS/SVG, zero external files, fully offline.

interface SceneBackgroundProps {
  sceneId: string;
}

// ── Shared: starfield ───────────────────────────────────────────────────────
function Stars({ count = 60, opacity = 0.5 }: { count?: number; opacity?: number }) {
  const stars = Array.from({ length: count }, (_, i) => ({
    x: ((i * 137.5 + i * i * 3) % 100).toFixed(2),
    y: ((i * 93.7 + i * 7) % 100).toFixed(2),
    r: (0.8 + (i % 4) * 0.4).toFixed(1),
    delay: (i * 0.23 % 3).toFixed(2),
    dur: (2.5 + (i % 5) * 0.7).toFixed(1),
  }));
  return (
    <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
      {stars.map((s, i) => (
        <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill="white" opacity={opacity}>
          <animate attributeName="opacity" values={`${opacity};${Number(opacity) * 0.2};${opacity}`}
            dur={`${s.dur}s`} begin={`${s.delay}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </svg>
  );
}

// ── Library ────────────────────────────────────────────────────────────────
function LibraryBg() {
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
      {/* Warm amber gradient */}
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at 30% 60%, #1a0c02 0%, #0d0600 40%, #020100 100%)",
      }} />
      {/* Bookshelf silhouette at bottom */}
      <svg style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "35%", opacity: 0.18 }}
        viewBox="0 0 400 140" preserveAspectRatio="none">
        {/* Shelves */}
        <rect x="0" y="130" width="400" height="3" fill="#8B6914" />
        <rect x="0" y="82" width="400" height="3" fill="#8B6914" />
        <rect x="0" y="34" width="400" height="3" fill="#8B6914" />
        {/* Books bottom shelf */}
        {[0,18,32,48,58,74,92,108,120,138,154,166,182,200,214,228,244,260,272,288,302,318,332,348,364,378].map((x, i) => (
          <rect key={i} x={x} y={88 + (i % 5) * 5} width={10 + (i % 4) * 5} height={42 - (i % 5) * 5}
            fill={["#8B1A1A","#1A4A8B","#1A8B3A","#8B6914","#4A1A8B","#8B4A1A"][i % 6]} />
        ))}
        {/* Books middle shelf */}
        {[4,20,36,50,66,82,100,116,130,148,164,178,196,212,226,242,258,272,290,306,322,336,352,368].map((x, i) => (
          <rect key={i} x={x} y={40 + (i % 4) * 4} width={8 + (i % 5) * 4} height={40 - (i % 4) * 4}
            fill={["#6B1A1A","#1A2A6B","#1A6B2A","#6B4A14","#2A1A6B","#6B2A1A"][i % 6]} />
        ))}
        {/* Candle glow */}
        <ellipse cx="200" cy="82" rx="30" ry="8" fill="#f59e0b" opacity="0.3">
          <animate attributeName="opacity" values="0.3;0.5;0.3" dur="2s" repeatCount="indefinite"/>
        </ellipse>
        <rect x="198" y="64" width="4" height="20" fill="#d97706" />
        <ellipse cx="200" cy="63" rx="3" ry="5" fill="#fbbf24" opacity="0.8">
          <animate attributeName="ry" values="5;7;5" dur="0.8s" repeatCount="indefinite"/>
        </ellipse>
      </svg>
      {/* Floating dust motes */}
      {[10,25,40,60,75,88].map((x, i) => (
        <div key={i} style={{
          position: "absolute", left: `${x}%`, top: "40%",
          width: 2, height: 2, borderRadius: "50%",
          background: "#f59e0b", opacity: 0.2,
          animation: `moteFloat ${4 + i * 0.7}s ease-in-out ${i * 0.5}s infinite alternate`,
        }} />
      ))}
      <style>{`@keyframes moteFloat{0%{transform:translateY(0) translateX(0)}100%{transform:translateY(-30px) translateX(8px)}}`}</style>
    </div>
  );
}

// ── Mountain ───────────────────────────────────────────────────────────────
function MountainBg() {
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at 50% 20%, #0a0520 0%, #050218 50%, #010106 100%)",
      }} />
      <Stars count={80} opacity={0.6} />
      {/* Moon */}
      <svg style={{ position: "absolute", top: "8%", right: "12%", width: 50, height: 50 }}>
        <circle cx="25" cy="25" r="22" fill="#f8f0d0" opacity="0.85" />
        <circle cx="18" cy="18" r="6" fill="#d4c870" opacity="0.3" />
        <circle cx="30" cy="28" r="4" fill="#d4c870" opacity="0.2" />
        <ellipse cx="25" cy="25" rx="24" ry="24" fill="none" stroke="#f8f0d0" strokeWidth="1" opacity="0.4">
          <animate attributeName="r" values="24;26;24" dur="4s" repeatCount="indefinite"/>
        </ellipse>
      </svg>
      {/* Mountain silhouettes */}
      <svg style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "45%" }}
        viewBox="0 0 800 180" preserveAspectRatio="none">
        <polygon points="0,180 120,40 260,180" fill="#0a0520" opacity="0.9"/>
        <polygon points="80,180 260,20 440,180" fill="#07031a" opacity="0.95"/>
        <polygon points="300,180 480,50 620,180" fill="#0a0520" opacity="0.9"/>
        <polygon points="520,180 680,30 800,180" fill="#07031a" opacity="0.95"/>
        <polygon points="650,180 760,70 800,180" fill="#0a0520" opacity="0.9"/>
        {/* Snow caps */}
        <polygon points="260,20 240,55 280,55" fill="#e8e4f0" opacity="0.5"/>
        <polygon points="480,50 464,78 496,78" fill="#e8e4f0" opacity="0.4"/>
        <polygon points="680,30 664,62 696,62" fill="#e8e4f0" opacity="0.5"/>
      </svg>
      {/* Watchfire glow */}
      <div style={{
        position: "absolute", bottom: "42%", left: "52%",
        width: 20, height: 30,
        background: "radial-gradient(circle, #f59e0b88 0%, transparent 70%)",
        animation: "flicker 1.2s ease-in-out infinite alternate",
      }} />
      <style>{`@keyframes flicker{0%{opacity:0.6;transform:scale(1)}100%{opacity:1;transform:scale(1.2)}}`}</style>
    </div>
  );
}

// ── Cave ───────────────────────────────────────────────────────────────────
function CaveBg() {
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at 50% 70%, #1a0010 0%, #0a000a 40%, #000002 100%)",
      }} />
      {/* Crystal formations */}
      <svg style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "50%" }}
        viewBox="0 0 800 200" preserveAspectRatio="none">
        {/* Ground */}
        <rect x="0" y="180" width="800" height="20" fill="#080008" />
        {/* Crystals */}
        {[
          {x:50,h:80,w:18,c:"#4a0060"},{x:90,h:50,w:12,c:"#600040"},
          {x:140,h:110,w:22,c:"#300060"},{x:185,h:60,w:14,c:"#600030"},
          {x:580,h:90,w:20,c:"#4a0060"},{x:630,h:60,w:14,c:"#600040"},
          {x:680,h:120,w:24,c:"#300060"},{x:730,h:65,w:16,c:"#600030"},
          {x:760,h:45,w:10,c:"#4a0060"},
        ].map((cr, i) => (
          <g key={i}>
            <polygon points={`${cr.x},180 ${cr.x+cr.w/2},${180-cr.h} ${cr.x+cr.w},180`}
              fill={cr.c} opacity="0.7"/>
            <polygon points={`${cr.x+cr.w*0.2},180 ${cr.x+cr.w/2},${180-cr.h} ${cr.x+cr.w*0.7},180`}
              fill="white" opacity="0.08"/>
            <circle cx={cr.x+cr.w/2} cy={180-cr.h} r="2" fill={cr.c} opacity="0.9">
              <animate attributeName="opacity" values="0.5;1;0.5"
                dur={`${2+i*0.3}s`} repeatCount="indefinite"/>
            </circle>
          </g>
        ))}
        {/* Ceiling stalactites */}
        {[60,130,210,310,420,520,610,700,760].map((x, i) => (
          <polygon key={i} points={`${x},0 ${x+8+i%4*3},${30+i%5*18} ${x+16+i%4*3},0`}
            fill="#080008" opacity="0.9"/>
        ))}
      </svg>
      {/* Dark orb glow at center */}
      <div style={{
        position: "absolute", top: "35%", left: "50%", transform: "translate(-50%,-50%)",
        width: 120, height: 120,
        background: "radial-gradient(circle, #8b5cf640 0%, #4c1d9520 30%, transparent 70%)",
        borderRadius: "50%",
        animation: "orbPulse 3s ease-in-out infinite",
      }} />
      {/* Drip animation */}
      {[20,35,55,70,82].map((x, i) => (
        <div key={i} style={{
          position: "absolute", left: `${x}%`, top: "-4px",
          width: 2, height: 8, background: "#1a0a2a", borderRadius: "0 0 2px 2px",
          animation: `drip ${3+i*0.8}s ${i*0.6}s ease-in infinite`,
          opacity: 0.6,
        }} />
      ))}
      <style>{`
        @keyframes orbPulse{0%,100%{transform:translate(-50%,-50%) scale(1);opacity:0.7}50%{transform:translate(-50%,-50%) scale(1.3);opacity:1}}
        @keyframes drip{0%{transform:scaleY(1);opacity:0.6}80%{transform:scaleY(8);opacity:0.6}100%{transform:scaleY(8);opacity:0}}
      `}</style>
    </div>
  );
}

// ── Training (Forest) ──────────────────────────────────────────────────────
function TrainingBg() {
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at 50% 40%, #021008 0%, #010a04 50%, #000300 100%)",
      }} />
      {/* Forest tree silhouettes */}
      <svg style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "70%" }}
        viewBox="0 0 800 280" preserveAspectRatio="none">
        {/* Back trees (lighter) */}
        {[30,90,160,230,300,380,450,520,600,670,740].map((x, i) => (
          <g key={i} opacity="0.35">
            <rect x={x+12} y={100+i%4*20} width={6} height={180-i%4*20} fill="#010a04"/>
            <ellipse cx={x+15} cy={90+i%4*20} rx={20+i%3*8} ry={35+i%4*10} fill="#021a08"/>
          </g>
        ))}
        {/* Front trees (darker) */}
        {[0,70,150,250,350,440,530,620,700,770].map((x, i) => (
          <g key={i} opacity="0.75">
            <rect x={x+15} y={60+i%3*15} width={8} height={220-i%3*15} fill="#010602"/>
            <ellipse cx={x+19} cy={50+i%3*15} rx={25+i%4*10} ry={45+i%3*12} fill="#011404"/>
          </g>
        ))}
        {/* Forest floor */}
        <ellipse cx="400" cy="280" rx="450" ry="20" fill="#010a03" opacity="0.8"/>
      </svg>
      {/* Firefly particles */}
      {[12,28,43,58,72,85,18,35,62,78].map((x, i) => (
        <div key={i} style={{
          position: "absolute", left: `${x}%`,
          top: `${25 + (i % 5) * 10}%`,
          width: 3, height: 3, borderRadius: "50%",
          background: "#86efac",
          boxShadow: "0 0 6px #86efac",
          animation: `firefly ${3+i*0.5}s ${i*0.4}s ease-in-out infinite alternate`,
          opacity: 0,
        }} />
      ))}
      {/* Moonbeam shaft */}
      <div style={{
        position: "absolute", top: 0, left: "46%", width: "8%", height: "60%",
        background: "linear-gradient(180deg, #ffffff08 0%, transparent 100%)",
        transform: "skewX(-5deg)",
      }} />
      <style>{`@keyframes firefly{0%{opacity:0;transform:translate(0,0)}40%{opacity:0.9}100%{opacity:0;transform:translate(${12}px,-15px)}}`}</style>
    </div>
  );
}

// ── Gordon (City) ──────────────────────────────────────────────────────────
function GordonBg() {
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(180deg, #020810 0%, #050d18 40%, #080f14 100%)",
      }} />
      {/* City skyline */}
      <svg style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "60%" }}
        viewBox="0 0 800 240" preserveAspectRatio="none">
        {/* Buildings far */}
        {[
          {x:0,w:60,h:140},{x:55,w:40,h:100},{x:90,w:50,h:170},{x:135,w:35,h:120},
          {x:165,w:70,h:160},{x:230,w:45,h:110},{x:270,w:55,h:190},{x:320,w:40,h:130},
          {x:355,w:80,h:150},{x:430,w:50,h:180},{x:475,w:40,h:110},{x:510,w:60,h:200},
          {x:565,w:45,h:140},{x:605,w:70,h:170},{x:670,w:50,h:120},{x:715,w:55,h:190},
          {x:765,w:40,h:150},
        ].map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={240-b.h} width={b.w} height={b.h} fill={i%3===0?"#050d18":"#030a12"} />
            {/* Windows */}
            {Array.from({length: Math.floor(b.h/18)}, (_, r) =>
              Array.from({length: Math.floor(b.w/14)}, (_, c) => (
                <rect key={`${r}-${c}`} x={b.x+4+c*14} y={240-b.h+6+r*18} width={6} height={8}
                  fill="#1d4ed8" opacity={Math.random()>0.4?0.6:0.1}/>
              ))
            )}
            {/* Antenna */}
            {i%4===2 && <rect x={b.x+b.w/2-1} y={240-b.h-15} width={2} height={15} fill="#0a1428"/>}
            {i%4===2 && <circle cx={b.x+b.w/2} cy={240-b.h-16} r="2" fill="#ef4444" opacity="0.9">
              <animate attributeName="opacity" values="0.9;0.1;0.9" dur="1.5s" repeatCount="indefinite"/>
            </circle>}
          </g>
        ))}
        {/* Ground road */}
        <rect x="0" y="232" width="800" height="8" fill="#050d18"/>
        <line x1="0" y1="236" x2="800" y2="236" stroke="#1d4ed8" strokeWidth="0.5" strokeDasharray="20,15" opacity="0.3"/>
      </svg>
      {/* Smog/mist overlay */}
      <div style={{
        position: "absolute", bottom: "35%", left: 0, right: 0, height: "20%",
        background: "linear-gradient(transparent, #030c1840, transparent)",
      }} />
      {/* Distant glow */}
      <div style={{
        position: "absolute", bottom: "55%", left: "50%", transform: "translateX(-50%)",
        width: "40%", height: 2,
        background: "radial-gradient(ellipse, #1d4ed840 0%, transparent 100%)",
        filter: "blur(8px)",
      }} />
      <Stars count={25} opacity={0.25} />
    </div>
  );
}

// ── Heist ──────────────────────────────────────────────────────────────────
function HeistBg() {
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at 50% 50%, #0f0302 0%, #080100 50%, #010000 100%)",
      }} />
      {/* Museum grid pattern */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.06 }}
        viewBox="0 0 100 100" preserveAspectRatio="none">
        {Array.from({length:11},(_,i)=>(
          <line key={`v${i}`} x1={i*10} y1="0" x2={i*10} y2="100" stroke="#ef4444" strokeWidth="0.3"/>
        ))}
        {Array.from({length:11},(_,i)=>(
          <line key={`h${i}`} x1="0" y1={i*10} x2="100" y2={i*10} stroke="#ef4444" strokeWidth="0.3"/>
        ))}
      </svg>
      {/* Alarm light sweep */}
      <div style={{
        position: "absolute", top: "-20%", left: "20%",
        width: "60%", height: "60%",
        background: "conic-gradient(from 0deg, transparent 0deg, #ef444408 30deg, transparent 60deg)",
        animation: "alarmSweep 3s linear infinite",
        transformOrigin: "center bottom",
      }} />
      {/* Red alarm flashes at corners */}
      {["top:8px;left:8px","top:8px;right:8px","bottom:8px;left:8px","bottom:8px;right:8px"].map((pos, i) => (
        <div key={i} style={{
          position: "absolute", ...(Object.fromEntries(pos.split(";").map(p=>p.split(":")))),
          width: 10, height: 10, borderRadius: "50%",
          background: "#ef4444",
          boxShadow: "0 0 12px #ef4444",
          animation: `alarmBlink 0.9s ${i*0.22}s ease-in-out infinite alternate`,
        }} />
      ))}
      {/* Display case glow for weapons */}
      <div style={{
        position: "absolute", top: "30%", left: "50%", transform: "translate(-50%,-50%)",
        width: 160, height: 80,
        background: "radial-gradient(ellipse, #7c3aed20 0%, transparent 70%)",
        border: "1px solid #7c3aed18",
        borderRadius: 8,
        animation: "weaponGlow 2s ease-in-out infinite alternate",
      }} />
      <style>{`
        @keyframes alarmSweep{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}
        @keyframes alarmBlink{0%{opacity:0.2;box-shadow:0 0 4px #ef4444}100%{opacity:1;box-shadow:0 0 20px #ef4444}}
        @keyframes weaponGlow{0%{opacity:0.5}100%{opacity:1}}
      `}</style>
    </div>
  );
}

// ── Main export ────────────────────────────────────────────────────────────
export function SceneBackground({ sceneId }: SceneBackgroundProps) {
  switch (sceneId) {
    case "library":   return <LibraryBg />;
    case "mountain":  return <MountainBg />;
    case "cave":      return <CaveBg />;
    case "training":  return <TrainingBg />;
    case "gordon":    return <GordonBg />;
    case "heist":     return <HeistBg />;
    default:          return null;
  }
}
