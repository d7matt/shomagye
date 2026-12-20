import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/database.types";

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const user = await supabase.auth.getUser();
  const url = request.nextUrl.clone();

  const isPublicPage =
    url.pathname === "/" ||
    url.pathname.startsWith("/parent/");

  const isAuthRoute =
    url.pathname.startsWith("/login") ||
    url.pathname.startsWith("/auth") ||
    url.pathname.startsWith("/signup") ||
    url.pathname.startsWith("/forgot-password") ||
    url.pathname.startsWith("/reset-password");

  const isPublicApi = url.pathname.startsWith("/api/webhooks");

  // If authenticated and trying to access login/signup, redirect to dashboard
  if (
    user.data.user &&
    (url.pathname.startsWith("/login") || url.pathname.startsWith("/signup"))
  ) {
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // If unauthenticated and not on a public route, auth route, or public webhook
  if (
    !user.data.user &&
    !isPublicPage &&
    !isAuthRoute &&
    !isPublicApi
  ) {
    url.pathname = "/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!api/webhooks|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
