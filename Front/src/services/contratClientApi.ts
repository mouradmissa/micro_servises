import { apiClient } from "@/lib/api-client";
import type {
  Client,
  Contrat,
  CreateClientPayload,
  CreateContratPayload,
} from "@/types/contrat-client";

const base = "/clients";
const contratsBase = "/contrats";

function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  return [];
}

export async function getClients(): Promise<Client[]> {
  const res = await apiClient.get<Client[]>(base);
  return unwrapList(res.data);
}

export async function getClient(id: string | number): Promise<Client> {
  const res = await apiClient.get<Client>(`${base}/${id}`);
  return res.data;
}

export async function createClient(payload: CreateClientPayload): Promise<Client> {
  const res = await apiClient.post<Client>(base, payload);
  return res.data;
}

export async function updateClient(
  id: string | number,
  payload: CreateClientPayload
): Promise<Client> {
  const res = await apiClient.put<Client>(`${base}/${id}`, payload);
  return res.data;
}

export async function deleteClient(id: number): Promise<void> {
  await apiClient.delete(`${base}/${id}`);
}

export async function getContratsForClient(clientId: string | number): Promise<Contrat[]> {
  const res = await apiClient.get<Contrat[]>(`${base}/${clientId}/contrats`);
  return unwrapList(res.data);
}

export async function getSlaConseille(clientId: number): Promise<string> {
  const res = await apiClient.get<string>(`${base}/${clientId}/sla-conseille`, {
    responseType: "text",
  });
  const d = res.data;
  return typeof d === "string" ? d : String(d ?? "");
}

export async function getContrats(): Promise<Contrat[]> {
  const res = await apiClient.get<Contrat[]>(contratsBase);
  return unwrapList(res.data);
}

export async function getContratById(id: string | number): Promise<Contrat> {
  const res = await apiClient.get<Contrat>(`${contratsBase}/${id}`);
  return res.data;
}

export async function createContrat(payload: CreateContratPayload): Promise<Contrat> {
  const res = await apiClient.post<Contrat>(contratsBase, payload);
  return res.data;
}

export async function updateContrat(
  id: string | number,
  payload: { name: string }
): Promise<Contrat> {
  const existing = await getContratById(id);
  const clientId = existing.client?.id;
  const res = await apiClient.put<Contrat>(`${contratsBase}/${id}`, {
    name: payload.name,
    ...(clientId != null ? { client: { id: clientId } } : {}),
  });
  return res.data;
}

export async function deleteContrat(id: number): Promise<void> {
  await apiClient.delete(`${contratsBase}/${id}`);
}
