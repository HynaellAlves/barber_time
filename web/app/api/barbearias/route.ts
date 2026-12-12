const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET() {
  const res = await fetch(`${API_URL}/barbearias`);
  const body = await res.json();
  return Response.json(body, { status: res.status });
}

export async function POST(request: Request) {
  const payload = await request.json();

  const res = await fetch(`${API_URL}/barbearias`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
