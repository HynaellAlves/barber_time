const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const res = await fetch(`${API_URL}/public-booking/barbershops/${id}/services`, {
    cache: "no-store",
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
