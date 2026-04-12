import type { Metadata } from "next";
import "./globals.css";
import { RootLayoutClient } from "./layout-client";

export const metadata: Metadata = {
  title: "Équipes & Utilisateurs",
  description: "Gestion des équipes et des utilisateurs",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="font-sans antialiased">
        <RootLayoutClient>{children}</RootLayoutClient>
      </body>
    </html>
  );
}
