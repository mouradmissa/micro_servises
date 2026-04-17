export type SlaStatus = "ACTIVE" | "COMPLETED" | "BREACHED" | string;

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | string;

export interface SlaInstance {
  id: number;
  ticketId: number;
  priorityLevel: string;
  startTime: string;
  deadline: string;
  status: SlaStatus;
  riskLevel: RiskLevel;
}

export interface SlaRule {
  id: number;
  priorityLevel: string;
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
}

export interface Escalation {
  id: number;
  slaInstanceId: number;
  level: number;
  triggeredAt: string;
}
