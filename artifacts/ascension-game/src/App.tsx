import React, { useState } from "react";
import { EntryScreen } from "@/components/EntryScreen";
import { LoreScreen } from "@/components/LoreScreen";
import { CharacterSelectScreen } from "@/components/CharacterSelectScreen";
import { GamePage } from "@/pages/GamePage";
import { StoryModePage } from "@/pages/StoryModePage";
import { CharClass, GameMode } from "@/game/types";

type Screen = "entry" | "lore" | "select" | "game" | "story";

interface StartConfig {
  toneriPicks: CharClass[];
  kolanPicks: CharClass[];
  mode: GameMode;
}

function App() {
  const [screen, setScreen] = useState<Screen>("entry");
  const [config, setConfig] = useState<StartConfig | null>(null);

  const handleBoardGame = () => setScreen("lore");
  const handleStoryMode = () => setScreen("story");
  const handleLoreDone = () => setScreen("select");

  const handleSelectDone = (toneriPicks: CharClass[], kolanPicks: CharClass[], mode: GameMode) => {
    setConfig({ toneriPicks, kolanPicks, mode });
    setScreen("game");
  };

  const handleRestart = () => {
    setConfig(null);
    setScreen("select");
  };

  const handleExitToEntry = () => setScreen("entry");

  if (screen === "entry") return <EntryScreen onBoardGame={handleBoardGame} onStoryMode={handleStoryMode} />;
  if (screen === "lore") return <LoreScreen onContinue={handleLoreDone} />;
  if (screen === "select") return <CharacterSelectScreen onConfirm={handleSelectDone} />;
  if (screen === "story") return <StoryModePage onExit={handleExitToEntry} />;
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
