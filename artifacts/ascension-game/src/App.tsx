import React, { useState } from "react";
import { LoreScreen } from "@/components/LoreScreen";
import { CharacterSelectScreen } from "@/components/CharacterSelectScreen";
import { GamePage } from "@/pages/GamePage";
import { CharClass, GameMode } from "@/game/types";

type Screen = "lore" | "select" | "game";

interface StartConfig {
  toneriPicks: CharClass[];
  kolanPicks: CharClass[];
  mode: GameMode;
}

function App() {
  const [screen, setScreen] = useState<Screen>("lore");
  const [config, setConfig] = useState<StartConfig | null>(null);

  const handleLoreDone = () => setScreen("select");

  const handleSelectDone = (toneriPicks: CharClass[], kolanPicks: CharClass[], mode: GameMode) => {
    setConfig({ toneriPicks, kolanPicks, mode });
    setScreen("game");
  };

  const handleRestart = () => {
    setConfig(null);
    setScreen("select");
  };

  if (screen === "lore") return <LoreScreen onContinue={handleLoreDone} />;
  if (screen === "select") return <CharacterSelectScreen onConfirm={handleSelectDone} />;
  if (screen === "game" && config) {
    return (
      <GamePage
        toneriPicks={config.toneriPicks}
        kolanPicks={config.kolanPicks}
        gameMode={config.mode}
        onRestart={handleRestart}
      />
    );
  }
  return null;
}

export default App;
