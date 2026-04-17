import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const GW = (process.env.API_PROXY_TARGET || "http://localhost:8888").replace(
  /\/$/,
  ""
);

async function proxy(req: NextRequest, segments: string[]) {
  const sub = segments.length ? segments.join("/") : "";
  const u = new URL(req.url);
  const target = `${GW}/sla-rules${sub ? `/${sub}` : ""}${u.search}`;

  const headers = new Headers();
  const auth = req.headers.get("authorization");
  if (auth) headers.set("authorization", auth);
  const ct = req.headers.get("content-type");
  if (ct) headers.set("content-type", ct);
  const accept = req.headers.get("accept");
  if (accept) headers.set("accept", accept);

  const init: RequestInit = {
    method: req.method,
    headers,
    redirect: "manual",
  };
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer();
  }

  const r = await fetch(target, init);
  const out = new NextResponse(r.body, { status: r.status });
  const ctOut = r.headers.get("content-type");
  if (ctOut) out.headers.set("content-type", ctOut);
  return out;
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path?: string[] }> }
) {
  const { path } = await ctx.params;
  return proxy(req, path ?? []);
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ path?: string[] }> }
) {
  const { path } = await ctx.params;
  return proxy(req, path ?? []);
}

export async function PUT(
  req: NextRequest,
  ctx: { params: Promise<{ path?: string[] }> }
) {
  const { path } = await ctx.params;
  return proxy(req, path ?? []);
}

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ path?: string[] }> }
) {
  const { path } = await ctx.params;
  return proxy(req, path ?? []);
}

export async function DELETE(
  req: NextRequest,
  ctx: { params: Promise<{ path?: string[] }> }
) {
  const { path } = await ctx.params;
  return proxy(req, path ?? []);
}
