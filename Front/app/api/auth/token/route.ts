import { NextResponse } from "next/server";

export async function POST() {
  const tokenUrl = process.env.KEYCLOAK_TOKEN_URL;
  const clientId = process.env.KEYCLOAK_CLIENT_ID;
  const clientSecret = process.env.KEYCLOAK_CLIENT_SECRET;

  if (!tokenUrl || !clientId || !clientSecret) {
    return NextResponse.json(
      {
        message:
          "Missing Keycloak env vars. Set KEYCLOAK_TOKEN_URL, KEYCLOAK_CLIENT_ID, KEYCLOAK_CLIENT_SECRET.",
      },
      { status: 500 }
    );
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });

  const contentType = res.headers.get("content-type") ?? "application/json";
  const payload = await res.text();

  return new NextResponse(payload, {
    status: res.status,
    headers: { "Content-Type": contentType },
  });
}
