import { ArrowLeft, Clock } from "lucide-react";
import Link from "next/link";
import { withAppDatabase } from "@/db/app-db";
import { MoviePoster } from "@/features/catalog/components/movie-poster";
import { SqliteCatalogRepository } from "@/features/catalog/repositories/sqlite-catalog.repository";
import { CatalogService } from "@/features/catalog/services/catalog.service";
import type { MovieDetail } from "@/features/catalog/types/catalog.types";
import { MovieShowtimesList } from "@/features/showtimes/components/movie-showtimes-list";
import { SqliteShowtimeRepository } from "@/features/showtimes/repositories/sqlite-showtime.repository";
import { ShowtimeService } from "@/features/showtimes/services/showtime.service";
import type { ShowtimeSummary } from "@/features/showtimes/types/showtime.types";
import { ErrorRecoveryAlert } from "@/shared/components/feedback/error-recovery-alert";
import { Badge } from "@/shared/components/ui/badge";
import { DomainError, type ErrorCode } from "@/shared/errors/domain-error";

export const dynamic = "force-dynamic";

interface MoviePageProps {
	params: Promise<{ movieId: string }>;
}

export default async function MovieDetailPage({ params }: MoviePageProps) {
	const { movieId } = await params;

	let movie: MovieDetail | null = null;
	let showtimes: ShowtimeSummary[] = [];
	let errorState: { code: ErrorCode; message: string } | null = null;

	try {
		const loaded = withAppDatabase((db) => {
			const catalogService = new CatalogService(new SqliteCatalogRepository(db));
			const showtimeService = new ShowtimeService(new SqliteShowtimeRepository(db));
			const foundMovie = catalogService.getMovieById(movieId);
			const showtimesResp = showtimeService.listMovieShowtimes(foundMovie.id);
			return { movie: foundMovie, showtimes: showtimesResp.showtimes };
		});
		movie = loaded.movie;
		showtimes = loaded.showtimes;
	} catch (error) {
		if (error instanceof DomainError) {
			errorState = { code: error.code, message: error.message };
		} else {
			errorState = {
				code: "DATABASE_UNAVAILABLE",
				message: "No fue posible cargar el detalle de la película.",
			};
		}
	}

	if (errorState || !movie) {
		return (
			<main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
				<h1 className="text-2xl font-bold text-foreground">Detalle de película</h1>
				<ErrorRecoveryAlert
					code={errorState?.code ?? "MOVIE_NOT_FOUND"}
					message={errorState?.message}
					actionHref="/"
					actionLabel="Volver a la cartelera"
				/>
			</main>
		);
	}

	return (
		<main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
			<div>
				<Link
					href="/"
					className="inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<ArrowLeft className="h-4 w-4" aria-hidden="true" />
					<span>Volver a la cartelera</span>
				</Link>
			</div>

			<section className="grid gap-6 rounded-xl border border-border bg-card p-5 sm:grid-cols-[220px_1fr] sm:p-6">
				<div className="mx-auto aspect-[5/7] w-48 overflow-hidden rounded-lg border border-border bg-muted sm:mx-0 sm:w-full">
					<MoviePoster title={movie.title} posterUrl={movie.posterUrl} />
				</div>

				<div className="flex flex-col justify-between gap-4">
					<div className="space-y-3">
						<div className="flex flex-wrap items-center gap-2">
							<Badge>{movie.rating}</Badge>
							<span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
								<Clock className="h-4 w-4" aria-hidden="true" />
								{movie.durationMinutes} minutos
							</span>
						</div>

						<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
							{movie.title}
						</h1>

						<p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
							{movie.synopsis}
						</p>
					</div>

					<div className="flex flex-wrap items-center gap-4 border-t border-border pt-4 text-sm">
						<div className="flex flex-wrap items-center gap-1.5">
							<span className="font-medium text-foreground">Géneros:</span>
							{movie.genres.map((genre) => (
								<Badge key={genre} variant="secondary">
									{genre}
								</Badge>
							))}
						</div>
						<div className="flex flex-wrap items-center gap-1.5">
							<span className="font-medium text-foreground">Formatos:</span>
							{movie.formats.map((format) => (
								<Badge key={format} variant="outline">
									{format}
								</Badge>
							))}
						</div>
					</div>
				</div>
			</section>

			<MovieShowtimesList movieId={movie.id} initialShowtimes={showtimes} />
		</main>
	);
}
