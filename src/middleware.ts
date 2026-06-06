import { NextResponse, type NextRequest } from "next/server";

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

function hasSupabaseSessionCookie(request: NextRequest): boolean {
  for (const c of request.cookies.getAll()) {
    if (/^sb-.+-auth-token(\.\d+)?$/.test(c.name) && c.value) return true;
  }
  return false;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/rider") ||
    pathname.startsWith("/driver");
  const hasSession = hasSupabaseSessionCookie(request);

  // Guard protected routes only. We deliberately do NOT redirect visitors away
  // from /login or /signup based on cookie presence: a stale or invalid Supabase
  // cookie would otherwise ping-pong forever against the server-side session
  // checks (which validate the token for real). After a verified sign-in the
  // auth pages redirect to the dashboard client-side.
  if (!hasSession && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

