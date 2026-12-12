const API_URL = process.env.NEXT_PUBLIC_API_URL;
const SEVEN_DAYS_SECONDS = 60 * 60 * 24 * 7;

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

  const response = Response.json({ ok: true });
  response.headers.append(
    "Set-Cookie",
    `token=${body.token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SEVEN_DAYS_SECONDS}${
      process.env.NODE_ENV === "production" ? "; Secure" : ""
    }`,
  );
  return response;
}
