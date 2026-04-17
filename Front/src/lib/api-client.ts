import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { ApiError } from "@/types/ticket";
import { getAccessToken } from "@/lib/auth-token";
import { refreshAccessTokenViaNextRoute } from "@/lib/refresh-access-token";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

/** Client unique pour la gateway (/api → 8888) : JWT Keycloak + refresh sur 401. */
export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS) || 45000,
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
    const original = error?.config as
      | (InternalAxiosRequestConfig & { _authRetry?: boolean })
      | undefined;
    if (status === 401 && original && !original._authRetry) {
      original._authRetry = true;
      const newToken = await refreshAccessTokenViaNextRoute();
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient.request(original);
      }
    }
    const data = error?.response?.data as
      | { message?: string; error?: string }
      | undefined;
    const errorData: ApiError = {
      message:
        data?.message ||
        (typeof data?.error === "string" ? data.error : undefined) ||
        error?.message ||
        "API Error (Network/CORS/Server)",
      code: error?.response?.status?.toString() || error?.code,
    };
    return Promise.reject(errorData);
  }
);
