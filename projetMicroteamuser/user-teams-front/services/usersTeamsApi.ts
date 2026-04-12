import axios, { AxiosInstance } from "axios";
import {
  useQuery,
  useMutation,
  useQueryClient,
  QueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import type { Team, User, ApiError } from "@/types/users";
import { getAccessToken } from "@/lib/auth-token";

const apiClient: AxiosInstance = axios.create({
  baseURL: "",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

function toApiError(error: unknown): ApiError {
  if (error && typeof error === "object" && "message" in error) {
    const m = (error as ApiError).message;
    if (typeof m === "string") return { message: m };
  }
  const ax = error as {
    response?: { data?: { message?: string }; status?: number };
    message?: string;
  };
  const msg =
    ax.response?.data?.message ||
    (typeof ax.response?.data === "string" ? ax.response.data : undefined) ||
    ax.message ||
    "Erreur API";
  const code = ax.response?.status?.toString();
  if (code === "401") {
    return {
      message:
        "Token manquant ou invalide. Collez un token Keycloak puis cliquez sur Appliquer.",
      code,
    };
  }
  return { message: String(msg), code };
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(toApiError(error))
);

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getTeams = async (): Promise<Team[]> => {
  const r = await apiClient.get<Team[]>("/api/teams");
  return r.data;
};

export const createTeam = async (data: {
  name: string;
  skills: string[];
  workload: number;
}): Promise<Team> => {
  const r = await apiClient.post<Team>("/api/teams", data);
  return r.data;
};

export const updateTeam = async (
  id: number,
  data: { name: string; skills: string[]; workload: number }
): Promise<Team> => {
  const r = await apiClient.put<Team>(`/api/teams/${id}`, data);
  return r.data;
};

export const deleteTeam = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/teams/${id}`);
};

export const getUsers = async (): Promise<User[]> => {
  const r = await apiClient.get<User[]>("/api/users");
  return r.data;
};

export const createUser = async (data: {
  name: string;
  email: string;
  role: string;
  skills: string[];
  team: { id: number } | null;
}): Promise<User> => {
  const r = await apiClient.post<User>("/api/users", data);
  return r.data;
};

export const updateUser = async (
  id: number,
  data: {
    name: string;
    email: string;
    role: string;
    skills: string[];
    team: { id: number } | null;
  }
): Promise<User> => {
  const r = await apiClient.put<User>(`/api/users/${id}`, data);
  return r.data;
};

export const deleteUser = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/users/${id}`);
};

export const useTeams = (enabled = true): UseQueryResult<Team[]> =>
  useQuery({ queryKey: ["teams"], queryFn: getTeams, enabled });

export const useUsers = (enabled = true): UseQueryResult<User[]> =>
  useQuery({ queryKey: ["users"], queryFn: getUsers, enabled });

export const useCreateTeam = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createTeam,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["teams"] });
    },
  });
};

export const useUpdateTeam = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: { name: string; skills: string[]; workload: number };
    }) => updateTeam(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["teams"] });
      qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useDeleteTeam = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteTeam,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["teams"] });
      qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useCreateUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useUpdateUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: {
        name: string;
        email: string;
        role: string;
        skills: string[];
        team: { id: number } | null;
      };
    }) => updateUser(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const useDeleteUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60,
        gcTime: 1000 * 60 * 10,
      },
    },
  });
