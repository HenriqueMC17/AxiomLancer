import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { ConvexClientProvider } from "@/components/providers/convex-client-provider";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata = {
  title: "AxiomLancer - Motor Financeiro Autônomo (7Keys)",
  description:
    "Plataforma SaaS de gestão financeira, faturamento autônomo e cobrança preditiva para freelancers e microagências. Desenvolvido por 7Keys.",
  icons: {
    icon: "/logo-emblem.png",
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`dark ${geistSans.variable} ${geistMono.variable}`}>
      <body className={geistSans.className}>
        <ConvexClientProvider>
          {children}
        </ConvexClientProvider>
        <Toaster position="top-right" richColors theme="dark" />
      </body>
    </html>
  );
}
