import { formatPrice, formatSeatType } from "@/app/ui/lib/format";

interface SummarySeat {
  id: number;
  row: string;
  number: number;
  type: string;
  priceCents: number;
}

// Lista de asientos con precio y total (RF-016, RF-017, RF-021).
export function SeatSummary({ seats, totalCents }: { seats: SummarySeat[]; totalCents: number }) {
  return (
    <div className="mt-4">
      <ul className="divide-y divide-border border-y border-border">
        {seats.map((seat) => (
          <li key={seat.id} className="flex flex-wrap justify-between gap-2 py-3">
            <span>
              <span className="font-bold">{`Fila ${seat.row}, asiento ${seat.number}`}</span>
              <span className="text-sm text-muted-foreground">{` · ${formatSeatType(seat.type)}`}</span>
            </span>
            <span className="font-mono">{formatPrice(seat.priceCents)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex justify-between gap-2 text-lg font-bold">
        <span>Total</span>
        <span className="font-mono">{formatPrice(totalCents)}</span>
      </p>
    </div>
  );
}
