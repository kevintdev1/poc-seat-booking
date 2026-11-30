import { Film } from "lucide-react";
import Link from "next/link";

export function AppHeader() {
	return (
		<>
			<a
				href="#contenido-principal"
				className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring"
			>
				Saltar al contenido principal
			</a>
			<header className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur">
				<div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
					<Link
						href="/"
						className="inline-flex items-center gap-2.5 rounded-md py-1 text-lg font-semibold tracking-tight text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>
						<span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
							<Film className="h-4 w-4" aria-hidden="true" />
						</span>
						<span>CinemaSeat</span>
					</Link>
					<nav aria-label="Navegación principal" className="flex items-center gap-4 text-sm">
						<Link
							href="/"
							className="rounded-md px-2.5 py-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							Cartelera
						</Link>
						<span className="hidden text-xs text-muted-foreground sm:inline">
							Guayaquil (UTC-5) · USD
						</span>
					</nav>
				</div>
			</header>
		</>
	);
}
