import React from "react";

export const Header: React.FC = () => {
  return (
    <header className="border-b border-border bg-background">
      <div className="px-6 py-4">
        <h1 className="text-2xl font-bold text-foreground">
          Équipes &amp; utilisateurs
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Microservice autonome — API sur le port 8082 (proxy Next{" "}
          <code className="text-xs bg-muted px-1 rounded">/api</code>)
        </p>
      </div>
    </header>
  );
};
