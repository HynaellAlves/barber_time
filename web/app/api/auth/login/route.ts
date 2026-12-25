const API_URL = process.env.NEXT_PUBLIC_API_URL;

function tokenMaxAgeSeconds(token: string): number | null {
  const payloadSegment = token.split(".")[1];
  if (!payloadSegment) return null;

  try {
    const json = Buffer.from(payloadSegment, "base64url").toString("utf8");
    const payload: unknown = JSON.parse(json);
    const exp = (payload as { exp?: unknown }).exp;
    if (typeof exp !== "number") return null;

    return Math.max(0, exp - Math.floor(Date.now() / 1000));
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const payload = await request.json();

  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const body = await res.json();

  if (!res.ok) {
    return Response.json(body, { status: res.status });
  }

  const maxAge = tokenMaxAgeSeconds(body.token);

  const response = Response.json({ ok: true });
  response.headers.append(
    "Set-Cookie",
    `token=${body.token}; HttpOnly; Path=/; SameSite=Lax${maxAge !== null ? `; Max-Age=${maxAge}` : ""}${
      process.env.NODE_ENV === "production" ? "; Secure" : ""
    }`,
  );
  return response;
}
