"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  deleteClient,
  getClients,
  getSlaConseille,
} from "@/services/contratClientApi";
import type { Client } from "@/types/contrat-client";

function slaBadgeClass(sla: string) {
  const u = sla?.toUpperCase() ?? "";
  if (u.includes("GOLD")) return "bg-amber-500 hover:bg-amber-600";
  if (u.includes("SILVER")) return "bg-slate-500 hover:bg-slate-600";
  return "bg-amber-800 hover:bg-amber-900";
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [slaMap, setSlaMap] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getClients();
      setClients(data);
    } catch (e) {
      toast.error((e as Error)?.message ?? "Impossible de charger les clients");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async (id: number) => {
    if (!confirm("Supprimer ce client ?")) return;
    try {
      await deleteClient(id);
      setClients((prev) => prev.filter((c) => c.id !== id));
      toast.success("Client supprimé");
    } catch (e) {
      toast.error((e as Error)?.message ?? "Suppression impossible");
    }
  };

  const handleSla = async (id: number) => {
    try {
      const sla = await getSlaConseille(id);
      setSlaMap((prev) => ({ ...prev, [id]: sla }));
    } catch (e) {
      toast.error((e as Error)?.message ?? "SLA indisponible");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="px-6 py-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold">Clients</h2>
          <Button asChild>
            <Link href="/clients/new">+ Nouveau client</Link>
          </Button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : clients.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun client.</p>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Type SLA</TableHead>
                  <TableHead>Délai de réponse</TableHead>
                  <TableHead>SLA conseillé</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell>{client.id}</TableCell>
                    <TableCell>
                      <Badge className={slaBadgeClass(client.slaType)}>
                        {client.slaType}
                      </Badge>
                    </TableCell>
                    <TableCell>{client.responseTime} h</TableCell>
                    <TableCell className="max-w-[280px]">
                      {slaMap[client.id] ? (
                        <span className="text-sm text-green-600 dark:text-green-400">
                          {slaMap[client.id]}
                        </span>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleSla(client.id)}
                        >
                          Voir SLA
                        </Button>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button size="sm" variant="secondary" asChild>
                          <Link href={`/clients/${client.id}/contrat`}>
                            Contrats
                          </Link>
                        </Button>
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/clients/${client.id}/edit`}>
                            Modifier
                          </Link>
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => void handleDelete(client.id)}
                        >
                          Supprimer
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
