import { Check, Circle, Clock, X } from "lucide-react";

export function SeatLegend() {
	return (
		<ul
			aria-label="Leyenda de estados de asiento"
			className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card/70 px-4 py-3 text-xs text-foreground sm:gap-5"
		>
			<li className="flex items-center gap-2">
				<span
					aria-hidden="true"
					className="flex h-6 w-6 items-center justify-center rounded border border-emerald-400/70 bg-emerald-950/50 text-emerald-300"
				>
					<Circle className="h-3 w-3" />
				</span>
				<span>Disponible</span>
			</li>
			<li className="flex items-center gap-2">
				<span
					aria-hidden="true"
					className="flex h-6 w-6 items-center justify-center rounded border border-primary bg-primary text-primary-foreground"
				>
					<Check className="h-3.5 w-3.5 stroke-[3]" />
				</span>
				<span>Seleccionado (tuyo)</span>
			</li>
			<li className="flex items-center gap-2">
				<span
					aria-hidden="true"
					className="flex h-6 w-6 items-center justify-center rounded border border-dashed border-amber-400 bg-amber-950/60 text-amber-200"
				>
					<Clock className="h-3.5 w-3.5" />
				</span>
				<span>Bloqueado temporal</span>
			</li>
			<li className="flex items-center gap-2">
				<span
					aria-hidden="true"
					className="flex h-6 w-6 items-center justify-center rounded border border-border bg-secondary text-muted-foreground"
				>
					<X className="h-3.5 w-3.5" />
				</span>
				<span>Ocupado</span>
			</li>
		</ul>
	);
}
