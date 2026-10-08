import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Big_Shoulders } from "next/font/google";
import "./globals.css";

const cartel = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin", "latin-ext"],
  weight: ["700", "800", "900"],
});

const cuerpo = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
});

const codigo = Atkinson_Hyperlegible_Mono({
  variable: "--font-atkinson-mono",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Huarango · Programa en español",
    template: "%s · Huarango",
  },
  description:
    "Huarango es un pseudolenguaje en español con un compilador hecho en PLY. Escribe INICIO, SI, MIENTRAS e imprimir, ejecútalo y mira cómo lo entiende el compilador.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${cartel.variable} ${cuerpo.variable} ${codigo.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
