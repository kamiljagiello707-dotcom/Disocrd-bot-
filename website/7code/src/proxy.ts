import { NextResponse, type NextRequest } from "next/server";

/* Szybkie przekierowanie bez ciasteczka sesji. Prawdziwe sprawdzenie (czy sesja
   istnieje i czy to admin) robią layouty /panel i /admin. */
export function proxy(request: NextRequest) {
  if (request.cookies.has("7c_session")) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = "/logowanie";
  url.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/panel/:path*", "/admin/:path*"] };
