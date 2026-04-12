/** Statuts possibles côté API / formulaires (FR + EN). */
export const TICKET_STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "OPEN", label: "Ouvert (OPEN)" },
  { value: "OUVERT", label: "Ouvert (OUVERT)" },
  { value: "IN_PROGRESS", label: "En cours (IN_PROGRESS)" },
  { value: "EN COURS", label: "En cours (EN COURS)" },
  { value: "RESOLVED", label: "Resolu (RESOLVED)" },
  { value: "CLOSED", label: "Ferme (CLOSED)" },
  { value: "FERME", label: "Ferme (FERME)" },
];

export function statusUpper(s: string | undefined): string {
  return (s ?? "").trim().toUpperCase();
}

export function isTicketDoneStatus(status: string | undefined): boolean {
  const u = statusUpper(status);
  return u === "CLOSED" || u === "RESOLVED" || u === "FERME" || u.includes("FERM");
}

export function isTicketInProgressStatus(status: string | undefined): boolean {
  const u = statusUpper(status);
  return u === "IN_PROGRESS" || u.includes("COURS");
}

export function isTicketOpenLikeStatus(status: string | undefined): boolean {
  if (isTicketDoneStatus(status) || isTicketInProgressStatus(status)) return false;
  const u = statusUpper(status);
  return u === "OPEN" || u === "OUVERT" || u.length === 0;
}

export function ticketsForTeam(
  all: { teamId?: string }[],
  teamId: number | string
): typeof all {
  const tid = String(teamId);
  return all.filter((t) => t.teamId != null && String(t.teamId) === tid);
}

export function ticketsForAssignedUser(
  all: { assignedUserId?: string }[],
  userId: number | string
): typeof all {
  const uid = String(userId);
  return all.filter(
    (t) => t.assignedUserId != null && String(t.assignedUserId) === uid
  );
}
