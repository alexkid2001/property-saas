import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_PATH, safeNextPath } from "@/lib/auth/redirects";
import { createClient } from "@/lib/supabase/server";

/** Exchanges the PKCE code from an email confirmation link for a session cookie. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(safeNextPath(searchParams.get("next")), request.url));
    }
  }

  return NextResponse.redirect(new URL(`${LOGIN_PATH}?error=confirmation_failed`, request.url));
}
