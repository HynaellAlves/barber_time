import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; permissaoId: string }> },
) {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    return Response.json({ message: "Não autenticado." }, { status: 401 });
  }

  const { id, permissaoId } = await params;

  const res = await fetch(`${API_URL}/perfis/${id}/permissoes/${permissaoId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
