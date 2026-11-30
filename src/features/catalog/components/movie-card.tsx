import { Clock } from "lucide-react";
import Link from "next/link";
import { MoviePoster } from "@/features/catalog/components/movie-poster";
import type { MovieSummary } from "@/features/catalog/types/catalog.types";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";

export interface MovieCardProps {
	movie: MovieSummary;
}

export function MovieCard({ movie }: MovieCardProps) {
	return (
		<article
			data-testid="movie-card"
			className="flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/50"
		>
			<div className="relative aspect-[5/7] w-full overflow-hidden bg-muted">
				<MoviePoster title={movie.title} posterUrl={movie.posterUrl} />
				<div className="absolute top-2.5 right-2.5">
					<Badge className="bg-background/90 text-foreground">{movie.rating}</Badge>
				</div>
			</div>

			<div className="flex flex-1 flex-col gap-3 p-4">
				<div className="space-y-1.5">
					<h2 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
						<Link
							href={`/movies/${movie.id}`}
							className="rounded-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							{movie.title}
						</Link>
					</h2>
					<div className="flex items-center gap-2 text-xs text-muted-foreground">
						<Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
						<span>{movie.durationMinutes} min</span>
						<span aria-hidden="true">•</span>
						<span className="truncate">{movie.genres.join(", ")}</span>
					</div>
				</div>

				<div className="mt-auto flex flex-wrap items-center gap-1.5">
					{movie.formats.map((format) => (
						<Badge key={format} variant="outline" className="text-xs">
							{format}
						</Badge>
					))}
				</div>

				<Button asChild size="sm" className="mt-1 w-full">
					<Link href={`/movies/${movie.id}`}>Ver horarios</Link>
				</Button>
			</div>
		</article>
	);
}
