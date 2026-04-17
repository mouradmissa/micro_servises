"use client";

import React, { useMemo, useState, useEffect } from "react";
import { toast } from "sonner";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  useSlaInstances,
  useBreachedSlas,
  useSlaRules,
  useInitializeSla,
  useCompleteSla,
} from "@/services/slaApi";
import type { Priority, Ticket } from "@/types/ticket";

interface SlaPanelProps {
  enabled: boolean;
  /** Tickets chargés par le dashboard (GET /tickets) — même liste que l’onglet Tickets */
  tickets: Ticket[];
  ticketsLoading: boolean;
}

const PRIORITIES: Priority[] = ["HAUTE", "MOYENNE", "BASSE"];

export function SlaPanel({ enabled, tickets, ticketsLoading }: SlaPanelProps) {
  const { data: instances = [], isLoading: loadingInst } = useSlaInstances(enabled);
  const { data: breached = [], isLoading: loadingBreached } = useBreachedSlas(enabled);
  const { data: rules = [], isLoading: loadingRules } = useSlaRules(enabled);
  const initM = useInitializeSla();
  const completeM = useCompleteSla();

  const [selectedTicketId, setSelectedTicketId] = useState<string>("");
  const [priority, setPriority] = useState<Priority>("MOYENNE");

  const ticketById = useMemo(() => {
    const m = new Map<string, Ticket>();
    for (const t of tickets) m.set(t.id, t);
    return m;
  }, [tickets]);

  const selectedTicket = selectedTicketId ? ticketById.get(selectedTicketId) : undefined;

  useEffect(() => {
    if (selectedTicket) {
      setPriority(selectedTicket.priority);
    }
  }, [selectedTicket]);

  useEffect(() => {
    if (selectedTicketId && !ticketById.has(selectedTicketId)) {
      setSelectedTicketId("");
    }
  }, [selectedTicketId, ticketById]);

  const loading = loadingInst || loadingBreached || loadingRules;

  const ticketLabel = (id: number) => {
    const t = ticketById.get(String(id));
    return t ? `#${id} — ${t.title}` : `#${id}`;
  };

  const handleInit = async () => {
    if (!selectedTicketId.trim()) {
      toast.error("Choisissez un ticket");
      return;
    }
    const ticketId = Number(selectedTicketId);
    if (!Number.isFinite(ticketId) || ticketId < 1) {
      toast.error("ID ticket invalide");
      return;
    }
    try {
      await initM.mutateAsync({ ticketId, priorityLevel: priority });
      toast.success("SLA initialisé");
    } catch (err) {
      toast.error(
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Erreur SLA"
      );
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold">SLA (MS3)</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Tickets alignés sur l&apos;onglet Tickets — priorité préremplie depuis le ticket.
        </p>
      </div>

      <div className="rounded-md border p-4 space-y-3 max-w-2xl">
        <h3 className="font-medium">Initialiser un SLA</h3>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="space-y-1 min-w-[260px] flex-1">
            <label className="text-sm text-muted-foreground">Ticket</label>
            <Select
              value={selectedTicketId || undefined}
              onValueChange={setSelectedTicketId}
              disabled={!enabled || ticketsLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder={ticketsLoading ? "Chargement des tickets…" : "Choisir un ticket"} />
              </SelectTrigger>
              <SelectContent>
                {tickets.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    #{t.id} — {t.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-sm text-muted-foreground">Priorité (SLA)</label>
            <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            disabled={!enabled || initM.isPending || !selectedTicketId || ticketsLoading}
            onClick={() => void handleInit()}
          >
            {initM.isPending ? <Spinner className="w-4 h-4" /> : "Créer SLA"}
          </Button>
        </div>
        {!ticketsLoading && tickets.length === 0 && (
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Aucun ticket : créez-en un dans l&apos;onglet Tickets.
          </p>
        )}
      </div>

      <div>
        <h3 className="font-medium mb-2">SLA en retard ({breached.length})</h3>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Ticket</TableHead>
                <TableHead>Priorité</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Échéance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground">
                    Chargement...
                  </TableCell>
                </TableRow>
              ) : breached.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground">
                    Aucun SLA dépassé
                  </TableCell>
                </TableRow>
              ) : (
                breached.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>{s.id}</TableCell>
                    <TableCell className="max-w-[240px] truncate" title={ticketLabel(s.ticketId)}>
                      {ticketLabel(s.ticketId)}
                    </TableCell>
                    <TableCell>{s.priorityLevel}</TableCell>
                    <TableCell>{s.status}</TableCell>
                    <TableCell>{s.deadline ? new Date(s.deadline).toLocaleString() : "—"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div>
        <h3 className="font-medium mb-2">Toutes les instances ({instances.length})</h3>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Ticket</TableHead>
                <TableHead>Priorité</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Risque</TableHead>
                <TableHead className="w-[120px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground">
                    Chargement...
                  </TableCell>
                </TableRow>
              ) : instances.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground">
                    Aucune instance
                  </TableCell>
                </TableRow>
              ) : (
                instances.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>{s.id}</TableCell>
                    <TableCell className="max-w-[240px] truncate" title={ticketLabel(s.ticketId)}>
                      {ticketLabel(s.ticketId)}
                    </TableCell>
                    <TableCell>{s.priorityLevel}</TableCell>
                    <TableCell>{s.status}</TableCell>
                    <TableCell>{s.riskLevel}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!enabled || completeM.isPending || s.status === "COMPLETED"}
                        onClick={() => {
                          void completeM.mutateAsync(s.id).then(
                            () => toast.success("SLA terminé"),
                            (err) =>
                              toast.error(
                                err && typeof err === "object" && "message" in err
                                  ? String((err as { message: unknown }).message)
                                  : "Erreur"
                              )
                          );
                        }}
                      >
                        Terminer
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div>
        <h3 className="font-medium mb-2">Règles SLA ({rules.length})</h3>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Priorité</TableHead>
                <TableHead>Réponse (min)</TableHead>
                <TableHead>Résolution (min)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground">
                    Chargement...
                  </TableCell>
                </TableRow>
              ) : rules.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground">
                    Aucune règle
                  </TableCell>
                </TableRow>
              ) : (
                rules.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.id}</TableCell>
                    <TableCell>{r.priorityLevel}</TableCell>
                    <TableCell>{r.responseTimeMinutes}</TableCell>
                    <TableCell>{r.resolutionTimeMinutes}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
