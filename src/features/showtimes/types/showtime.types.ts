import type {
	PaymentMethod,
	ProjectionFormat,
	SeatCategory,
	SeatDisplayState,
	ShowtimeStatus,
} from "@/shared/domain/constants";

export interface ShowtimeSummary {
	id: string;
	movieId: string;
	auditoriumId: string;
	auditoriumName: string;
	startsAtMs: number;
	startsAtIso: string;
	localDate: string;
	localTime: string;
	format: ProjectionFormat;
	basePriceCents: number;
	formatSurchargeCents: number;
	capacity: number;
	availableSeats: number;
	status: ShowtimeStatus;
}

export interface MovieShowtimesResponse {
	movieId: string;
	timeZone: "America/Guayaquil";
	currency: "USD";
	serverNowMs: number;
	showtimes: ShowtimeSummary[];
}

export interface AuditoriumView {
	id: string;
	name: string;
	defaultFormat: ProjectionFormat;
	rowsCount: number;
	colsCount: number;
	capacity: number;
}

export interface SeatView {
	seatId: string;
	code: string;
	rowLabel: string;
	colNumber: number;
	category: SeatCategory;
	unitPriceCents: number;
	state: SeatDisplayState;
}

export interface ActiveHoldSummary {
	holdId: string;
	showtimeId: string;
	status: "RETENIDA";
	seatCodes: string[];
	paymentMethod: PaymentMethod | null;
	totalCents: number;
	expiresAtMs: number;
	remainingSeconds: number;
}

export interface ShowtimeRoomResponse {
	showtime: ShowtimeSummary & { movieTitle: string };
	auditorium: AuditoriumView;
	currency: "USD";
	timeZone: "America/Guayaquil";
	serverNowMs: number;
	seats: SeatView[];
	activeHold: ActiveHoldSummary | null;
}
