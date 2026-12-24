const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;

  const res = await fetch(`${API_URL}/appointments/lookup/${code}`, {
    cache: "no-store",
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
