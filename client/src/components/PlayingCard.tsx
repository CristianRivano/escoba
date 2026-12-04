import type { CardData } from "@/lib/escoba";
import { rankName } from "@/lib/escoba";

type PlayingCardProps = {
  card?: CardData;
  hidden?: boolean;
  selected?: boolean;
  compact?: boolean;
  showValue?: boolean;
  disabled?: boolean;
  onClick?: () => void;
};

export default function PlayingCard({ card, hidden = false, selected = false, compact = false, showValue = false, disabled = false, onClick }: PlayingCardProps) {
  const label = card ? `${rankName(card.rank)} de ${card.suit}` : "Carta";
  const accessibleLabel = hidden ? "Carta boca abajo" : `${label}${showValue && card ? `, vale ${card.points} puntos` : ""}`;

  return (
    <button
      type="button"
      aria-label={accessibleLabel}
      aria-pressed={selected}
      title={accessibleLabel}
      disabled={disabled || hidden || !card}
      onClick={onClick}
      className={`playing-card${hidden ? " playing-card--back" : ""}${selected ? " is-selected" : ""}${compact ? " is-compact" : ""}${onClick ? " is-actionable" : ""}`}
    >
      {hidden ? (
        <span className="card-back-mark" aria-hidden="true"><span>✦</span><i>✦</i><b>✦</b></span>
      ) : (
        <img className="card-sprite" src={`${import.meta.env.BASE_URL}cards/${card!.suit}-${card!.rank}.webp`} alt="" draggable={false} />
      )}
      {!hidden && card && showValue && <span className="card-point-value">{card.points}</span>}
      {selected && <span className="card-select-mark" aria-hidden="true">✓</span>}
    </button>
  );
}
