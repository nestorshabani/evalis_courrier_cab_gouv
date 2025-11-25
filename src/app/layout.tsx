// src/app/layout.tsx

import type { Metadata } from "next";
import { Toaster } from "sonner";
import ReactQueryProvider from "@/providers/react-query-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Système de Gestion - Cabinet du Gouverneur",
  description:
    "Système sécurisé de suivi du personnel et gestion des correspondances",
  icons: {
    icon: "/images/logo.png",
  },
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className="antialiased font-sans">
        <ReactQueryProvider>
          <ThemeProvider>
            {children}
            <Toaster
              position="top-right"
              duration={4000}
              expand={true}
              closeButton={true}
              theme="system"
              richColors={true}
            />
          </ThemeProvider>
        </ReactQueryProvider>
      </body>
    </html>
  );
}
