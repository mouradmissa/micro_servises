export type Priority = "HAUTE" | "MOYENNE" | "BASSE";
export type Status = "OPEN" | "IN_PROGRESS" | "CLOSED" | "RESOLVED" | "OUVERT" | "EN COURS" | "FERME";

export interface Ticket {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: string;
  assignee?: string;
  teamId?: string;
  assignedUserId?: string;
  assignedUserName?: string;
  createdAt: string;
}

export interface CreateTicketRequest {
  title: string;
  description: string;
  priority: Priority;
  status: string;
  assignee?: string;
}

export interface UpdateTicketRequest {
  title?: string;
  description?: string;
  priority?: Priority;
  status?: string;
  assignee?: string;
}

export interface ProviderResult {
  ok: boolean;
  priority?: Priority;
  error?: string;
}

export interface PriorizeResponse {
  ticketId: string;
  priority: Priority;
}

export interface PriorizeAndSaveResponse extends PriorizeResponse {
  ticket: Ticket;
}

export interface ConsensusResponse {
  ticketId: string;
  priority: Priority;
  hf: ProviderResult;
  gemini: ProviderResult;
}

export interface ConsensusAndSaveResponse extends ConsensusResponse {
  ticket: Ticket;
}

export interface ApiError {
  message: string;
  code?: string;
}
