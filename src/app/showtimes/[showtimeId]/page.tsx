import { withAppDatabase } from "@/db/app-db";
import { SeatMapView } from "@/features/seats/components/seat-map-view";
import { SqliteShowtimeRepository } from "@/features/showtimes/repositories/sqlite-showtime.repository";
import { ShowtimeService } from "@/features/showtimes/services/showtime.service";
import { ErrorRecoveryAlert } from "@/shared/components/feedback/error-recovery-alert";
import { getServerConfig } from "@/shared/config/env";
import { DomainError, type ErrorCode } from "@/shared/errors/domain-error";

export const dynamic = "force-dynamic";

interface ShowtimePageProps {
	params: Promise<{ showtimeId: string }>;
}

export default async function ShowtimePage({ params }: ShowtimePageProps) {
	const { showtimeId } = await params;
	const config = getServerConfig();

	let notFoundError: { code: ErrorCode; message: string } | null = null;
	try {
		withAppDatabase((db) => {
			const service = new ShowtimeService(new SqliteShowtimeRepository(db));
			service.getShowtimeRoom(showtimeId, null);
		}, config);
	} catch (error) {
		if (error instanceof DomainError) {
			notFoundError = { code: error.code, message: error.message };
		} else {
			notFoundError = {
				code: "DATABASE_UNAVAILABLE",
				message: "No fue posible cargar la sala en este momento.",
			};
		}
	}

	return (
		<main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
			{notFoundError ? (
				<div className="mx-auto max-w-4xl space-y-4">
					<h1 className="text-2xl font-bold text-foreground">Selección de asientos</h1>
					<ErrorRecoveryAlert
						code={notFoundError.code}
						message={notFoundError.message}
						actionHref="/"
						actionLabel="Volver a la cartelera"
					/>
				</div>
			) : (
				<SeatMapView
					showtimeId={showtimeId}
					syncIntervalMs={config.availabilitySyncIntervalMs}
					maxSeats={config.maxSeatsPerReservation}
				/>
			)}
		</main>
	);
}
