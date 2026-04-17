"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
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
import {
  deleteContrat,
  getClient,
  getContratsForClient,
} from "@/services/contratClientApi";
import type { Client, Contrat } from "@/types/contrat-client";

export default function ClientContratsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [contrats, setContrats] = useState<Contrat[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, list] = await Promise.all([
        getClient(id),
        getContratsForClient(id),
      ]);
      setClient(c);
      setContrats(list);
    } catch (e) {
      toast.error((e as Error)?.message ?? "Chargement impossible");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async (contratId: number) => {
    if (!confirm("Supprimer ce contrat ?")) return;
    try {
      await deleteContrat(contratId);
      setContrats((prev) => prev.filter((c) => c.id !== contratId));
      toast.success("Contrat supprimé");
    } catch (e) {
      toast.error((e as Error)?.message ?? "Suppression impossible");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="px-6 py-6 space-y-6">
        <Button
          type="button"
          variant="link"
          className="px-0 h-auto text-muted-foreground"
          onClick={() => router.push("/clients")}
        >
          ← Retour aux clients
        </Button>

        {loading || !client ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : (
          <>
            <div className="rounded-lg border bg-muted/40 px-5 py-4">
              <h2 className="text-lg font-semibold">Client #{client.id}</h2>
              <p className="text-sm text-muted-foreground mt-1">
                SLA :{" "}
                <span className="font-medium text-foreground">
                  {client.slaType}
                </span>
                {" · "}
                Délai :{" "}
                <span className="font-medium text-foreground">
                  {client.responseTime} h
                </span>
              </p>
            </div>

            <div className="flex justify-between items-center gap-4 flex-wrap">
              <h3 className="text-lg font-semibold">
                Contrats ({contrats.length})
              </h3>
              <Button asChild>
                <Link href={`/clients/${id}/contrat/new`}>
                  + Nouveau contrat
                </Link>
              </Button>
            </div>

            {contrats.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Aucun contrat pour ce client.
              </p>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Nom</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contrats.map((contrat) => (
                      <TableRow key={contrat.id}>
                        <TableCell>{contrat.id}</TableCell>
                        <TableCell className="font-medium">
                          {contrat.name}
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button size="sm" variant="outline" asChild>
                            <Link href={`/contrat/${contrat.id}/edit`}>
                              Modifier
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => void handleDelete(contrat.id)}
                          >
                            Supprimer
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
