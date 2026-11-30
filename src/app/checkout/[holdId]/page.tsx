import { CheckoutView } from "@/features/booking/components/checkout-view";

export const dynamic = "force-dynamic";

interface CheckoutPageProps {
	params: Promise<{ holdId: string }>;
}

export default async function CheckoutPage({ params }: CheckoutPageProps) {
	const { holdId } = await params;

	return (
		<main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
			<CheckoutView holdId={holdId} />
		</main>
	);
}
