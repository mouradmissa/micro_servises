"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";

import { Header } from "@/components/Header";
import { ErrorBanner } from "@/components/ErrorBanner";
import { FiltersBar } from "@/components/FiltersBar";
import { TicketTable } from "@/components/TicketTable";
import { TicketFormDialog } from "@/components/TicketFormDialog";
import { AiResultPanel } from "@/components/AiResultPanel";
import { TeamDashboard } from "@/components/TeamDashboard";
import { UserDashboard } from "@/components/UserDashboard";
import { KnowledgeBaseTab } from "@/components/KnowledgeBaseTab";
const SlaPanel = dynamic(
  () => import("@/components/SlaPanel").then((m) => m.SlaPanel),
  {
    ssr: false,
    loading: () => (
      <p className="text-sm text-muted-foreground py-4">Chargement du module SLA…</p>
    ),
  }
);

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

import type { Ticket, Priority, Status, CreateTicketRequest } from "@/types/ticket";
import type { Team, User } from "@/types/users";
import { getAccessToken, setAccessToken } from "@/lib/auth-token";

import {
  useTickets, useCreateTicket, useUpdateTicket, useDeleteTicket,
  usePrioritizeTicket, usePrioritizeAndSaveTicket, useConsensusAndSaveTicket,
} from "@/services/ticketsApi";
import {
  useTeams, useUsers,
  useCreateTeam, useUpdateTeam, useDeleteTeam,
  useCreateUser, useUpdateUser, useDeleteUser,
  useAssignTeamToTicket,
} from "@/services/usersTeamsApi";

function parseSkills(s: string): string[] {
  return s.split(",").map((x) => x.trim()).filter(Boolean);
}

const teamSchema = z.object({
  name: z.string().min(1, "Nom requis"),
  skillsStr: z.string(),
  workload: z.coerce.number().int(),
});
type TeamFormValues = z.infer<typeof teamSchema>;

const userSchema = z.object({
  name: z.string().min(1, "Nom requis"),
  email: z.string().email("Email invalide"),
  role: z.string().min(1, "Role requis"),
  skillsStr: z.string(),
  teamId: z.string(),
});
type UserFormValues = z.infer<typeof userSchema>;

