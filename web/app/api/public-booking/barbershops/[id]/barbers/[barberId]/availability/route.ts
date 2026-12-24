const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; barberId: string }> },
) {
  const { id, barberId } = await params;
  const { search } = new URL(request.url);

  const res = await fetch(
    `${API_URL}/public-booking/barbershops/${id}/barbers/${barberId}/availability${search}`,
    { cache: "no-store" },
  );

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
