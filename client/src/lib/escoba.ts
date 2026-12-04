export type Suit = "oros" | "copas" | "espadas" | "bastos";
export type Side = "human" | "cpu";
export type Difficulty = "Fácil" | "Medio" | "Difícil";
export type GameStatus = "playing" | "hand-over" | "match-over";

export interface CardData {
  id: string;
  suit: Suit;
  rank: number;
  points: number;
}

export interface GameState {
  deck: CardData[];
  hands: Record<Side, CardData[]>;
  table: CardData[];
  captured: Record<Side, CardData[]>;
  brooms: Record<Side, number>;
  score: Record<Side, number>;
  turn: Side;
  lastCapturer: Side | null;
  status: GameStatus;
  round: number;
  targetScore: number;
  handPoints: Record<Side, number>;
  events: string[];
  notice: string;
}

export const SUITS: Suit[] = ["oros", "copas", "espadas", "bastos"];
export const RANKS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
export const TARGET_SCORE = 21;

export const SUIT_NAMES: Record<Suit, string> = {
  oros: "oros",
  copas: "copas",
  espadas: "espadas",
  bastos: "bastos",
};

export function rankName(rank: number) {
  return ({ 1: "As", 10: "Sota", 11: "Caballo", 12: "Rey" } as Record<number, string>)[rank] ?? String(rank);
}

export function cardLabel(card: CardData) {
  return `${rankName(card.rank)} de ${SUIT_NAMES[card.suit]}`;
}

function freshDeck(): CardData[] {
  return SUITS.flatMap((suit) =>
    RANKS.map((rank) => ({
      id: `${suit}-${rank}`,
      suit,
      rank,
      points: rank > 7 ? rank - 2 : rank,
    })),
  );
}

