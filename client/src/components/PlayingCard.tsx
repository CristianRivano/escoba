import type { CSSProperties } from "react";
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

const spriteColumns: Record<number, number> = {
  1: 0,
  2: 1,
  3: 2,
  4: 3,
  5: 4,
  6: 5,
  7: 6,
  10: 7,
  11: 8,
  12: 9,
};
const spriteRows: Record<string, number> = { oros: 0, copas: 1, espadas: 2, bastos: 3 };

export default function PlayingCard({ card, hidden = false, selected = false, compact = false, disabled = false, onClick }: PlayingCardProps) {
  const style = card && !hidden
    ? ({
        "--sprite-x": `${(spriteColumns[card.rank] / 9) * 100}%`,
        "--sprite-y": `${(spriteRows[card.suit] / 3) * 100}%`,
      } as CSSProperties)
    : undefined;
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
      style={style}
    >
      {hidden ? (
        <span className="card-back-mark" aria-hidden="true"><span>✦</span><i>✦</i><b>✦</b></span>
      ) : (
        <span className="card-sprite" aria-hidden="true" />
      )}
      {selected && <span className="card-select-mark" aria-hidden="true">✓</span>}
    </button>
  );
}
