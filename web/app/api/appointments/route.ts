import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET() {
  const token = (await cookies()).get("token")?.value;

  const res = await fetch(`${API_URL}/appointments`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}

export async function POST(request: Request) {
  const payload = await request.json();

  const res = await fetch(`${API_URL}/appointments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