function shuffled<T>(items: T[]): T[] {
  const deck = [...items];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function deal(deck: CardData[]) {
  let remaining = [...deck];
  const take = (count: number) => {
    const cards = remaining.slice(0, count);
    remaining = remaining.slice(count);
    return cards;
  };
  const human = take(3);
  const cpu = take(3);
  const table = take(4);
  return { deck: remaining, human, cpu, table };
}

function dealNextHands(deck: CardData[]) {
  let remaining = [...deck];
  const take = (count: number) => {
    const cards = remaining.slice(0, count);
    remaining = remaining.slice(count);
    return cards;
  };
  const human = take(3);
  const cpu = take(3);
  return { deck: remaining, human, cpu };
}

export function createGame(score: Record<Side, number> = { human: 0, cpu: 0 }, round = 1, targetScore = TARGET_SCORE): GameState {
  const dealt = deal(shuffled(freshDeck()));
  return {
    deck: dealt.deck,
    hands: { human: dealt.human, cpu: dealt.cpu },
    table: dealt.table,
    captured: { human: [], cpu: [] },
    brooms: { human: 0, cpu: 0 },
    score,
    turn: "human",
    lastCapturer: null,
    status: "playing",
    round,
    targetScore,
    handPoints: { human: 0, cpu: 0 },
    events: ["La mesa está servida. Empiezas tú."],
    notice: "Elige una carta de tu mano.",
  };
}

export function combinationsThatMake15(card: CardData, table: CardData[]): CardData[][] {
  const answers: CardData[][] = [];
  const walk = (index: number, sum: number, selected: CardData[]) => {
    if (sum === 15) {
      answers.push(selected);
      return;
    }
    if (sum > 15) return;
    for (let i = index; i < table.length; i++) {
      walk(i + 1, sum + table[i].points, [...selected, table[i]]);
    }
  };
  walk(0, card.points, []);
  return answers;
}

function handScoring(captured: Record<Side, CardData[]>, brooms: Record<Side, number>) {
  const points = { human: brooms.human, cpu: brooms.cpu };
  const h = captured.human;
  const c = captured.cpu;
  if (h.length > c.length) points.human++;
  else if (c.length > h.length) points.cpu++;
  const hCoins = h.filter((card) => card.suit === "oros").length;
  const cCoins = c.filter((card) => card.suit === "oros").length;
  if (hCoins > cCoins) points.human++;
  else if (cCoins > hCoins) points.cpu++;
  if (h.some((card) => card.suit === "oros" && card.rank === 7)) points.human++;
  if (c.some((card) => card.suit === "oros" && card.rank === 7)) points.cpu++;
  const hSevens = h.filter((card) => card.rank === 7).length;
  const cSevens = c.filter((card) => card.rank === 7).length;
  if (hSevens === 4) points.human++;
  if (cSevens === 4) points.cpu++;
  if (hSevens > cSevens) points.human++;
  else if (cSevens > hSevens) points.cpu++;
  return points;
}

function finishHand(state: GameState, captured: Record<Side, CardData[]>, brooms: Record<Side, number>) {
  const recipient = state.lastCapturer ?? "human";
  if (state.table.length) captured[recipient] = [...captured[recipient], ...state.table];
  const handPoints = handScoring(captured, brooms);
  const score = {
    human: state.score.human + handPoints.human,
    cpu: state.score.cpu + handPoints.cpu,
  };
  const winner = score.human >= state.targetScore ? "Tú" : score.cpu >= state.targetScore ? "La IA" : null;
  const details = `Mano ${state.round} cerrada: ${handPoints.human} punto${handPoints.human === 1 ? "" : "s"} para ti y ${handPoints.cpu} para la IA.`;
  return {
    ...state,
    deck: [],
    table: [],
    hands: { human: [], cpu: [] },
    captured,
    brooms,
    handPoints,
    score,
    status: winner ? "match-over" as const : "hand-over" as const,
    notice: winner ? `¡${winner} gana la partida!` : details,
    events: [details, ...state.events].slice(0, 5),
  };
}

function continueDealing(state: GameState, acting: Side): GameState {
  const nextTurn = acting === "human" ? "cpu" : "human";
  if (state.hands.human.length || state.hands.cpu.length) return { ...state, turn: nextTurn };
  if (state.deck.length) {
    const next = dealNextHands(state.deck);
    return {
      ...state,
      deck: next.deck,
      hands: { human: next.human, cpu: next.cpu },
      table: state.table,
      turn: nextTurn,
      events: [`Se reparten tres cartas nuevas a cada lado.`, ...state.events].slice(0, 5),
      notice: nextTurn === "human" ? "Nuevas cartas. Tu turno." : "Nuevas cartas. La IA juega.",
    };
  }
  return finishHand({ ...state, turn: nextTurn }, state.captured, state.brooms);
}

export function playCard(state: GameState, side: Side, playedId: string, captureIds: string[]): GameState {
  if (state.status !== "playing" || state.turn !== side) return state;
  const played = state.hands[side].find((card) => card.id === playedId);
  if (!played) return state;
  const selected = state.table.filter((card) => captureIds.includes(card.id));
  if (selected.length !== captureIds.length) return state;
  const sum = played.points + selected.reduce((total, card) => total + card.points, 0);
  if (selected.length && sum !== 15) return state;

  const hands = { ...state.hands, [side]: state.hands[side].filter((card) => card.id !== playedId) };
  let table = [...state.table];
  const captured = { human: [...state.captured.human], cpu: [...state.captured.cpu] };
  const brooms = { ...state.brooms };
  let lastCapturer = state.lastCapturer;
  let events = [...state.events];
  let notice: string;

  if (selected.length) {
    const capturedIds = new Set(selected.map((card) => card.id));
    table = table.filter((card) => !capturedIds.has(card.id));
    captured[side] = [...captured[side], played, ...selected];
    lastCapturer = side;
    const cleared = table.length === 0;
    const finalMove = hands.human.length === 0 && hands.cpu.length === 0 && state.deck.length === 0;
    if (cleared && !finalMove) brooms[side]++;
    const actor = side === "human" ? "Tú" : "La IA";
    const line = `${actor} captura ${selected.length + 1} cartas${cleared && !finalMove ? " y hace Escoba" : cleared ? " y limpia la mesa" : ""}.`;
    events = [line, ...events].slice(0, 5);
    notice = cleared && !finalMove ? `${actor === "Tú" ? "¡Escoba!" : "La IA hizo Escoba."}` : cleared ? `${actor} limpia la mesa al final de la partida.` : `${actor} captura con 15.`;
  } else {
    table.push(played);
    notice = side === "human" ? "Carta a la mesa. Turno de la IA." : "La IA deja una carta. Te toca.";
    events = [`${side === "human" ? "Tú" : "La IA"} deja ${cardLabel(played)} en la mesa.`, ...events].slice(0, 5);
  }

  const changed = { ...state, hands, table, captured, brooms, lastCapturer, events, notice };
  return continueDealing(changed, side);
}

export function computerMove(state: GameState, difficulty: Difficulty): GameState {
  const hand = state.hands.cpu;
  const options = hand.map((card) => ({ card, combos: combinationsThatMake15(card, state.table) })).filter((entry) => entry.combos.length);
  if (!options.length) {
    const selected = difficulty === "Fácil" ? hand[Math.floor(Math.random() * hand.length)] : [...hand].sort((a, b) => b.points - a.points)[0];
    return selected ? playCard(state, "cpu", selected.id, []) : state;
  }
  const scored = options.flatMap(({ card, combos }) => combos.map((combo) => {
    const all = [card, ...combo];
    const broom = combo.length === state.table.length;
    const gold = all.filter((item) => item.suit === "oros").length;
    const settebello = all.some((item) => item.suit === "oros" && item.rank === 7);
    const score = (broom ? 60 : 0) + (settebello ? 48 : 0) + gold * 6 + combo.length * 2 + card.points * 0.2;
    return { card, combo, score };
  }));
  let choice = scored[0];
  if (difficulty === "Fácil") choice = scored[Math.floor(Math.random() * scored.length)];
  else if (difficulty === "Medio") {
    const pool = [...scored].sort((a, b) => b.score - a.score).slice(0, Math.max(1, Math.ceil(scored.length / 2)));
    choice = pool[Math.floor(Math.random() * pool.length)];
  } else choice = [...scored].sort((a, b) => b.score - a.score)[0];
  return playCard(state, "cpu", choice.card.id, choice.combo.map((card) => card.id));
}

export function handTotals(state: GameState) {
  return {
    humanCards: state.captured.human.length,
    cpuCards: state.captured.cpu.length,
    humanCoins: state.captured.human.filter((card) => card.suit === "oros").length,
    cpuCoins: state.captured.cpu.filter((card) => card.suit === "oros").length,
  };
}

export function possibleSum(card: CardData | undefined, table: CardData[], selectedIds: string[]) {
  if (!card) return 0;
  return card.points + table.filter((item) => selectedIds.includes(item.id)).reduce((sum, item) => sum + item.points, 0);
}
