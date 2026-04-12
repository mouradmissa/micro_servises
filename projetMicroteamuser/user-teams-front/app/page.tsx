"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Header } from "@/components/Header";
import { ErrorBanner } from "@/components/ErrorBanner";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Team, User } from "@/types/users";
import { getAccessToken, setAccessToken } from "@/lib/auth-token";
import {
  useTeams,
  useUsers,
  useCreateTeam,
  useUpdateTeam,
  useDeleteTeam,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
} from "@/services/usersTeamsApi";

function parseSkills(s: string): string[] {
  return s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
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
  role: z.string().min(1, "Rôle requis"),
  skillsStr: z.string(),
  teamId: z.string(),
});

type UserFormValues = z.infer<typeof userSchema>;

export default function Page() {
  const [apiError, setApiError] = React.useState<string | null>(null);
  const [teamDialogOpen, setTeamDialogOpen] = React.useState(false);
  const [userDialogOpen, setUserDialogOpen] = React.useState(false);
  const [editingTeam, setEditingTeam] = React.useState<Team | null>(null);
  const [editingUser, setEditingUser] = React.useState<User | null>(null);
  const [tokenActive, setTokenActive] = React.useState(false);
  const [tokenLoading, setTokenLoading] = React.useState(false);
  const [autoTokenError, setAutoTokenError] = React.useState<string | null>(null);
  const [manualTokenInput, setManualTokenInput] = React.useState("");
  const hasToken = tokenActive;
  const autoFetchOnce = React.useRef(false);

  const refreshTokenFromKeycloak = React.useCallback(async () => {
    setTokenLoading(true);
    setAutoTokenError(null);
    try {
      const r = await fetch("/api/keycloak-token");
      const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
      if (!r.ok) {
        const parts: string[] = [];
        if (typeof j.error === "string") parts.push(j.error);
        if (
          typeof j.error_description === "string" &&
          j.error_description &&
          j.error_description !== j.error
        ) {
          parts.push(j.error_description);
        }
        if (typeof j.hint === "string" && j.hint) parts.push(j.hint);
        setAutoTokenError(
          parts.length > 0 ? parts.join(" — ") : `Erreur ${r.status}`
        );
        return;
      }
      const at = j.access_token;
      if (typeof at !== "string") {
        setAutoTokenError("Réponse Keycloak invalide.");
        return;
      }
      setAccessToken(at);
      setTokenActive(true);
      setManualTokenInput("");
      toast.success("Token Keycloak récupéré");
    } finally {
      setTokenLoading(false);
    }
  }, []);

  const { data: teams = [], isLoading: loadingTeams, error: errTeams } =
    useTeams(hasToken);
  const { data: users = [], isLoading: loadingUsers, error: errUsers } =
    useUsers(hasToken);

  const createTeamM = useCreateTeam();
  const updateTeamM = useUpdateTeam();
  const deleteTeamM = useDeleteTeam();
  const createUserM = useCreateUser();
  const updateUserM = useUpdateUser();
  const deleteUserM = useDeleteUser();

  useEffect(() => {
    if (!hasToken) {
      setApiError(null);
      return;
    }
    const e = errTeams || errUsers;
    if (e) {
      const msg =
        e instanceof Error ? e.message : "Erreur de chargement";
      setApiError(msg);
    }
  }, [errTeams, errUsers, hasToken]);

  useEffect(() => {
    if (getAccessToken().trim().length > 0) {
      setTokenActive(true);
    }
  }, []);

  useEffect(() => {
    if (getAccessToken().trim().length > 0) return;
    if (autoFetchOnce.current) return;
    autoFetchOnce.current = true;
    void refreshTokenFromKeycloak();
  }, [refreshTokenFromKeycloak]);

  const teamForm = useForm<TeamFormValues>({
    resolver: zodResolver(teamSchema),
    defaultValues: { name: "", skillsStr: "", workload: 0 },
  });

  const userForm = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "",
      skillsStr: "",
      teamId: "__none__",
    },
  });

  React.useEffect(() => {
    if (teamDialogOpen) {
      teamForm.reset(
        editingTeam
          ? {
              name: editingTeam.name,
              skillsStr: (editingTeam.skills ?? []).join(", "),
              workload: editingTeam.workload,
            }
          : { name: "", skillsStr: "", workload: 0 }
      );
    }
  }, [teamDialogOpen, editingTeam, teamForm]);

  React.useEffect(() => {
    if (userDialogOpen) {
      userForm.reset(
        editingUser
          ? {
              name: editingUser.name,
              email: editingUser.email,
              role: editingUser.role,
              skillsStr: (editingUser.skills ?? []).join(", "),
              teamId: editingUser.team?.id
                ? String(editingUser.team.id)
                : "__none__",
            }
          : {
              name: "",
              email: "",
              role: "",
              skillsStr: "",
              teamId: "__none__",
            }
      );
    }
  }, [userDialogOpen, editingUser, userForm]);

  const onTeamSubmit = async (values: TeamFormValues) => {
    const payload = {
      name: values.name,
      skills: parseSkills(values.skillsStr),
      workload: values.workload,
    };
    try {
      if (editingTeam) {
        await updateTeamM.mutateAsync({ id: editingTeam.id, data: payload });
        toast.success("Équipe mise à jour");
      } else {
        await createTeamM.mutateAsync(payload);
        toast.success("Équipe créée");
      }
      setTeamDialogOpen(false);
      setEditingTeam(null);
    } catch (e) {
      toast.error((e as Error).message || "Erreur");
    }
  };

  const onUserSubmit = async (values: UserFormValues) => {
    const payload = {
      name: values.name,
      email: values.email,
      role: values.role,
      skills: parseSkills(values.skillsStr),
      team:
        values.teamId && values.teamId !== "__none__"
          ? { id: Number(values.teamId) }
          : null,
    };
    try {
      if (editingUser) {
        await updateUserM.mutateAsync({ id: editingUser.id, data: payload });
        toast.success("Utilisateur mis à jour");
      } else {
        await createUserM.mutateAsync(payload);
        toast.success("Utilisateur créé");
      }
      setUserDialogOpen(false);
      setEditingUser(null);
    } catch (e) {
      toast.error((e as Error).message || "Erreur");
    }
  };

  const handleDeleteTeam = async (t: Team) => {
    if (!confirm(`Supprimer l'équipe « ${t.name} » ?`)) return;
    try {
      await deleteTeamM.mutateAsync(t.id);
      toast.success("Équipe supprimée");
    } catch (e) {
      toast.error((e as Error).message || "Erreur");
    }
  };

  const handleDeleteUser = async (u: User) => {
    if (!confirm(`Supprimer l'utilisateur « ${u.name} » ?`)) return;
    try {
      await deleteUserM.mutateAsync(u.id);
      toast.success("Utilisateur supprimé");
    } catch (e) {
      toast.error((e as Error).message || "Erreur");
    }
  };

  const busy =
    createTeamM.isPending ||
    updateTeamM.isPending ||
    deleteTeamM.isPending ||
    createUserM.isPending ||
    updateUserM.isPending ||
    deleteUserM.isPending;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {apiError && (
        <ErrorBanner message={apiError} onDismiss={() => setApiError(null)} />
      )}

      <div className="px-6 py-6">
        <div className="mb-6 rounded-md border p-4 space-y-3">
          <h3 className="font-medium">Keycloak</h3>
          <p className="text-sm text-muted-foreground">
            Le token est demandé automatiquement au chargement (flux{" "}
            <code className="text-xs">client_credentials</code>) via la route
            serveur <code className="text-xs">/api/keycloak-token</code>. Placez
            <code className="text-xs">KEYCLOAK_TOKEN_URL</code> + secret dans{" "}
            <code className="text-xs">user-teams-front/.env.local</code> (voir{" "}
            <code className="text-xs">.env.example</code>), comme dans Postman.
          </p>
          <div className="flex flex-wrap gap-2 items-center">
            <Button
              type="button"
              disabled={tokenLoading}
              onClick={() => void refreshTokenFromKeycloak()}
            >
              {tokenLoading ? "Récupération…" : "Obtenir / rafraîchir le token"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!hasToken}
              onClick={() => {
                setAccessToken("");
                setTokenActive(false);
                setManualTokenInput("");
                toast.success("Token supprimé");
              }}
            >
              Déconnexion
            </Button>
            <span className="text-sm text-muted-foreground">
              {hasToken ? "Connecté à l’API" : "Non connecté"}
            </span>
          </div>
          {autoTokenError && (
            <p className="text-sm text-amber-600 dark:text-amber-400">
              {autoTokenError}
            </p>
          )}
          {!hasToken && !autoTokenError && (
            <p className="text-sm text-muted-foreground">
              En attente du token pour charger les données.
            </p>
          )}
          <details className="text-sm pt-2 border-t">
            <summary className="cursor-pointer text-muted-foreground py-1">
              Saisie manuelle du token (optionnel)
            </summary>
            <div className="flex flex-wrap gap-2 mt-2">
              <Input
                className="max-w-xl"
                value={manualTokenInput}
                onChange={(e) => setManualTokenInput(e.target.value)}
                placeholder="eyJhbGciOiJSUzI1NiIs..."
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setAccessToken(manualTokenInput);
                  setTokenActive(manualTokenInput.trim().length > 0);
                  toast.success("Token enregistré");
                }}
              >
                Appliquer
              </Button>
            </div>
          </details>
        </div>
        <Tabs defaultValue="teams" className="space-y-6">
          <TabsList>
            <TabsTrigger value="teams">Équipes</TabsTrigger>
            <TabsTrigger value="users">Utilisateurs</TabsTrigger>
          </TabsList>

          <TabsContent value="teams" className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold">Équipes</h2>
                <p className="text-sm text-muted-foreground">
                  {teams.length} équipe(s)
                </p>
              </div>
              <Button
                className="gap-2"
                onClick={() => {
                  setEditingTeam(null);
                  setTeamDialogOpen(true);
                }}
              >
                <Plus className="w-4 h-4" />
                Nouvelle équipe
              </Button>
            </div>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Nom</TableHead>
                    <TableHead>Compétences</TableHead>
                    <TableHead>Charge</TableHead>
                    <TableHead className="w-[120px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingTeams ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-muted-foreground">
                        Chargement…
                      </TableCell>
                    </TableRow>
                  ) : teams.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-muted-foreground">
                        Aucune équipe
                      </TableCell>
                    </TableRow>
                  ) : (
                    teams.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell>{t.id}</TableCell>
                        <TableCell className="font-medium">{t.name}</TableCell>
                        <TableCell>
                          {(t.skills ?? []).join(", ") || "—"}
                        </TableCell>
                        <TableCell>{t.workload}</TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingTeam(t);
                              setTeamDialogOpen(true);
                            }}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => void handleDeleteTeam(t)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="users" className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold">Utilisateurs</h2>
                <p className="text-sm text-muted-foreground">
                  {users.length} utilisateur(s)
                </p>
              </div>
              <Button
                className="gap-2"
                onClick={() => {
                  setEditingUser(null);
                  setUserDialogOpen(true);
                }}
              >
                <Plus className="w-4 h-4" />
                Nouvel utilisateur
              </Button>
            </div>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Nom</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Rôle</TableHead>
                    <TableHead>Compétences</TableHead>
                    <TableHead>Équipe</TableHead>
                    <TableHead className="w-[120px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingUsers ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-muted-foreground">
                        Chargement…
                      </TableCell>
                    </TableRow>
                  ) : users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-muted-foreground">
                        Aucun utilisateur
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell>{u.id}</TableCell>
                        <TableCell className="font-medium">{u.name}</TableCell>
                        <TableCell>{u.email}</TableCell>
                        <TableCell>{u.role}</TableCell>
                        <TableCell>
                          {(u.skills ?? []).join(", ") || "—"}
                        </TableCell>
                        <TableCell>{u.team?.name ?? "—"}</TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingUser(u);
                              setUserDialogOpen(true);
                            }}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => void handleDeleteUser(u)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={teamDialogOpen} onOpenChange={setTeamDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingTeam ? "Modifier l'équipe" : "Nouvelle équipe"}
            </DialogTitle>
            <DialogDescription>
              Compétences séparées par des virgules.
            </DialogDescription>
          </DialogHeader>
          <Form {...teamForm}>
            <form
              onSubmit={teamForm.handleSubmit(onTeamSubmit)}
              className="space-y-4"
            >
              <FormField
                control={teamForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={teamForm.control}
                name="skillsStr"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Compétences</FormLabel>
                    <FormControl>
                      <Input placeholder="NETWORK, SECURITY" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={teamForm.control}
                name="workload"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Charge de travail</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setTeamDialogOpen(false)}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={busy}>
                  Enregistrer
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={userDialogOpen} onOpenChange={setUserDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingUser ? "Modifier l'utilisateur" : "Nouvel utilisateur"}
            </DialogTitle>
            <DialogDescription>
              Choisissez une équipe optionnelle.
            </DialogDescription>
          </DialogHeader>
          <Form {...userForm}>
            <form
              onSubmit={userForm.handleSubmit(onUserSubmit)}
              className="space-y-4"
            >
              <FormField
                control={userForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={userForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={userForm.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rôle</FormLabel>
                    <FormControl>
                      <Input placeholder="AGENT, MANAGER…" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={userForm.control}
                name="skillsStr"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Compétences</FormLabel>
                    <FormControl>
                      <Input placeholder="NETWORK, SUPPORT" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={userForm.control}
                name="teamId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Équipe</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Aucune" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="__none__">Aucune</SelectItem>
                        {teams.map((t) => (
                          <SelectItem key={t.id} value={String(t.id)}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setUserDialogOpen(false)}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={busy}>
                  Enregistrer
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
