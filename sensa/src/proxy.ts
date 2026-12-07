import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Production only: refreshes the Supabase Auth session cookie before private
 * routes render (Server Components cannot write cookies). Demo mode uses its
 * own server-side sessions and skips this entirely. Authorisation is NOT
 * decided here — every page and action checks the session and permissions itself.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || process.env.SENSA_DEMO_MODE === "true") return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/app/:path*", "/admin/:path*", "/expert/:path*", "/partner/:path*", "/onboarding", "/invite/:path*", "/api/account/:path*", "/api/media/:path*"],
};
