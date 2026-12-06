export const HOME_PATH = "/properties";
export const LOGIN_PATH = "/login";

/** Pages only meaningful for signed-out users; signed-in users are sent home. */
const GUEST_ONLY_PATHS = ["/login", "/signup"];
/** Reachable regardless of session state. */
const PUBLIC_PREFIXES = ["/auth/"];

function matches(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}

/**
 * Accepts only same-origin relative paths so `?next=` cannot be used as an open redirect.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return HOME_PATH;
  }
  return next;
}

/**
 * Decides where proxy.ts should redirect a request, or `null` to let it through.
 * UX convenience only — RLS is the security boundary.
 */
export function resolveAuthRedirect(input: {
  pathname: string;
  search: string;
  isAuthenticated: boolean;
}): string | null {
  const { pathname, search, isAuthenticated } = input;

  if (PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }

  const isGuestOnly = GUEST_ONLY_PATHS.some((path) => matches(pathname, path));

  if (isAuthenticated) {
    return isGuestOnly ? HOME_PATH : null;
  }

  if (isGuestOnly) {
    return null;
  }

  if (pathname === "/") {
    return LOGIN_PATH;
  }

  return `${LOGIN_PATH}?next=${encodeURIComponent(pathname + search)}`;
}
