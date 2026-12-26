const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ barberId: string }> },
) {
  const { barberId } = await params;

  const res = await fetch(`${API_URL}/public-booking/barbers/${barberId}/services`, {
    cache: "no-store",
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