export default function Dashboard() {
  // ─── Auth ───
  const [tokenActive, setTokenActive] = useState(false);
  const [tokenLoading, setTokenLoading] = useState(false);
  const [autoTokenError, setAutoTokenError] = useState<string | null>(null);
  const [manualTokenInput, setManualTokenInput] = useState("");
  const autoFetchOnce = useRef(false);
  const hasToken = tokenActive;

  const refreshToken = useCallback(async () => {
    setTokenLoading(true);
    setAutoTokenError(null);
    try {
      const r = await fetch("/api/keycloak-token");
      const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
      if (!r.ok) {
        const parts: string[] = [];
        if (typeof j.error === "string") parts.push(j.error);
        if (typeof j.hint === "string" && j.hint) parts.push(j.hint);
        setAutoTokenError(parts.length > 0 ? parts.join(" — ") : `Erreur ${r.status}`);
        return;
      }
      if (typeof j.access_token !== "string") { setAutoTokenError("Reponse Keycloak invalide."); return; }
      setAccessToken(j.access_token as string);
      setTokenActive(true);
      setManualTokenInput("");
      toast.success("Token Keycloak recupere");
    } finally {
      setTokenLoading(false);
    }
  }, []);

  useEffect(() => { if (getAccessToken().trim()) setTokenActive(true); }, []);
  useEffect(() => {
    if (getAccessToken().trim() || autoFetchOnce.current) return;
    autoFetchOnce.current = true;
    void refreshToken();
  }, [refreshToken]);

  // ─── Queries ───
  const { data: tickets = [], isLoading: loadingTickets, error: errTickets } = useTickets(hasToken);
  const { data: teams = [], isLoading: loadingTeams, error: errTeams } = useTeams(hasToken);
  const { data: users = [], isLoading: loadingUsers, error: errUsers } = useUsers(hasToken);

  // ─── Ticket mutations ───
  const createTicketM = useCreateTicket();
  const updateTicketM = useUpdateTicket();
  const deleteTicketM = useDeleteTicket();
  const prioritizeM = usePrioritizeTicket();
  const prioritizeAndSaveM = usePrioritizeAndSaveTicket();
  const consensusAndSaveM = useConsensusAndSaveTicket();
  const assignTeamM = useAssignTeamToTicket();

  // ─── Team/User mutations ───
  const createTeamM = useCreateTeam();
  const updateTeamM = useUpdateTeam();
  const deleteTeamM = useDeleteTeam();
  const createUserM = useCreateUser();
  const updateUserM = useUpdateUser();
  const deleteUserM = useDeleteUser();

  // ─── State ───
  const [apiError, setApiError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<Status | "ALL">("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [aiResult, setAiResult] = useState<any>(null);
  const [aiResultType, setAiResultType] = useState<"prioritize" | "prioritize-and-save" | "consensus">();
  const [loadingActions, setLoadingActions] = useState<Record<string, boolean>>({});

  // ─── Assign team dialog ───
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assigningTicket, setAssigningTicket] = useState<Ticket | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState("");

  // ─── Team/User form dialogs ───
  const [teamDialogOpen, setTeamDialogOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // ─── Error sync ───
  useEffect(() => {
    if (!hasToken) { setApiError(null); return; }
    const e = errTickets || errTeams || errUsers;
    if (e) setApiError((e as any).message || "Erreur de chargement");
  }, [errTickets, errTeams, errUsers, hasToken]);

  // ─── Ticket filtering ───
  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPriority = priorityFilter === "ALL" || t.priority === priorityFilter;
      const matchStatus = statusFilter === "ALL" || t.status === statusFilter;
      return matchSearch && matchPriority && matchStatus;
    });
  }, [tickets, searchQuery, priorityFilter, statusFilter]);

  // ─── Ticket handlers ───
  const handleFormSubmit = async (data: CreateTicketRequest) => {
    try {
      if (editingTicket) {
        await updateTicketM.mutateAsync({ id: editingTicket.id, data });
        toast.success("Ticket mis a jour");
      } else {
        await createTicketM.mutateAsync(data);
        toast.success("Ticket cree");
      }
      setFormOpen(false);
    } catch (err) { toast.error((err as any).message || "Erreur"); }
  };

  const handleDelete = async (id: string) => {
    try {
      setLoadingActions((p) => ({ ...p, [`delete-${id}`]: true }));
      await deleteTicketM.mutateAsync(id);
      toast.success("Ticket supprime");
    } catch (err) { toast.error((err as any).message || "Erreur"); }
    finally { setLoadingActions((p) => ({ ...p, [`delete-${id}`]: false })); }
  };

  const handlePrioritize = async (id: string) => {
    try {
      setLoadingActions((p) => ({ ...p, [`prioritize-${id}`]: true }));
      const result = await prioritizeM.mutateAsync(id);
      setAiResult(result); setAiResultType("prioritize");
      toast.success("Analyse IA terminee");
    } catch (err) { toast.error((err as any).message || "Erreur"); }
    finally { setLoadingActions((p) => ({ ...p, [`prioritize-${id}`]: false })); }
  };

  const handlePrioritizeAndSave = async (id: string) => {
    try {
      setLoadingActions((p) => ({ ...p, [`prioritize-save-${id}`]: true }));
      const result = await prioritizeAndSaveM.mutateAsync(id);
      setAiResult(result); setAiResultType("prioritize-and-save");
      toast.success("Priorite IA mise a jour");
    } catch (err) { toast.error((err as any).message || "Erreur"); }
    finally { setLoadingActions((p) => ({ ...p, [`prioritize-save-${id}`]: false })); }
  };

  const handleConsensusAndSave = async (id: string) => {
    try {
      setLoadingActions((p) => ({ ...p, [`consensus-save-${id}`]: true }));
      const result = await consensusAndSaveM.mutateAsync(id);
      setAiResult(result); setAiResultType("consensus");
      toast.success("Consensus IA termine");
    } catch (err) { toast.error((err as any).message || "Erreur"); }
    finally { setLoadingActions((p) => ({ ...p, [`consensus-save-${id}`]: false })); }
  };

  // ─── Assign team handler ───
  const handleAssignTeamClick = (ticket: Ticket) => {
    setAssigningTicket(ticket);
    setSelectedTeamId(ticket.teamId || "");
    setAssignDialogOpen(true);
  };

  const handleAssignTeamSubmit = async () => {
    if (!assigningTicket || !selectedTeamId) return;
    const ticketId = Number(assigningTicket.id);
    if (!Number.isFinite(ticketId) || ticketId < 1) {
      toast.error("ID ticket invalide");
      return;
    }
    try {
      await assignTeamM.mutateAsync({
        ticketId,
        teamId: selectedTeamId,
      });
      toast.success(`Equipe assignee au ticket #${assigningTicket.id}`);
      setAssignDialogOpen(false);
      setAssigningTicket(null);
    } catch (err) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : err instanceof Error
            ? err.message
            : "Erreur d'assignation equipe";
      toast.error(msg);
    }
  };

  // ─── Team/User forms ───
  const teamForm = useForm<TeamFormValues>({
    resolver: zodResolver(teamSchema),
    defaultValues: { name: "", skillsStr: "", workload: 0 },
  });

  const userForm = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: { name: "", email: "", role: "", skillsStr: "", teamId: "__none__" },
  });

  useEffect(() => {
    if (teamDialogOpen) {
      teamForm.reset(editingTeam
        ? { name: editingTeam.name, skillsStr: (editingTeam.skills ?? []).join(", "), workload: editingTeam.workload }
        : { name: "", skillsStr: "", workload: 0 });
    }
  }, [teamDialogOpen, editingTeam, teamForm]);

  useEffect(() => {
    if (userDialogOpen) {
      userForm.reset(editingUser
        ? { name: editingUser.name, email: editingUser.email, role: editingUser.role,
            skillsStr: (editingUser.skills ?? []).join(", "),
            teamId: editingUser.team?.id ? String(editingUser.team.id) : "__none__" }
        : { name: "", email: "", role: "", skillsStr: "", teamId: "__none__" });
    }
  }, [userDialogOpen, editingUser, userForm]);

  const onTeamSubmit = async (values: TeamFormValues) => {
    const payload = { name: values.name, skills: parseSkills(values.skillsStr), workload: values.workload };
    try {
      if (editingTeam) {
        await updateTeamM.mutateAsync({ id: editingTeam.id, data: payload });
        toast.success("Equipe mise a jour");
      } else {
        await createTeamM.mutateAsync(payload);
        toast.success("Equipe creee");
      }
      setTeamDialogOpen(false); setEditingTeam(null);
    } catch (e) { toast.error((e as Error).message || "Erreur"); }
  };

  const onUserSubmit = async (values: UserFormValues) => {
    const payload = {
      name: values.name, email: values.email, role: values.role,
      skills: parseSkills(values.skillsStr),
      team: values.teamId && values.teamId !== "__none__" ? { id: Number(values.teamId) } : null,
    };
    try {
      if (editingUser) {
        await updateUserM.mutateAsync({ id: editingUser.id, data: payload });
        toast.success("Utilisateur mis a jour");
      } else {
        await createUserM.mutateAsync(payload);
        toast.success("Utilisateur cree");
      }
      setUserDialogOpen(false); setEditingUser(null);
    } catch (e) { toast.error((e as Error).message || "Erreur"); }
  };

  const handleDeleteTeam = async (t: Team) => {
    if (!confirm(`Supprimer l'equipe "${t.name}" ?`)) return;
    try { await deleteTeamM.mutateAsync(t.id); toast.success("Equipe supprimee"); }
    catch (e) { toast.error((e as Error).message || "Erreur"); }
  };

  const handleDeleteUser = async (u: User) => {
    if (!confirm(`Supprimer l'utilisateur "${u.name}" ?`)) return;
    try { await deleteUserM.mutateAsync(u.id); toast.success("Utilisateur supprime"); }
    catch (e) { toast.error((e as Error).message || "Erreur"); }
  };

  const busy = createTeamM.isPending || updateTeamM.isPending || createUserM.isPending || updateUserM.isPending;

  // ─── RENDER ───
  return (
    <div className="min-h-screen bg-background">
      <Header />
      {apiError && <ErrorBanner message={apiError} onDismiss={() => setApiError(null)} />}

      <div className="px-6 py-6">
        {/* Auth Section */}
        <div className="mb-6 rounded-md border p-4 space-y-3">
          <h3 className="font-medium">Keycloak Authentication</h3>
          <p className="text-sm text-muted-foreground">
            Token demande automatiquement via{" "}
            <code className="text-xs bg-muted px-1 rounded">client_credentials</code>.
          </p>
          <div className="flex flex-wrap gap-2 items-center">
            <Button type="button" disabled={tokenLoading} onClick={() => void refreshToken()}>
              {tokenLoading ? "Recuperation..." : "Obtenir / rafraichir le token"}
            </Button>
            <Button type="button" variant="outline" disabled={!hasToken} onClick={() => {
              setAccessToken(""); setTokenActive(false); setManualTokenInput(""); toast.success("Token supprime");
            }}>
              Deconnexion
            </Button>
            <span className="text-sm text-muted-foreground">
              {hasToken ? "Connecte a l'API" : "Non connecte"}
            </span>
          </div>
          {autoTokenError && <p className="text-sm text-amber-600">{autoTokenError}</p>}
          {!hasToken && !autoTokenError && (
            <p className="text-sm text-muted-foreground">En attente du token pour charger les donnees.</p>
          )}
          <details className="text-sm pt-2 border-t">
            <summary className="cursor-pointer text-muted-foreground py-1">Saisie manuelle du token (optionnel)</summary>
            <div className="flex flex-wrap gap-2 mt-2">
              <Input className="max-w-xl" value={manualTokenInput} onChange={(e) => setManualTokenInput(e.target.value)} placeholder="eyJhbGciOiJSUzI1NiIs..." />
              <Button type="button" variant="secondary" onClick={() => {
                setAccessToken(manualTokenInput); setTokenActive(manualTokenInput.trim().length > 0); toast.success("Token enregistre");
              }}>Appliquer</Button>
            </div>
          </details>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="tickets" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-1">
            <TabsTrigger value="tickets">Tickets</TabsTrigger>
            <TabsTrigger value="teams">Equipes</TabsTrigger>
            <TabsTrigger value="users">Utilisateurs</TabsTrigger>
            <TabsTrigger value="sla">SLA</TabsTrigger>
            <TabsTrigger value="knowledge">Base de connaissances</TabsTrigger>
            <TabsTrigger value="team-dashboard">Dashboard Equipes</TabsTrigger>
            <TabsTrigger value="user-dashboard">Dashboard Utilisateurs</TabsTrigger>
          </TabsList>

          {/* ══════ TICKETS TAB ══════ */}
          <TabsContent value="tickets" className="space-y-4">
            <FiltersBar
              searchQuery={searchQuery} onSearchChange={setSearchQuery}
              priorityFilter={priorityFilter} onPriorityChange={setPriorityFilter}
              statusFilter={statusFilter} onStatusChange={setStatusFilter}
            />
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold">Tickets</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {filteredTickets.length} / {tickets.length} ticket(s)
                  </p>
                </div>
                <Button onClick={() => { setEditingTicket(null); setFormOpen(true); }} className="gap-2">
                  <Plus className="w-4 h-4" /> Nouveau Ticket
                </Button>
              </div>

              <TicketTable
                tickets={filteredTickets}
                isLoading={loadingTickets}
                onEdit={(t) => { setEditingTicket(t); setFormOpen(true); }}
                onDelete={handleDelete}
                onPrioritize={handlePrioritize}
                onPrioritizeAndSave={handlePrioritizeAndSave}
                onConsensusAndSave={handleConsensusAndSave}
                onAssignTeam={handleAssignTeamClick}
                loadingActions={loadingActions}
              />
            </div>

            <AlertDialog open={!!aiResult} onOpenChange={(open) => { if (!open) { setAiResult(null); setAiResultType(undefined); } }}>
              <AlertDialogContent className="max-w-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle className="sr-only">AI result</AlertDialogTitle>
                  <AlertDialogDescription className="sr-only">AI prioritization result</AlertDialogDescription>
                </AlertDialogHeader>
                {aiResult && <AiResultPanel result={aiResult} type={aiResultType} onClose={() => { setAiResult(null); setAiResultType(undefined); }} />}
              </AlertDialogContent>
            </AlertDialog>

            <TicketFormDialog
              open={formOpen} onOpenChange={setFormOpen}
              ticket={editingTicket} onSubmit={handleFormSubmit}
              isLoading={createTicketM.isPending || updateTicketM.isPending}
            />
          </TabsContent>

          {/* ══════ TEAMS TAB ══════ */}
          <TabsContent value="teams" className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold">Equipes</h2>
                <p className="text-sm text-muted-foreground">{teams.length} equipe(s)</p>
              </div>
              <Button className="gap-2" onClick={() => { setEditingTeam(null); setTeamDialogOpen(true); }}>
                <Plus className="w-4 h-4" /> Nouvelle equipe
              </Button>
            </div>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Nom</TableHead>
                    <TableHead>Competences</TableHead>
                    <TableHead>Charge</TableHead>
                    <TableHead className="w-[120px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingTeams ? (
                    <TableRow><TableCell colSpan={5} className="text-muted-foreground">Chargement...</TableCell></TableRow>
                  ) : teams.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-muted-foreground">Aucune equipe</TableCell></TableRow>
                  ) : teams.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell>{t.id}</TableCell>
                      <TableCell className="font-medium">{t.name}</TableCell>
                      <TableCell>{(t.skills ?? []).join(", ") || "—"}</TableCell>
                      <TableCell>{t.workload}</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="outline" size="sm" onClick={() => { setEditingTeam(t); setTeamDialogOpen(true); }}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => void handleDeleteTeam(t)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* ══════ USERS TAB ══════ */}
          <TabsContent value="users" className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold">Utilisateurs</h2>
                <p className="text-sm text-muted-foreground">{users.length} utilisateur(s)</p>
              </div>
              <Button className="gap-2" onClick={() => { setEditingUser(null); setUserDialogOpen(true); }}>
                <Plus className="w-4 h-4" /> Nouvel utilisateur
              </Button>
            </div>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Nom</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Competences</TableHead>
                    <TableHead>Equipe</TableHead>
                    <TableHead className="w-[120px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingUsers ? (
                    <TableRow><TableCell colSpan={7} className="text-muted-foreground">Chargement...</TableCell></TableRow>
                  ) : users.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-muted-foreground">Aucun utilisateur</TableCell></TableRow>
                  ) : users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>{u.id}</TableCell>
                      <TableCell className="font-medium">{u.name}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>{u.role}</TableCell>
                      <TableCell>{(u.skills ?? []).join(", ") || "—"}</TableCell>
                      <TableCell>{u.team?.name ?? "—"}</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="outline" size="sm" onClick={() => { setEditingUser(u); setUserDialogOpen(true); }}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => void handleDeleteUser(u)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* ══════ SLA (MS3) ══════ */}
          <TabsContent value="sla" className="space-y-4">
            {!hasToken ? (
              <p className="text-sm text-muted-foreground">Connectez-vous (token Keycloak) pour charger le SLA.</p>
            ) : (
              <SlaPanel
                enabled={hasToken}
                tickets={tickets}
                ticketsLoading={loadingTickets}
              />
            )}
          </TabsContent>

          {/* ══════ KNOWLEDGE BASE (MS5) ══════ */}
          <TabsContent value="knowledge" className="space-y-4">
            <KnowledgeBaseTab hasToken={hasToken} />
          </TabsContent>

          {/* ══════ TEAM DASHBOARD TAB ══════ */}
          <TabsContent value="team-dashboard" className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold">Dashboard Equipes</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Tickets assignes par equipe, assignation d&apos;utilisateurs et suivi d&apos;avancement.
              </p>
            </div>
            <TeamDashboard
              teams={teams}
              users={users}
              allTickets={tickets}
              ticketsLoading={loadingTickets}
              isLoading={loadingTeams}
            />
          </TabsContent>

          {/* ══════ USER DASHBOARD TAB ══════ */}
          <TabsContent value="user-dashboard" className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold">Dashboard Utilisateurs</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Taches assignees par utilisateur et modification du statut des tickets.
              </p>
            </div>
            <UserDashboard
              users={users}
              allTickets={tickets}
              ticketsLoading={loadingTickets}
              isLoading={loadingUsers}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* ── Assign Team to Ticket Dialog ── */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assigner une equipe au ticket</DialogTitle>
            <DialogDescription>
              Ticket #{assigningTicket?.id} — {assigningTicket?.title}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium">Equipe</label>
              <Select value={selectedTeamId || undefined} onValueChange={setSelectedTeamId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Choisir une equipe..." />
                </SelectTrigger>
                <SelectContent>
                  {teams.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAssignDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleAssignTeamSubmit} disabled={!selectedTeamId || assignTeamM.isPending}>
              {assignTeamM.isPending ? "Assignation..." : "Assigner"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Team Form Dialog ── */}
      <Dialog open={teamDialogOpen} onOpenChange={setTeamDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTeam ? "Modifier l'equipe" : "Nouvelle equipe"}</DialogTitle>
            <DialogDescription>Competences separees par des virgules.</DialogDescription>
          </DialogHeader>
          <Form {...teamForm}>
            <form onSubmit={teamForm.handleSubmit(onTeamSubmit)} className="space-y-4">
              <FormField control={teamForm.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>Nom</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={teamForm.control} name="skillsStr" render={({ field }) => (
                <FormItem><FormLabel>Competences</FormLabel><FormControl><Input placeholder="NETWORK, SECURITY" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={teamForm.control} name="workload" render={({ field }) => (
                <FormItem><FormLabel>Charge de travail</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setTeamDialogOpen(false)}>Annuler</Button>
                <Button type="submit" disabled={busy}>Enregistrer</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* ── User Form Dialog ── */}
      <Dialog open={userDialogOpen} onOpenChange={setUserDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingUser ? "Modifier l'utilisateur" : "Nouvel utilisateur"}</DialogTitle>
            <DialogDescription>Choisissez une equipe optionnelle.</DialogDescription>
          </DialogHeader>
          <Form {...userForm}>
            <form onSubmit={userForm.handleSubmit(onUserSubmit)} className="space-y-4">
              <FormField control={userForm.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>Nom</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={userForm.control} name="email" render={({ field }) => (
                <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={userForm.control} name="role" render={({ field }) => (
                <FormItem><FormLabel>Role</FormLabel><FormControl><Input placeholder="AGENT, MANAGER..." {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={userForm.control} name="skillsStr" render={({ field }) => (
                <FormItem><FormLabel>Competences</FormLabel><FormControl><Input placeholder="NETWORK, SUPPORT" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={userForm.control} name="teamId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Equipe</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Aucune" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="__none__">Aucune</SelectItem>
                      {teams.map((t) => (<SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setUserDialogOpen(false)}>Annuler</Button>
                <Button type="submit" disabled={busy}>Enregistrer</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
