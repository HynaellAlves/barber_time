import { NextRequest, NextResponse } from "next/server";

// Rotas de API que nao exigem token: login (ainda nao autenticado) e
// logout (trata o token como opcional, precisa funcionar mesmo sem um).
const API_ROUTES_WITHOUT_CHECK = ["/api/auth/login", "/api/auth/logout"];

// Prefixos de rotas publicas (telas de /consulta e /agendar, sem login):
// consulta por codigo e todo o modulo de listagem/disponibilidade pra
// montar o agendamento.
const API_PREFIXES_WITHOUT_CHECK = ["/api/appointments/lookup/", "/api/public-booking/"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;

  const isRotaPublica =
    API_ROUTES_WITHOUT_CHECK.includes(pathname) ||
    API_PREFIXES_WITHOUT_CHECK.some((prefix) => pathname.startsWith(prefix)) ||
    (pathname === "/api/appointments" && request.method === "POST");

  if (isRotaPublica) {
    return NextResponse.next();
  }
  if (!token) {
    return NextResponse.json({ message: "Não autenticado." }, { status: 401 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
