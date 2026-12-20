import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(request: Request) {
  const token = (await cookies()).get("token")?.value;

  const { search } = new URL(request.url);

  const res = await fetch(`${API_URL}/auditoria${search}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
