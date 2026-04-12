"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { User as UserIcon, ChevronDown, ChevronRight, ClipboardList, CheckCircle2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

import type { Ticket } from "@/types/ticket";
import type { User } from "@/types/users";
import {
  TICKET_STATUS_OPTIONS,
  isTicketDoneStatus,
  isTicketInProgressStatus,
  isTicketOpenLikeStatus,
  ticketsForAssignedUser,
} from "@/lib/ticket-status";
import { useUpdateTicketStatus } from "@/services/usersTeamsApi";

const PRIORITY_COLORS: Record<string, string> = {
  HAUTE: "bg-red-100 text-red-800 border-red-300",
  MOYENNE: "bg-yellow-100 text-yellow-800 border-yellow-300",
  BASSE: "bg-green-100 text-green-800 border-green-300",
};

function statusBadgeClass(status: string) {
  if (isTicketDoneStatus(status)) return "bg-green-100 text-green-800 border-green-300";
  if (isTicketInProgressStatus(status)) return "bg-purple-100 text-purple-800 border-purple-300";
  if (isTicketOpenLikeStatus(status)) return "bg-blue-100 text-blue-800 border-blue-300";
  return "bg-gray-100 text-gray-800 border-gray-300";
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold border ${statusBadgeClass(status)}`}>
      {status.replace(/_/g, " ") || "—"}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold border ${PRIORITY_COLORS[priority] || "bg-gray-100 text-gray-800 border-gray-300"}`}>
      {priority}
    </span>
  );
}

function UserStats({ tickets }: { tickets: Ticket[] }) {
  const total = tickets.length;
  if (total === 0) return null;

  const closed = tickets.filter((t) => isTicketDoneStatus(t.status)).length;
  const inProgress = tickets.filter((t) => isTicketInProgressStatus(t.status)).length;
  const open = tickets.filter((t) => isTicketOpenLikeStatus(t.status)).length;
  const progress = Math.round((closed / total) * 100);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-blue-500" /> A faire: <strong>{open}</strong>
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-purple-500" /> En cours: <strong>{inProgress}</strong>
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-green-500" /> Termines: <strong>{closed}</strong>
        </span>
        <span className="text-muted-foreground">Total: {total}</span>
      </div>
      <div className="flex items-center gap-3">
        <Progress value={progress} className="flex-1" />
        <span className="text-sm font-medium min-w-[3rem] text-right">{progress}%</span>
      </div>
    </div>
  );
}

