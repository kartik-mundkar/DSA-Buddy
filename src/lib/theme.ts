// Server-side theme resolution for SSR (avoids a flash of the wrong theme).
// Precedence: theme cookie -> logged-in user's saved preference -> default.

import { cookies } from "next/headers";
import type { Session } from "next-auth";
import { getUserTheme } from "@/lib/user-progress";
import { THEME_COOKIE, DEFAULT_THEME, type Theme } from "@/lib/config";

export async function getResolvedTheme(session: Session | null): Promise<Theme> {
  const cookieTheme = (await cookies()).get(THEME_COOKIE)?.value;
  if (cookieTheme === "dark" || cookieTheme === "light") return cookieTheme;

  if (session?.user?.id) {
    const saved = await getUserTheme(session.user.id);
    if (saved) return saved;
  }
  return DEFAULT_THEME;
}
