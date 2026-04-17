import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios";
import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import type { Team, User } from "@/types/users";
import { getAccessToken } from "@/lib/auth-token";
import { refreshAccessTokenViaNextRoute } from "@/lib/refresh-access-token";

const apiClient: AxiosInstance = axios.create({
  baseURL: "",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const original = error?.config as (InternalAxiosRequestConfig & { _authRetry?: boolean }) | undefined;
    if (status === 401 && original && !original._authRetry) {
      original._authRetry = true;
      const newToken = await refreshAccessTokenViaNextRoute();
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient.request(original);
      }
    }
    const msg = error?.response?.data?.message || error?.message || "Erreur API";
    return Promise.reject(new Error(String(msg)));
  }
);

// ============ Teams ============

export const getTeams = async (): Promise<Team[]> => {
  const r = await apiClient.get<Team[]>("/api/teams");
  return r.data;
};

export const createTeam = async (data: { name: string; skills: string[]; workload: number }): Promise<Team> => {
  const r = await apiClient.post<Team>("/api/teams", data);
  return r.data;
};

export const updateTeam = async (id: number, data: { name: string; skills: string[]; workload: number }): Promise<Team> => {
  const r = await apiClient.put<Team>(`/api/teams/${id}`, data);
  return r.data;
};

export const deleteTeam = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/teams/${id}`);
};

// ============ Users ============

export const getUsers = async (): Promise<User[]> => {
  const r = await apiClient.get<User[]>("/api/users");
  return r.data;
};

export const createUser = async (data: { name: string; email: string; role: string; skills: string[]; team: { id: number } | null }): Promise<User> => {
  const r = await apiClient.post<User>("/api/users", data);
  return r.data;
};

export const updateUser = async (id: number, data: { name: string; email: string; role: string; skills: string[]; team: { id: number } | null }): Promise<User> => {
  const r = await apiClient.put<User>(`/api/users/${id}`, data);
  return r.data;
};

export const deleteUser = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/users/${id}`);
};

// ============ Tickets : assignation / statut / listes via service TICKETSIT (pas Feign → moins de 404) ============

export {
  assignTeamToTicket,
  assignUserToTicket,
  postTicketStatus as updateTicketStatus,
  fetchTicketsByTeam as getTeamTickets,
  fetchTicketsByUser as getUserTickets,
  useAssignTeamToTicket,
  useAssignUserToTicket,
  usePostTicketStatus as useUpdateTicketStatus,
} from "./ticketsApi";

// ============ React Query Hooks ============

export const useTeams = (enabled = true): UseQueryResult<Team[]> =>
  useQuery({ queryKey: ["teams"], queryFn: getTeams, enabled });

export const useUsers = (enabled = true): UseQueryResult<User[]> =>
  useQuery({ queryKey: ["users"], queryFn: getUsers, enabled });

export const useTeamTickets = (teamId: string | null, enabled = true) =>
  useQuery({
    queryKey: ["team-tickets", teamId],
    queryFn: () => getTeamTickets(teamId!),
    enabled: enabled && !!teamId,
  });

export const useUserTickets = (userId: string | null, enabled = true) =>
  useQuery({
    queryKey: ["user-tickets", userId],
    queryFn: () => getUserTickets(userId!),
    enabled: enabled && !!userId,
  });

export const useCreateTeam = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createTeam, onSuccess: () => { qc.invalidateQueries({ queryKey: ["teams"] }); } });
};

export const useUpdateTeam = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: { name: string; skills: string[]; workload: number } }) => updateTeam(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["teams"] }); qc.invalidateQueries({ queryKey: ["users"] }); },
  });
};

export const useDeleteTeam = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: deleteTeam, onSuccess: () => { qc.invalidateQueries({ queryKey: ["teams"] }); qc.invalidateQueries({ queryKey: ["users"] }); } });
};

export const useCreateUser = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createUser, onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); } });
};

export const useUpdateUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: { name: string; email: string; role: string; skills: string[]; team: { id: number } | null } }) => updateUser(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); },
  });
};

export const useDeleteUser = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: deleteUser, onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); } });
};
