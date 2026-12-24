import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string; weekday: string }> },
) {
  const token = (await cookies()).get("token")?.value;

  const { userId, weekday } = await params;
  const payload = await request.json();

  const res = await fetch(`${API_URL}/work-schedules/${userId}/${weekday}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
