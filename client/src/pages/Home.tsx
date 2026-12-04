import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Coins,
  Crown,
  Footprints,
  Gem,
  Layers3,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import PlayingCard from "@/components/PlayingCard";
import {
  cardLabel,
  combinationsThatMake15,
  computerMove,
  createGame,
  handTotals,
  playCard,
  possibleSum,
  TARGET_SCORE,
  type Difficulty,
  type GameState,
  type Side,
} from "@/lib/escoba";

function useSound(enabled: boolean) {
  return useCallback((frequency = 630) => {
    if (!enabled) return;
    try {
      const AudioContextClass = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const volume = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(0.045, context.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.14);
      oscillator.connect(volume);
      volume.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.15);
      oscillator.onended = () => void context.close();
    } catch {
      // El juego sigue funcionando aunque el dispositivo no permita audio.
    }
  }, [enabled]);
}

function Avatar({ side, active = false }: { side: Side; active?: boolean }) {
  return (
    <div className={`avatar${side === "human" ? " avatar--human" : ""}${active ? " avatar--active" : ""}`}>
      {side === "cpu" ? <Bot size={19} /> : <span>J</span>}
      {active && <i className="avatar-status" />}
    </div>
  );
}

export default function Home() {
  const [game, setGame] = useState<GameState>(() => createGame());
  const [difficulty, setDifficulty] = useState<Difficulty>("Normal");
  const [soundOn, setSoundOn] = useState(true);
  const [selectedHand, setSelectedHand] = useState<string | null>(null);
  const [selectedTable, setSelectedTable] = useState<string[]>([]);
  const [rulesOpen, setRulesOpen] = useState(false);
  const playSound = useSound(soundOn);

  const chosenCard = game.hands.human.find((card) => card.id === selectedHand);
  const selectedTableCards = game.table.filter((card) => selectedTable.includes(card.id));
  const validCombos = chosenCard ? combinationsThatMake15(chosenCard, game.table) : [];
  const sum = possibleSum(chosenCard, game.table, selectedTable);
  const isValidCapture = Boolean(chosenCard && selectedTable.length && sum === 15);
  const mustCapture = validCombos.length > 0;
  const canDiscard = Boolean(chosenCard && selectedTable.length === 0 && !mustCapture);
  const totals = handTotals(game);
  const myTurn = game.turn === "human" && game.status === "playing";

  useEffect(() => {
    if (game.status !== "playing" || game.turn !== "cpu") return;
    const timer = window.setTimeout(() => {
      setGame((current) => computerMove(current, difficulty));
      setSelectedHand(null);
      setSelectedTable([]);
      playSound(540);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [game, difficulty, playSound]);

  function toggleHand(id: string) {
    if (!myTurn) return;
    playSound(500);
    setSelectedHand((current) => (current === id ? null : id));
    setSelectedTable([]);
  }

  function toggleTable(id: string) {
    if (!myTurn || !chosenCard) return;
    const alreadySelected = selectedTable.includes(id);
    const next = alreadySelected ? selectedTable.filter((item) => item !== id) : [...selectedTable, id];
    const nextSum = possibleSum(chosenCard, game.table, next);
    if (nextSum > 15) return;
    setSelectedTable(next);
    playSound(alreadySelected ? 450 : 670);
  }

  function confirmPlay() {
    if (!selectedHand || !myTurn) return;
    if (!isValidCapture && !canDiscard) return;
    const next = playCard(game, "human", selectedHand, selectedTable);
    if (next === game) return;
    setGame(next);
    setSelectedHand(null);
    setSelectedTable([]);
    playSound(next.notice.includes("Escoba") ? 820 : 590);
  }

  function restart() {
    setGame(createGame());
    setSelectedHand(null);
    setSelectedTable([]);
    playSound(720);
  }

  function nextHand() {
    setGame((current) => createGame(current.score, current.round + 1));
    setSelectedHand(null);
    setSelectedTable([]);
    playSound(710);
  }

  const actionLabel = isValidCapture ? "Capturar con 15" : canDiscard ? "Dejar en la mesa" : "Elige una captura de 15";
  const statusLine = game.status === "match-over"
    ? game.notice
    : game.status === "hand-over"
      ? "Mano terminada · la siguiente empieza contigo"
      : game.turn === "cpu"
        ? "La IA está pensando…"
        : chosenCard
          ? mustCapture
            ? `Encuentra la suma de 15 · suma actual ${sum}`
            : "No hay captura posible · deja tu carta en la mesa"
          : "Elige una carta de tu mano para comenzar";

  return (
    <div className="app-shell">
      <aside className="side-rail">
        <a className="brand" href="#inicio" aria-label="Escoba, inicio">
          <span className="brand-stamp"><Footprints size={21} strokeWidth={1.8} /></span>
          <span className="brand-name">mesa<span>de oro</span></span>
        </a>
        <div className="rail-label">TU MESA</div>
        <div className="rail-game rail-game--active"><span className="rail-game-dot" />Escoba<span className="rail-live">EN JUEGO</span></div>
        <div className="rail-label rail-label--second">A MANO</div>
        <button className="rail-link" type="button" onClick={() => setRulesOpen(true)}><BookOpen size={16} />Cómo jugar</button>
        <div className="rail-bottom">
          <div className="rail-mini-ornament"><span>♧</span><i>✦</i><b>♢</b></div>
          <div className="rail-quote">Una buena mano<br />siempre encuentra<br />su camino.</div>
          <div className="rail-version">ES · PARTIDA LOCAL</div>
        </div>
      </aside>

      <main className="main-content" id="inicio">
        <header className="topbar">
          <div className="breadcrumbs"><span>JUEGOS DE MESA</span><ChevronRight size={12} /><b>ESCOBA</b></div>
          <div className="topbar-actions">
            <button className="icon-button" type="button" onClick={() => setRulesOpen(true)} aria-label="Ver reglas" title="Reglas"><CircleHelp size={17} /></button>
            <span className="topbar-divider" />
            <button className="sound-toggle" type="button" onClick={() => setSoundOn((value) => !value)} aria-pressed={soundOn}>
              {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}<span>Sonido</span><i className={soundOn ? "toggle-dot is-on" : "toggle-dot"} />
            </button>
          </div>
        </header>

        <div className="game-layout">
          <section className="game-column">
            <div className="game-heading">
              <div>
                <div className="eyebrow"><span className="eyebrow-rule" />EL CLÁSICO ESPAÑOL</div>
                <h1>Escoba<span className="title-period">.</span></h1>
                <p className="game-subtitle">Una partida tranquila. Una mesa llena de posibilidades.</p>
              </div>
              <div className="round-chip"><span className="round-chip-icon"><Gem size={16} /></span><span><small>MANO</small><b>{String(game.round).padStart(2, "0")}</b></span><span className="round-chip-line" /><span className="round-chip-score">A {TARGET_SCORE}</span></div>
            </div>

            <div className={`opponent-strip${game.turn === "cpu" && game.status === "playing" ? " opponent-strip--active" : ""}`}>
              <div className="player-info"><Avatar side="cpu" active={game.turn === "cpu" && game.status === "playing"} /><div><div className="player-name">La casa <span className="player-level">IA {difficulty}</span></div><div className="player-caption">{game.turn === "cpu" && game.status === "playing" ? "Está pensando su jugada" : "Tu contrincante"}</div></div></div>
              <div className="opponent-hand" aria-label={`${game.hands.cpu.length} cartas en la mano de la IA`}>
                {game.hands.cpu.map((card, index) => <span className="mini-card-back" key={card.id} style={{ transform: `rotate(${(index - (game.hands.cpu.length - 1) / 2) * 3}deg)`, zIndex: index + 1 }}><span>✦</span></span>)}
              </div>
              <div className="score-mini"><span>PUNTOS</span><b>{game.score.cpu}</b></div>
            </div>

            <section className="felt-table" aria-label="Mesa de juego">
              <div className="felt-texture" aria-hidden="true" />
              <div className="table-topline"><span><i /> MESA DE JUEGO</span><div className="table-deck-count"><Layers3 size={13} /> MAZO <b>{game.deck.length}</b></div></div>
              <div className="deck-fan" aria-hidden="true"><span /><span /><span className="deck-top"><i>✦</i></span></div>
              <div className="table-center">
                <div className="table-hint">{game.table.length ? "SOBRE LA MESA" : "MESA LIMPIA"}<span>{game.table.length ? `${game.table.length} CARTAS` : "UNA ESCOBA"}</span></div>
                {game.table.length ? (
                  <div className="table-cards">
                    {game.table.map((card) => (
                      <div className="table-card-slot" key={card.id}>
                        <PlayingCard card={card} selected={selectedTable.includes(card.id)} disabled={!myTurn || !chosenCard} onClick={() => toggleTable(card.id)} />
                        {selectedTable.includes(card.id) && <span className="table-selected-check"><Check size={11} /></span>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-table-mark"><span>✧</span><small>LISTA PARA JUGAR</small></div>
                )}
              </div>
              <div className="table-footer"><span><Sparkles size={13} /> La mesa suma <b>{game.table.reduce((value, card) => value + card.points, 0)}</b></span><span className="last-action">{game.events[0]}</span></div>
            </section>

            <div className="turn-banner" aria-live="polite">
              <span className={`turn-gem${game.turn === "cpu" && game.status === "playing" ? " turn-gem--muted" : ""}`}>{game.turn === "cpu" && game.status === "playing" ? <Bot size={16} /> : <Sparkles size={15} />}</span>
              <span className="turn-copy">{statusLine}</span>
              {game.status === "playing" && game.turn === "human" && <span className="turn-pill">TU TURNO</span>}
            </div>

            <div className={`human-strip${myTurn ? " human-strip--active" : ""}`}>
              <div className="human-player">
                <Avatar side="human" active={myTurn} />
                <div><div className="player-name">Tú <span className="you-label">(mano)</span></div><div className="player-caption">{game.hands.human.length} cartas · {totals.humanCards} capturadas · {game.brooms.human} escobas</div></div>
                <div className="human-score"><span>PUNTOS</span><b>{game.score.human}</b></div>
              </div>
              <div className="hand-cards" aria-label="Tu mano">
                {game.hands.human.length ? game.hands.human.map((card, index) => (
                  <PlayingCard key={card.id} card={card} selected={selectedHand === card.id} disabled={!myTurn} onClick={() => toggleHand(card.id)} />
                )) : <span className="empty-hand">{game.status === "playing" ? "Repartiendo la próxima mano…" : "Sin cartas en la mano"}</span>}
              </div>
            </div>

            <div className="play-controls">
              <div className="selection-note">
                <div className="selection-math" aria-live="polite">
                  <span className="math-label">SUMATORIA · OBJETIVO 15</span>
                  <span className="math-equation">
                    {chosenCard ? <>
                      <b>{chosenCard.points}</b>
                      {selectedTableCards.map((card) => <span className="math-operand" key={card.id}><i>+</i><b>{card.points}</b></span>)}
                      <i>=</i><strong className={isValidCapture ? "math-total is-exact" : "math-total"}>{sum}</strong><small>/ 15</small>
                    </> : <span className="math-empty">Selecciona tu carta para empezar</span>}
                  </span>
                </div>
              </div>
              <button className="play-button" type="button" onClick={confirmPlay} disabled={!myTurn || (!isValidCapture && !canDiscard)}>
                <span>{actionLabel}</span><ChevronRight size={17} />
              </button>
            </div>
            {selectedHand && mustCapture && !isValidCapture && <p className="capture-tip">Tu {cardLabel(chosenCard!)} necesita combinarse con cartas de la mesa para sumar exactamente 15.</p>}

            <div className="table-footnote"><span><Clock3 size={13} /> PARTIDA LOCAL</span><span>La suerte favorece a quien sabe contar.</span><button type="button" onClick={restart}><RotateCcw size={13} />Nueva partida</button></div>
          </section>

          <aside className="score-column">
            <div className="score-card">
              <div className="score-card-heading"><span className="section-overline">LA PARTIDA</span><button className="score-reset" type="button" onClick={restart} title="Reiniciar partida" aria-label="Reiniciar partida"><RotateCcw size={14} /></button></div>
              <div className="score-goal"><span>GANA QUIEN LLEGUE A</span><b>{TARGET_SCORE}<small> pts</small></b></div>
              <div className="goal-track"><i style={{ width: `${Math.min((game.score.human / TARGET_SCORE) * 100, 100)}%` }} /><span /></div>
              <div className="score-row"><span><span className="score-dot score-dot--human" />Tú</span><b>{game.score.human}</b></div>
              <div className="score-row"><span><span className="score-dot score-dot--cpu" />La casa</span><b>{game.score.cpu}</b></div>
              <div className="score-card-divider" />
              <div className="section-overline hand-score-label">EN ESTA MANO</div>
              <div className="mini-stats">
                <div className="mini-stat"><Layers3 size={14} /><span>Cartas</span><b>{totals.humanCards}<i>–</i>{totals.cpuCards}</b></div>
                <div className="mini-stat"><Coins size={14} /><span>Oros</span><b>{totals.humanCoins}<i>–</i>{totals.cpuCoins}</b></div>
                <div className="mini-stat"><Footprints size={14} /><span>Escobas</span><b>{game.brooms.human}<i>–</i>{game.brooms.cpu}</b></div>
              </div>
            </div>

            <div className="scoring-card">
              <div className="section-overline">PUNTÚA LA MANO</div>
              <div className="scoring-line"><span className="scoring-icon"><Layers3 size={14} /></span><span>Más cartas</span><b>+1</b></div>
              <div className="scoring-line"><span className="scoring-icon"><Coins size={14} /></span><span>Más oros</span><b>+1</b></div>
              <div className="scoring-line"><span className="scoring-icon scoring-icon--gold">7</span><span>Siete de oros</span><b>+1</b></div>
              <div className="scoring-line"><span className="scoring-icon"><Crown size={14} /></span><span>Primera</span><b>+1</b></div>
              <div className="scoring-line"><span className="scoring-icon"><Sparkles size={14} /></span><span>Cada Escoba</span><b>+1</b></div>
              <button type="button" className="rules-link" onClick={() => setRulesOpen(true)}>Ver reglas y valores <ChevronRight size={14} /></button>
            </div>

            <div className="difficulty-card">
              <div className="difficulty-title"><span className="difficulty-icon"><Bot size={16} /></span><div><div>Juegas contra</div><b>La casa</b></div></div>
              <label htmlFor="difficulty">DIFICULTAD</label>
              <select id="difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty)}>
                <option>Fácil</option><option>Normal</option><option>Experta</option>
              </select>
              <p>La casa nunca juega dos veces igual.</p>
            </div>

            <div className="event-card">
              <div className="section-overline">ÚLTIMAS JUGADAS <span className="event-count">{game.events.length}</span></div>
              <div className="event-list">{game.events.slice(0, 3).map((event, index) => <div className="event-line" key={`${index}-${event}`}><span className={index === 0 ? "event-dot is-latest" : "event-dot"} />{event}</div>)}</div>
            </div>
          </aside>
        </div>

        <footer className="page-footer"><span><span className="footer-spark">✦</span> HECHA PARA UNA BUENA SOBREMESA</span><span>Baraja española · Suma 15 · Buena suerte</span></footer>
      </main>

      {(game.status === "hand-over" || game.status === "match-over") && (
        <div className="modal-backdrop result-backdrop" role="presentation">
          <section className="dialog-card result-dialog" role="dialog" aria-modal="true" aria-labelledby="result-title">
            <button type="button" className="dialog-close" onClick={restart} aria-label="Cerrar"><X size={17} /></button>
            <span className="result-icon">{game.status === "match-over" ? <Trophy size={28} /> : <Crown size={28} />}</span>
            <div className="eyebrow result-eyebrow">{game.status === "match-over" ? "PARTIDA TERMINADA" : `MANO ${String(game.round).padStart(2, "0")} TERMINADA`}</div>
            <h2 id="result-title">{game.status === "match-over" ? (game.score.human >= TARGET_SCORE ? "¡La mesa es tuya!" : "La casa se lleva la partida") : "Se cuentan los puntos."}</h2>
            <p>{game.status === "match-over" ? game.notice : `Sumas ${game.handPoints.human} ${game.handPoints.human === 1 ? "punto" : "puntos"} esta mano; la casa, ${game.handPoints.cpu}. Vas ${game.score.human} a ${game.score.cpu}.`}</p>
            <div className="result-scores"><div><span>TÚ</span><b>{game.score.human}</b></div><i>—</i><div><span>LA CASA</span><b>{game.score.cpu}</b></div></div>
            {game.status === "hand-over" ? <button className="play-button result-button" type="button" onClick={nextHand}>Jugar la mano {game.round + 1}<ChevronRight size={17} /></button> : <button className="play-button result-button" type="button" onClick={restart}>Otra partida <RotateCcw size={16} /></button>}
          </section>
        </div>
      )}

      {rulesOpen && (
        <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setRulesOpen(false); }}>
          <section className="dialog-card rules-dialog" role="dialog" aria-modal="true" aria-labelledby="rules-title">
            <button type="button" className="dialog-close" onClick={() => setRulesOpen(false)} aria-label="Cerrar reglas"><X size={17} /></button>
            <div className="eyebrow result-eyebrow">GUÍA DE LA MESA</div>
            <h2 id="rules-title">¿Cómo se juega?</h2>
            <p className="rules-lede">Juega una carta de tu mano. Si su valor, junto con una o varias cartas de la mesa, suma exactamente <b>15</b>, las capturas.</p>
            <div className="rules-list">
              <div><span>01</span><p><b>Haz quince.</b> Las figuras valen 8 (sota), 9 (caballo) y 10 (rey). Si no puedes capturar, dejas una carta en la mesa.</p></div>
              <div><span>02</span><p><b>Haz Escoba.</b> Si tu captura limpia la mesa, consigues una Escoba: vale 1 punto al final de la mano.</p></div>
              <div><span>03</span><p><b>Cuenta la mano.</b> Suma 1 punto por más cartas, más oros, el siete de oros y la mejor primera. Cada empate se queda sin punto.</p></div>
              <div><span>04</span><p><b>Llega a 15.</b> Las cartas se reparten de tres en tres hasta agotar la baraja; gana la partida quien alcanza primero 15 puntos.</p></div>
            </div>
            <button className="play-button rules-dismiss" type="button" onClick={() => setRulesOpen(false)}>Entendido <Check size={16} /></button>
          </section>
        </div>
      )}
    </div>
  );
}
