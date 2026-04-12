import { setAccessToken } from "@/lib/auth-token";

/**
 * Obtient un nouveau JWT via la route Next (client_credentials + secret serveur).
 * À appeler après un 401 (token expiré ou absent).
 */
export async function refreshAccessTokenViaNextRoute(): Promise<string | null> {
  try {
    const r = await fetch("/api/keycloak-token");
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    if (!r.ok || typeof j.access_token !== "string") return null;
    setAccessToken(j.access_token);
    return j.access_token;
  } catch {
    return null;
  }
}
