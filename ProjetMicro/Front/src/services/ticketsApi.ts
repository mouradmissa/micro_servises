import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios";
import {
  useQuery,
  useMutation,
  useQueryClient,
  QueryClient,
} from "@tanstack/react-query";
import {
  Ticket,
  CreateTicketRequest,
  UpdateTicketRequest,
  PriorizeResponse,
  PriorizeAndSaveResponse,
  ConsensusAndSaveResponse,
  ApiError,
} from "@/types/ticket";
import { getAccessToken } from "@/lib/auth-token";
import { refreshAccessTokenViaNextRoute } from "@/lib/refresh-access-token";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

/** Délai plus long : Eureka + load balancer + premier appel peuvent dépasser 15s au démarrage. */
const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS) || 45000,
  headers: { "Content-Type": "application/json" },
});

const assignMutationConfig = { timeout: 60_000 };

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
    const errorData: ApiError = {
      message:
        error?.response?.data?.message ||
        error?.message ||
        "API Error (Network/CORS/Server)",
      code: error?.response?.status?.toString() || error?.code,
    };
    return Promise.reject(errorData);
  }
);

/** Normalise les tickets JSON (id numerique Jackson, champs optionnels). */
function mapTicketFromApi(raw: unknown): Ticket {
  const o = raw as Record<string, unknown>;
  return {
    id: String(o.id ?? ""),
    title: String(o.title ?? ""),
    description: String(o.description ?? ""),
    priority: (o.priority as Ticket["priority"]) ?? "MOYENNE",
    status: String(o.status ?? "OPEN"),
    assignee: o.assignee != null && String(o.assignee) !== "" ? String(o.assignee) : undefined,
    teamId: o.teamId != null && String(o.teamId) !== "" ? String(o.teamId) : undefined,
    assignedUserId:
      o.assignedUserId != null && String(o.assignedUserId) !== ""
        ? String(o.assignedUserId)
        : undefined,
    assignedUserName:
      o.assignedUserName != null && String(o.assignedUserName) !== ""
        ? String(o.assignedUserName)
        : undefined,
    createdAt: o.createdAt != null ? String(o.createdAt) : "",
  };
}

export const getTickets = async (): Promise<Ticket[]> => {
  const response = await apiClient.get<unknown[]>("/tickets");
  const data = response.data;
  return Array.isArray(data) ? data.map(mapTicketFromApi) : [];
};

export const getTicketById = async (id: string): Promise<Ticket> => {
  const response = await apiClient.get(`/tickets/${id}`);
  return mapTicketFromApi(response.data);
};

export const createTicket = async (
  data: CreateTicketRequest
): Promise<Ticket> => {
  const response = await apiClient.post("/tickets", data);
  return mapTicketFromApi(response.data);
};

export const updateTicket = async (
  id: string,
  data: UpdateTicketRequest
): Promise<Ticket> => {
  const response = await apiClient.put(`/tickets/${id}`, data);
  return mapTicketFromApi(response.data);
};

export const deleteTicket = async (id: string): Promise<void> => {
  await apiClient.delete(`/tickets/${id}`);
};

function isApiNotFound(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  return String((err as ApiError).code) === "404";
}

function isTimeoutLike(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as ApiError;
  const code = String(e.code);
  const msg = (e.message || "").toLowerCase();
  return code === "econnaborted" || msg.includes("timeout");
}

function formatAssignTeamError(err: unknown): ApiError {
  const e = (err && typeof err === "object" ? err : {}) as ApiError;
  const msg = e.message || "Assignation equipe impossible";
  const code = String(e.code);
  if (isTimeoutLike(err)) {
    return {
      ...e,
      message:
        msg +
        " — Backend lent ou arrete : demarrez Eureka (8761), gateway (8888), TICKETSIT (8081). Dans le dossier Front, API_PROXY_TARGET doit pointer vers la gateway (ex. .env.local).",
    };
  }
  if (code === "404") {
    return {
      ...e,
      message:
        msg +
        " (404 : ticket introuvable ou TICKETSIT pas a jour — redemarrez le service tickets avec le dernier code.)",
    };
  }
  return e;
}

/**
 * Affecte une equipe au ticket (gateway /api -> TICKETSIT).
 * 1) POST .../assign-team/{teamId} (endpoint stable, meme style que assign-user)
 * 2) Si 404 seulement : POST .../{id}/team { teamId }
 * Timeouts allonges (Eureka / LB au demarrage).
 */
