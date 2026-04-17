import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { Escalation, SlaInstance, SlaRule } from "@/types/sla";

export async function fetchSlaInstances(): Promise<SlaInstance[]> {
  const r = await apiClient.get<unknown[]>("/sla");
  const data = r.data;
  return Array.isArray(data) ? (data as SlaInstance[]) : [];
}

export async function fetchBreachedSlas(): Promise<SlaInstance[]> {
  const r = await apiClient.get<unknown[]>("/sla/breached");
  const data = r.data;
  return Array.isArray(data) ? (data as SlaInstance[]) : [];
}

export async function fetchSlaRules(): Promise<SlaRule[]> {
  const r = await apiClient.get<unknown[]>("/sla-rules");
  const data = r.data;
  return Array.isArray(data) ? (data as SlaRule[]) : [];
}

export async function initializeSla(
  ticketId: number,
  priorityLevel: string
): Promise<SlaInstance> {
  const q = new URLSearchParams({
    ticketId: String(ticketId),
    priorityLevel,
  });
  const r = await apiClient.post<SlaInstance>(`/sla/initialize?${q.toString()}`);
  return r.data;
}

export async function completeSla(id: number): Promise<SlaInstance> {
  const r = await apiClient.put<SlaInstance>(`/sla/complete/${id}`);
  return r.data;
}

export async function fetchEscalations(slaId: number): Promise<Escalation[]> {
  const r = await apiClient.get<unknown[]>(`/sla/escalations/${slaId}`);
  const data = r.data;
  return Array.isArray(data) ? (data as Escalation[]) : [];
}

export function useSlaInstances(enabled = true) {
  return useQuery({
    queryKey: ["sla-instances"],
    queryFn: fetchSlaInstances,
    enabled,
  });
}

export function useBreachedSlas(enabled = true) {
  return useQuery({
    queryKey: ["sla-breached"],
    queryFn: fetchBreachedSlas,
    enabled,
  });
}

export function useSlaRules(enabled = true) {
  return useQuery({
    queryKey: ["sla-rules"],
    queryFn: fetchSlaRules,
    enabled,
  });
}

export function useInitializeSla() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      ticketId,
      priorityLevel,
    }: {
      ticketId: number;
      priorityLevel: string;
    }) => initializeSla(ticketId, priorityLevel),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sla-instances"] });
      void qc.invalidateQueries({ queryKey: ["sla-breached"] });
    },
  });
}

export function useCompleteSla() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => completeSla(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sla-instances"] });
      void qc.invalidateQueries({ queryKey: ["sla-breached"] });
    },
  });
}
