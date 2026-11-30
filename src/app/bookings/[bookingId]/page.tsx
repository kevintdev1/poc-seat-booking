import { BookingReceiptView } from "@/features/booking/components/booking-receipt-view";

export const dynamic = "force-dynamic";

interface BookingPageProps {
	params: Promise<{ bookingId: string }>;
}

export default async function BookingPage({ params }: BookingPageProps) {
	const { bookingId } = await params;

	return (
		<main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
			<BookingReceiptView bookingId={bookingId} />
		</main>
	);
}
