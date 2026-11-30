import { randomBytes } from "node:crypto";

// 32 caracteres exactos (sin 0, O, 1, I) -> bitmask 0x1f sin sesgo de módulo.
const CONFIRMATION_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

export function generateConfirmationCode(): string {
	const bytes = randomBytes(CODE_LENGTH);
	let suffix = "";
	for (let i = 0; i < CODE_LENGTH; i++) {
		const byte = bytes[i] ?? 0;
		suffix += CONFIRMATION_ALPHABET[byte & 31] ?? "A";
	}
	return `CS-${suffix}`;
}
