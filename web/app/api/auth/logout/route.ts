import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function POST() {
  const token = (await cookies()).get("token")?.value;

  if (token) {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  }

  const response = Response.json({ ok: true });
  response.headers.append(
    "Set-Cookie",
    `token=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`,
  );
  return response;
}
