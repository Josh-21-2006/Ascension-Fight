import { Card, CardType } from "./types";

let cardIdCounter = 0;

function makeCard(type: CardType, value: number): Card {
  return { id: `card-${++cardIdCounter}`, type, value };
}

// Build a shuffled deck
export function buildDeck(): Card[] {
  const cards: Card[] = [];
  
  // ATK cards: values 1-4
  for (let i = 0; i < 8; i++) cards.push(makeCard("atk", Math.floor(Math.random() * 4) + 1));
  // DEF cards: values 1-3
  for (let i = 0; i < 8; i++) cards.push(makeCard("def", Math.floor(Math.random() * 3) + 1));
  // MOV cards: values 1-2
  for (let i = 0; i < 8; i++) cards.push(makeCard("mov", Math.floor(Math.random() * 2) + 1));
  // HP cards: restore HP (value = HP restored, 2 normally, 4 on greymon tile)
  for (let i = 0; i < 8; i++) cards.push(makeCard("hp", 2));
  
  // Shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  
  return cards;
}

export function drawCards(deck: Card[], count: number): { drawn: Card[]; remaining: Card[] } {
  const drawn = deck.slice(0, count);
  const remaining = deck.slice(count);
  return { drawn, remaining };
}

export function getCardLabel(card: Card): string {
  switch (card.type) {
    case "atk": return `ATK +${card.value}`;
    case "def": return `DEF +${card.value}`;
    case "mov": return `MOV +${card.value}`;
    case "hp": return `HP +${card.value}`;
  }
}

export function getCardColor(type: CardType): string {
  switch (type) {
    case "atk": return "#ef4444"; // red
    case "def": return "#3b82f6"; // blue
    case "mov": return "#22c55e"; // green
    case "hp": return "#f59e0b"; // amber
  }
}
