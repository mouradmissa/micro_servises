export interface Contrat {
  id: number;
  name: string;
  client?: { id: number; slaType?: string; responseTime?: number };
}

export interface Client {
  id: number;
  slaType: string;
  responseTime: number;
  contrats?: Contrat[];
}

export type CreateClientPayload = Pick<Client, "slaType" | "responseTime">;

export interface CreateContratPayload {
  name: string;
  client: { id: number };
}
