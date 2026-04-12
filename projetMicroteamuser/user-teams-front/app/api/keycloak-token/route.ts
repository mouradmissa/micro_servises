import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * client_credentials — même URL que Postman (Access Token URL).
 * .env.local : KEYCLOAK_TOKEN_URL (recommandé) ou KEYCLOAK_URL + KEYCLOAK_REALM + KEYCLOAK_CLIENT_SECRET.
 */
export async function GET() {
  const base = process.env.KEYCLOAK_URL ?? "http://localhost:8180";
  const realm = process.env.KEYCLOAK_REALM ?? "JobBoardKeycloack";
  const clientId = process.env.KEYCLOAK_CLIENT_ID ?? "gateway";
  const clientSecret = process.env.KEYCLOAK_CLIENT_SECRET;
  const explicitTokenUrl = process.env.KEYCLOAK_TOKEN_URL?.trim();

  if (!clientSecret?.trim()) {
    return NextResponse.json(
      {
        error:
          "KEYCLOAK_CLIENT_SECRET manquant dans user-teams-front/.env.local — redémarrer npm run dev après modification.",
      },
      { status: 500 }
    );
  }

  const tokenUrl =
    explicitTokenUrl ||
    `${base.replace(/\/$/, "")}/realms/${encodeURIComponent(realm)}/protocol/openid-connect/token`;
  // Keycloak recommande l’auth client en Basic (RFC 6749) ; évite aussi certains soucis de parsing.
  const basic = Buffer.from(
    `${clientId}:${clientSecret.trim()}`,
    "utf8"
  ).toString("base64");
  const body = new URLSearchParams({
    grant_type: "client_credentials",
  });

  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basic}`,
    },
    body: body.toString(),
  });

  const data = (await res.json()) as Record<string, unknown>;

  if (!res.ok) {
    const hint =
      data.error === "unauthorized_client"
        ? {
            hint:
              "Dans Keycloak : Clients → gateway → onglet Settings → Capability config / Authentication flow : cochez « Service account roles » (compte de service), Client authentication = On, puis Save. Sans cela, grant_type=client_credentials renvoie unauthorized_client.",
          }
        : {};
    return NextResponse.json({ ...data, ...hint }, { status: res.status });
  }

  const access_token = data.access_token;
  if (typeof access_token !== "string") {
    return NextResponse.json(
      { error: "Réponse Keycloak invalide (pas d'access_token)." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    access_token,
    expires_in: data.expires_in,
  });
}
