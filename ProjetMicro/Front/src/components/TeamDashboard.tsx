"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Users, ChevronDown, ChevronRight, UserPlus, ClipboardList } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

import type { Ticket } from "@/types/ticket";
import type { Team, User } from "@/types/users";
import {
  TICKET_STATUS_OPTIONS,
  isTicketDoneStatus,
  isTicketInProgressStatus,
  isTicketOpenLikeStatus,
  ticketsForTeam,
} from "@/lib/ticket-status";
import { useAssignUserToTicket, useUpdateTicketStatus } from "@/services/usersTeamsApi";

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

function TicketStats({ tickets }: { tickets: Ticket[] }) {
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
          <span className="w-2 h-2 rounded-full bg-blue-500" /> Ouverts: <strong>{open}</strong>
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

function TeamTicketsPanel({
  team,
  users,
  tickets,
  ticketsLoading,
}: {
  team: Team;
  users: User[];
  tickets: Ticket[];
  ticketsLoading: boolean;
}) {
  const assignUserM = useAssignUserToTicket();
  const updateStatusM = useUpdateTicketStatus();

  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [selectedUserId, setSelectedUserId] = useState("");

  const teamUsers = users.filter((u) => String(u.team?.id ?? "") === String(team.id));

  const handleAssignUser = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setSelectedUserId(ticket.assignedUserId ? String(ticket.assignedUserId) : "");
    setAssignDialogOpen(true);
  };

  const handleAssignSubmit = async () => {
    if (!selectedTicket || !selectedUserId) return;
    const member = teamUsers.find((u) => String(u.id) === selectedUserId);
    if (!member) {
      toast.error("Membre introuvable dans cette equipe");
      return;
    }
    const ticketId = Number(selectedTicket.id);
    const userId = Number(selectedUserId);
    if (!Number.isFinite(ticketId) || ticketId < 1 || !Number.isFinite(userId) || userId < 1) {
      toast.error("ID ticket ou utilisateur invalide");
      return;
    }
    try {
      await assignUserM.mutateAsync({
        ticketId,
        userId,
        userName: member.name,
      });
      toast.success("Utilisateur assigne au ticket");
      setAssignDialogOpen(false);
      setSelectedTicket(null);
    } catch (e) {
      toast.error((e as Error).message || "Erreur");
    }
  };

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
      <TicketStats tickets={tickets} />

      {tickets.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">
          Aucun ticket assigne a cette equipe. Assignez une equipe au ticket depuis l&apos;onglet Tickets (menu du ticket).
        </p>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="w-16">ID</TableHead>
                <TableHead>Titre</TableHead>
                <TableHead className="w-24">Priorite</TableHead>
                <TableHead className="w-32">Statut</TableHead>
                <TableHead className="w-44">Assigne a</TableHead>
                <TableHead className="min-w-[220px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets.map((ticket) => (
                <TableRow key={ticket.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-sm text-muted-foreground">{ticket.id}</TableCell>
                  <TableCell className="font-medium">{ticket.title}</TableCell>
                  <TableCell><PriorityBadge priority={ticket.priority} /></TableCell>
                  <TableCell><StatusBadge status={ticket.status} /></TableCell>
                  <TableCell>
                    {ticket.assignedUserName ? (
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <span className="text-sm">{ticket.assignedUserName}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">Non assigne</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-1.5 h-8 text-xs"
                        onClick={() => handleAssignUser(ticket)}
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Assigner a un membre
                      </Button>
                      <Select
                        value={ticket.status?.trim() ? ticket.status : "OPEN"}
                        onValueChange={(val) => handleStatusChange(ticket, val)}
                        disabled={updateStatusM.isPending}
                      >
                        <SelectTrigger className="h-8 text-xs w-[200px]">
                          <SelectValue placeholder="Statut" />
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
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assigner un membre de l&apos;equipe</DialogTitle>
            <DialogDescription>
              Ticket #{selectedTicket?.id} — {selectedTicket?.title}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium">Utilisateur</label>
              <Select value={selectedUserId || undefined} onValueChange={setSelectedUserId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Choisir un membre de l&apos;equipe..." />
                </SelectTrigger>
                <SelectContent>
                  {teamUsers.length === 0 ? (
                    <SelectItem value="__none__" disabled>
                      Aucun utilisateur dans cette equipe (onglet Utilisateurs)
                    </SelectItem>
                  ) : (
                    teamUsers.map((u) => (
                      <SelectItem key={u.id} value={String(u.id)}>
                        {u.name} — {u.role}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAssignDialogOpen(false)}>Annuler</Button>
            <Button
              type="button"
              onClick={handleAssignSubmit}
              disabled={!selectedUserId || teamUsers.length === 0 || assignUserM.isPending}
            >
              {assignUserM.isPending ? "Assignation..." : "Assigner"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface TeamDashboardProps {
  teams: Team[];
  users: User[];
  /** Liste globale des tickets (meme source que l&apos;onglet Tickets) — mise a jour dynamique. */
  allTickets: Ticket[];
  ticketsLoading?: boolean;
  isLoading?: boolean;
}

export function TeamDashboard({
  teams,
  users,
  allTickets,
  ticketsLoading = false,
  isLoading,
}: TeamDashboardProps) {
  const [expandedTeams, setExpandedTeams] = useState<Set<number>>(new Set());
  const didInitExpand = useRef(false);

  const toggleTeam = (teamId: number) => {
    setExpandedTeams((prev) => {
      const next = new Set(prev);
      if (next.has(teamId)) next.delete(teamId);
      else next.add(teamId);
      return next;
    });
  };

  const countByTeam = useMemo(() => {
    const m = new Map<number, number>();
    for (const t of teams) {
      m.set(t.id, ticketsForTeam(allTickets, t.id).length);
    }
    return m;
  }, [teams, allTickets]);

  useEffect(() => {
    if (didInitExpand.current || teams.length === 0) return;
    didInitExpand.current = true;
    setExpandedTeams(new Set(teams.map((t) => t.id)));
  }, [teams]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (teams.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <ClipboardList className="w-12 h-12 text-muted-foreground mb-4" />
        <p className="text-lg font-medium">Aucune equipe</p>
        <p className="text-sm text-muted-foreground mt-1">Creez des equipes pour voir le dashboard.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Les tickets sont ceux dont l&apos;equipe est assignee (champ equipe du ticket). Les modifications se mettent a jour tout de suite apres assignation ou changement de statut.
      </p>
      {teams.map((team) => {
        const isExpanded = expandedTeams.has(team.id);
        const teamUserCount = users.filter((u) => String(u.team?.id ?? "") === String(team.id)).length;
        const ticketCount = countByTeam.get(team.id) ?? 0;
        const teamTickets = ticketsForTeam(allTickets, team.id);

        return (
          <Card key={team.id} className="overflow-hidden">
            <CardHeader
              className="cursor-pointer hover:bg-muted/30 transition-colors py-4"
              onClick={() => toggleTeam(team.id)}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  {isExpanded ? (
                    <ChevronDown className="w-5 h-5 text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
                  )}
                  <CardTitle className="text-lg">{team.name}</CardTitle>
                  <Badge variant="secondary" className="gap-1">
                    <Users className="w-3 h-3" /> {teamUserCount} membre(s)
                  </Badge>
                  <Badge variant="default" className="bg-primary/90">
                    {ticketCount} ticket{ticketCount !== 1 ? "s" : ""}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(team.skills ?? []).map((s) => (
                    <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
                  ))}
                </div>
              </div>
            </CardHeader>
            {isExpanded && (
              <CardContent className="pt-0">
                <TeamTicketsPanel
                  team={team}
                  users={users}
                  tickets={teamTickets}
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
