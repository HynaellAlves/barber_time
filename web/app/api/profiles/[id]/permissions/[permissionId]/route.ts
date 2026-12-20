import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; permissionId: string }> },
) {
  const token = (await cookies()).get("token")?.value;

  const { id, permissionId } = await params;

  const res = await fetch(`${API_URL}/profiles/${id}/permissions/${permissionId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
