export type Team = {
  id: number;
  name: string;
  skills: string[];
  workload: number;
};

export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  skills: string[];
  team: { id: number; name?: string } | null;
};

export type ApiError = {
  message: string;
  code?: string;
};
