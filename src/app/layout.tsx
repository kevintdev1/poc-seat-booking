import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { AppHeader } from "@/shared/components/layout/app-header";
import "./globals.css";

export const metadata: Metadata = {
	title: "CinemaSeat — Reserva de Entradas",
	description:
		"Cartelera, horarios en Guayaquil y reserva de asientos en tiempo real en CinemaSeat.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="es">
			<body className="min-h-dvh overflow-x-clip antialiased">
				<AppHeader />
				<div id="contenido-principal">{children}</div>
				<Toaster richColors position="top-right" />
			</body>
		</html>
	);
}
