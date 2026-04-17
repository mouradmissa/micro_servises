import React from "react";
import Link from "next/link";

export const Header: React.FC = () => {
  return (
    <header className="border-b border-border bg-background">
      <div className="px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Microservices Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Tickets, équipes, SLA, base de connaissances &amp; contrats clients
          </p>
        </div>
        <nav className="flex flex-wrap gap-4 text-sm">
          <Link
            href="/"
            className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
          >
            Accueil
          </Link>
          <Link
            href="/clients"
            className="text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
          >
            Clients &amp; contrats
          </Link>
        </nav>
      </div>
    </header>
  );
};
