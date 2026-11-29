import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "CinemaSeat | Inicio",
  description: "Tu lugar en el cine. Una POC educativa de reserva de entradas de cine.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="dark font-sans">
      <body>{children}</body>
    </html>
  );
}
