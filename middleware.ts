import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { AuthService } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/dashboard")) {
    const token = request.cookies.get("axiom_session")?.value;
    if (!token) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    const session = await AuthService.verifyToken(token);
    if (!session) {
      const res = NextResponse.redirect(new URL("/login", request.url));
      res.cookies.delete("axiom_session");
      return res;
    }

    // Isolamento estrito de rotas por perfil no Edge (Zero Trust)
    if (pathname.startsWith("/dashboard/empresa") && session.role !== "CONTRATANTE") {
      return NextResponse.redirect(new URL("/dashboard/freelancer", request.url));
    }
    if (pathname.startsWith("/dashboard/freelancer") && session.role !== "FREELANCER") {
      return NextResponse.redirect(new URL("/dashboard/empresa", request.url));
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