export const assignTeamToTicket = async (
  ticketId: number,
  teamId: string
): Promise<Ticket> => {
  const pathAssign = `/tickets/${ticketId}/assign-team/${encodeURIComponent(teamId)}`;
  const pathBody = `/tickets/${ticketId}/team`;

  try {
    const r = await apiClient.post(pathAssign, {}, assignMutationConfig);
    return mapTicketFromApi(r.data);
  } catch (err) {
    if (!isApiNotFound(err)) {
      throw formatAssignTeamError(err);
    }
    try {
      const r2 = await apiClient.post(
        pathBody,
        { teamId },
        assignMutationConfig
      );
      return mapTicketFromApi(r2.data);
    } catch (err2) {
      throw formatAssignTeamError(err2);
    }
  }
};

export const assignUserToTicket = async (
  ticketId: number,
  userId: number,
  userName: string
): Promise<Ticket> => {
  const r = await apiClient.post(
    `/tickets/${ticketId}/assign-user`,
    {
      assignedUserId: String(userId),
      assignedUserName: userName,
    },
    assignMutationConfig
  );
  return mapTicketFromApi(r.data);
};

export const postTicketStatus = async (
  ticketId: number,
  status: string
): Promise<Ticket> => {
  const r = await apiClient.post(
    `/tickets/${ticketId}/status`,
    { status },
    assignMutationConfig
  );
  return mapTicketFromApi(r.data);
};

export const fetchTicketsByTeam = async (teamId: string): Promise<Ticket[]> => {
  const r = await apiClient.get<unknown[]>(
    `/tickets/by-team/${encodeURIComponent(teamId)}`
  );
  const data = r.data;
  return Array.isArray(data) ? data.map(mapTicketFromApi) : [];
};

export const fetchTicketsByUser = async (userId: string): Promise<Ticket[]> => {
  const r = await apiClient.get<unknown[]>(
    `/tickets/by-user/${encodeURIComponent(userId)}`
  );
  const data = r.data;
  return Array.isArray(data) ? data.map(mapTicketFromApi) : [];
};

export const prioritizeTicket = async (
  ticketId: string
): Promise<PriorizeResponse> => {
  const response = await apiClient.post(`/tickets/ai/priorize/${ticketId}`);
  return response.data;
};

export const prioritizeAndSaveTicket = async (
  ticketId: string
): Promise<PriorizeAndSaveResponse> => {
  const response = await apiClient.post(
    `/tickets/ai/priorize-and-save/${ticketId}`
  );
  return response.data;
};

export const consensusAndSaveTicket = async (
  ticketId: string
): Promise<ConsensusAndSaveResponse> => {
  const response = await apiClient.post(
    `/tickets/ai/consensus-and-save/${ticketId}`
  );
  return response.data;
};

export const useTickets = (enabled = true) => {
  return useQuery({
    queryKey: ["tickets"],
    queryFn: getTickets,
    enabled,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};

export const useTicket = (id: string | null) => {
  return useQuery({
    queryKey: ["tickets", id],
    queryFn: () => (id ? getTicketById(id) : null),
    enabled: !!id,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};

export const useCreateTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const useUpdateTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTicketRequest }) =>
      updateTicket(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const useDeleteTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const usePrioritizeTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: prioritizeTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const usePrioritizeAndSaveTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: prioritizeAndSaveTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const useConsensusAndSaveTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: consensusAndSaveTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const useAssignTeamToTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      ticketId,
      teamId,
    }: {
      ticketId: number;
      teamId: string;
    }) => assignTeamToTicket(ticketId, teamId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["team-tickets"] });
    },
  });
};

export const useAssignUserToTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      ticketId,
      userId,
      userName,
    }: {
      ticketId: number;
      userId: number;
      userName: string;
    }) => assignUserToTicket(ticketId, userId, userName),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["team-tickets"] });
      queryClient.invalidateQueries({ queryKey: ["user-tickets"] });
    },
  });
};

export const usePostTicketStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ticketId, status }: { ticketId: number; status: string }) =>
      postTicketStatus(ticketId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["team-tickets"] });
      queryClient.invalidateQueries({ queryKey: ["user-tickets"] });
    },
  });
};

export const createQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 10,
      },
    },
  });
};