function UserTicketsPanel({
  tickets,
  ticketsLoading,
}: {
  tickets: Ticket[];
  ticketsLoading: boolean;
}) {
  const updateStatusM = useUpdateTicketStatus();

  const handleStatusChange = async (ticket: Ticket, newStatus: string) => {
    try {
      await updateStatusM.mutateAsync({
        ticketId: Number(ticket.id),
        status: newStatus,
      });
      toast.success(`Statut mis a jour: ${newStatus}`);
    } catch (e) {
      toast.error((e as Error).message || "Erreur");
    }
  };

  const handleMarkDone = async (ticket: Ticket) => {
    try {
      await updateStatusM.mutateAsync({
        ticketId: Number(ticket.id),
        status: "RESOLVED",
      });
      toast.success("Ticket marque comme termine");
    } catch (e) {
      toast.error((e as Error).message || "Erreur");
    }
  };

  if (ticketsLoading) {
    return (
      <div className="flex justify-center py-6">
        <Spinner />
      </div>
    );
  }

  const unknownStatusInList = (s: string) =>
    !TICKET_STATUS_OPTIONS.some((o) => o.value === s) && s.trim().length > 0;

  return (
    <div className="space-y-4">
      <UserStats tickets={tickets} />

      {tickets.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">
          Aucun ticket assigne a cet utilisateur. Assignez-le depuis le dashboard equipe ou par responsable.
        </p>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="w-16">ID</TableHead>
                <TableHead>Titre</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-24">Priorite</TableHead>
                <TableHead className="w-28">Statut</TableHead>
                <TableHead className="w-24">Equipe</TableHead>
                <TableHead className="min-w-[240px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets.map((ticket) => {
                const done = isTicketDoneStatus(ticket.status);
                return (
                  <TableRow key={ticket.id} className={`hover:bg-muted/30 ${done ? "opacity-80" : ""}`}>
                    <TableCell className="font-mono text-sm text-muted-foreground">{ticket.id}</TableCell>
                    <TableCell className="font-medium">{ticket.title}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{ticket.description}</TableCell>
                    <TableCell><PriorityBadge priority={ticket.priority} /></TableCell>
                    <TableCell><StatusBadge status={ticket.status} /></TableCell>
                    <TableCell className="text-sm">
                      {ticket.teamId ? `#${ticket.teamId}` : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        {!done && (
                          <Button
                            type="button"
                            variant="default"
                            size="sm"
                            className="gap-1.5 h-8 text-xs bg-green-600 hover:bg-green-700"
                            onClick={() => handleMarkDone(ticket)}
                            disabled={updateStatusM.isPending}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Terminer
                          </Button>
                        )}
                        <Select
                          value={ticket.status?.trim() ? ticket.status : "OPEN"}
                          onValueChange={(val) => handleStatusChange(ticket, val)}
                          disabled={updateStatusM.isPending}
                        >
                          <SelectTrigger className="h-8 text-xs w-[200px]">
                            <SelectValue placeholder="Changer le statut" />
                          </SelectTrigger>
                          <SelectContent>
                            {unknownStatusInList(ticket.status) && (
                              <SelectItem value={ticket.status}>{ticket.status} (actuel)</SelectItem>
                            )}
                            {TICKET_STATUS_OPTIONS.map((o) => (
                              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {done && (
                          <Badge variant="secondary" className="gap-1 text-green-700 shrink-0">
                            <CheckCircle2 className="w-3 h-3" /> Termine
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

interface UserDashboardProps {
  users: User[];
  allTickets: Ticket[];
  ticketsLoading?: boolean;
  isLoading?: boolean;
}

export function UserDashboard({
  users,
  allTickets,
  ticketsLoading = false,
  isLoading,
}: UserDashboardProps) {
  const [expandedUsers, setExpandedUsers] = useState<Set<number>>(new Set());
  const didInitExpand = useRef(false);

  const toggleUser = (userId: number) => {
    setExpandedUsers((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const countByUser = useMemo(() => {
    const m = new Map<number, number>();
    for (const u of users) {
      m.set(u.id, ticketsForAssignedUser(allTickets, u.id).length);
    }
    return m;
  }, [users, allTickets]);

  useEffect(() => {
    if (didInitExpand.current || users.length === 0) return;
    didInitExpand.current = true;
    setExpandedUsers(new Set(users.map((u) => u.id)));
  }, [users]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <ClipboardList className="w-12 h-12 text-muted-foreground mb-4" />
        <p className="text-lg font-medium">Aucun utilisateur</p>
        <p className="text-sm text-muted-foreground mt-1">Creez des utilisateurs pour voir le dashboard.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Tickets ou vous etes assigne comme responsable (assignation depuis le dashboard equipe). Vous pouvez changer le statut a tout moment, y compris rouvrir un ticket termine.
      </p>
      {users.map((user) => {
        const isExpanded = expandedUsers.has(user.id);
        const userTickets = ticketsForAssignedUser(allTickets, user.id);
        const n = countByUser.get(user.id) ?? 0;

        return (
          <Card key={user.id} className="overflow-hidden">
            <CardHeader
              className="cursor-pointer hover:bg-muted/30 transition-colors py-4"
              onClick={() => toggleUser(user.id)}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  {isExpanded ? (
                    <ChevronDown className="w-5 h-5 text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
                  )}
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <UserIcon className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{user.name}</CardTitle>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <Badge variant="outline">{user.role}</Badge>
                  {user.team?.name && (
                    <Badge variant="secondary">{user.team.name}</Badge>
                  )}
                  <Badge variant="default" className="bg-primary/90">
                    {n} ticket{n !== 1 ? "s" : ""}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(user.skills ?? []).map((s) => (
                    <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
                  ))}
                </div>
              </div>
            </CardHeader>
            {isExpanded && (
              <CardContent className="pt-0">
                <UserTicketsPanel
                  tickets={userTickets}
                  ticketsLoading={!!ticketsLoading}
                />
              </CardContent>
            )}
          </Card>
        );
      })}
    </div>
  );
}
