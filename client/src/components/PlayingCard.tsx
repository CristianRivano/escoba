import type { CardData } from "@/lib/escoba";
import { rankName } from "@/lib/escoba";

type PlayingCardProps = {
  card?: CardData;
  hidden?: boolean;
  selected?: boolean;
  compact?: boolean;
  disabled?: boolean;
  onClick?: () => void;
};

export default function PlayingCard({ card, hidden = false, selected = false, compact = false, disabled = false, onClick }: PlayingCardProps) {
  const label = card ? `${rankName(card.rank)} de ${card.suit}` : "Carta";

  return (
    <button
      type="button"
      aria-label={hidden ? "Carta boca abajo" : label}
      aria-pressed={selected}
      title={hidden ? "Carta boca abajo" : label}
      disabled={disabled || hidden || !card}
      onClick={onClick}
      className={`playing-card${hidden ? " playing-card--back" : ""}${selected ? " is-selected" : ""}${compact ? " is-compact" : ""}${onClick ? " is-actionable" : ""}`}
    >
      {hidden ? (
        <span className="card-back-mark" aria-hidden="true"><span>✦</span><i>✦</i><b>✦</b></span>
      ) : (
        <img className="card-sprite" src={`/cards/${card!.suit}-${card!.rank}.webp`} alt="" draggable={false} />
      )}
      {selected && <span className="card-select-mark" aria-hidden="true">✓</span>}
    </button>
  );
}
