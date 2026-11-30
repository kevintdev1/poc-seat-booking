import type { DatabaseSync } from "node:sqlite";

export const SCHEMA_DDL = `
CREATE TABLE IF NOT EXISTS movies (
	id TEXT PRIMARY KEY,
	title TEXT NOT NULL,
	title_normalized TEXT NOT NULL,
	synopsis TEXT NOT NULL,
	genres_json TEXT NOT NULL,
	duration_minutes INTEGER NOT NULL CHECK(duration_minutes > 0),
	rating TEXT NOT NULL,
	formats_json TEXT NOT NULL,
	poster_url TEXT,
	status TEXT NOT NULL CHECK(status IN ('ACTIVA', 'INACTIVA'))
);

CREATE INDEX IF NOT EXISTS idx_movies_status_title
	ON movies (status, title_normalized, id);

CREATE TABLE IF NOT EXISTS auditoriums (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	default_format TEXT NOT NULL CHECK(default_format IN ('2D', '3D', 'IMAX')),
	rows_count INTEGER NOT NULL CHECK(rows_count > 0),
	cols_count INTEGER NOT NULL CHECK(cols_count > 0)
);

CREATE TABLE IF NOT EXISTS seats (
	id TEXT PRIMARY KEY,
	auditorium_id TEXT NOT NULL REFERENCES auditoriums(id) ON DELETE CASCADE,
	row_label TEXT NOT NULL,
	col_number INTEGER NOT NULL CHECK(col_number > 0),
	code TEXT NOT NULL,
	category TEXT NOT NULL CHECK(category IN ('ESTANDAR', 'PREFERENCIAL', 'VIP')),
	surcharge_cents INTEGER NOT NULL CHECK(surcharge_cents >= 0),
	UNIQUE(auditorium_id, code),
	UNIQUE(auditorium_id, row_label, col_number)
);

CREATE TABLE IF NOT EXISTS showtimes (
	id TEXT PRIMARY KEY,
	movie_id TEXT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
	auditorium_id TEXT NOT NULL REFERENCES auditoriums(id) ON DELETE CASCADE,
	starts_at_ms INTEGER NOT NULL,
	format TEXT NOT NULL CHECK(format IN ('2D', '3D', 'IMAX')),
	base_price_cents INTEGER NOT NULL CHECK(base_price_cents >= 0),
	format_surcharge_cents INTEGER NOT NULL CHECK(format_surcharge_cents >= 0),
	status TEXT NOT NULL CHECK(status IN ('DISPONIBLE', 'AGOTADA', 'FINALIZADA', 'CANCELADA'))
);

CREATE INDEX IF NOT EXISTS idx_showtimes_movie_starts
	ON showtimes (movie_id, starts_at_ms);

CREATE TABLE IF NOT EXISTS client_sessions (
	id TEXT PRIMARY KEY,
	created_at_ms INTEGER NOT NULL,
	last_seen_at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
	id TEXT PRIMARY KEY,
	session_id TEXT NOT NULL REFERENCES client_sessions(id) ON DELETE CASCADE,
	showtime_id TEXT NOT NULL REFERENCES showtimes(id) ON DELETE CASCADE,
	status TEXT NOT NULL CHECK(status IN ('RETENIDA', 'CONFIRMADA', 'CONFIRMADA_EN_CAJA', 'EXPIRADA', 'CANCELADA')),
	payment_method TEXT CHECK(payment_method IS NULL OR payment_method IN ('DIGITAL', 'EN_CAJA')),
	total_cents INTEGER NOT NULL CHECK(total_cents >= 0),
	expires_at_ms INTEGER NOT NULL,
	confirmation_code TEXT UNIQUE,
	idempotency_key TEXT,
	idempotency_outcome TEXT,
	created_at_ms INTEGER NOT NULL,
	confirmed_at_ms INTEGER
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_session_idempotency
	ON bookings (session_id, idempotency_key)
	WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_bookings_session_status
	ON bookings (session_id, status);

CREATE TABLE IF NOT EXISTS seat_holds (
	id TEXT PRIMARY KEY,
	booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
	showtime_id TEXT NOT NULL REFERENCES showtimes(id) ON DELETE CASCADE,
	seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
	session_id TEXT NOT NULL REFERENCES client_sessions(id) ON DELETE CASCADE,
	expires_at_ms INTEGER NOT NULL,
	UNIQUE(showtime_id, seat_id)
);

CREATE INDEX IF NOT EXISTS idx_seat_holds_expires
	ON seat_holds (showtime_id, expires_at_ms);

CREATE TABLE IF NOT EXISTS booking_seats (
	booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
	showtime_id TEXT NOT NULL REFERENCES showtimes(id) ON DELETE CASCADE,
	seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
	seat_code TEXT NOT NULL,
	category TEXT NOT NULL CHECK(category IN ('ESTANDAR', 'PREFERENCIAL', 'VIP')),
	unit_price_cents INTEGER NOT NULL CHECK(unit_price_cents >= 0),
	PRIMARY KEY (booking_id, seat_id),
	UNIQUE(showtime_id, seat_id)
);

CREATE TABLE IF NOT EXISTS payment_attempts (
	id TEXT PRIMARY KEY,
	booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
	payment_method TEXT NOT NULL CHECK(payment_method IN ('DIGITAL', 'EN_CAJA')),
	outcome TEXT NOT NULL CHECK(outcome IN ('APPROVE', 'DECLINE', 'ERROR', 'ISSUE_BOX_OFFICE')),
	idempotency_key TEXT NOT NULL,
	created_at_ms INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_attempts_booking
	ON payment_attempts (booking_id, created_at_ms);

CREATE INDEX IF NOT EXISTS idx_payment_attempts_session_key
	ON payment_attempts (idempotency_key);
`;

export function ensureDatabaseSchema(db: DatabaseSync): void {
	db.exec(SCHEMA_DDL);
}
