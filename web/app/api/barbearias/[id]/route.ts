import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    return Response.json({ message: "Não autenticado." }, { status: 401 });
  }

  const { id } = await params;
  const payload = await request.json();

  const res = await fetch(`${API_URL}/barbearias/${id}`, {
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

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    return Response.json({ message: "Não autenticado." }, { status: 401 });
  }

  const { id } = await params;

  const res = await fetch(`${API_URL}/barbearias/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
