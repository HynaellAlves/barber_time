import { NextRequest, NextResponse } from "next/server";

// Rotas de API que nao exigem token: login (ainda nao autenticado) e
// logout (trata o token como opcional, precisa funcionar mesmo sem um).
const API_ROUTES_WITHOUT_CHECK = ["/api/auth/login", "/api/auth/logout"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;

  if (pathname.startsWith("/api/")) {
    if (API_ROUTES_WITHOUT_CHECK.includes(pathname)) {
      return NextResponse.next();
    }
    if (!token) {
      return NextResponse.json({ message: "Não autenticado." }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/api/:path*"],
};
