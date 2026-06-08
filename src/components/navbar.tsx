import Link from "next/link";
import type { Session } from "next-auth";
import { signIn, signOut } from "@/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import type { Theme } from "@/lib/config";

export function Navbar({ theme, session }: { theme: Theme; session: Session | null }) {
  const user = session?.user;

  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/problems" className="text-lg font-bold tracking-tight">
          DSA<span className="text-indigo-600">Prep</span>
        </Link>
        <div className="flex items-center gap-4 text-sm text-zinc-600 dark:text-zinc-400">
          <Link href="/problems" className="hover:text-zinc-900 dark:hover:text-zinc-100">
            Problems
          </Link>
          {user && (
            <Link
              href="/dashboard"
              className="hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Dashboard
            </Link>
          )}

          <ThemeToggle initialTheme={theme} />

          {user ? (
            <div className="flex items-center gap-3">
              {user.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt={user.name ?? "avatar"}
                  width={28}
                  height={28}
                  referrerPolicy="no-referrer"
                  className="rounded-full"
                />
              )}
              <span className="hidden text-zinc-900 sm:inline dark:text-zinc-100">
                {user.name ?? user.email}
              </span>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/problems" });
                }}
              >
                <button
                  type="submit"
                  className="rounded-md border border-zinc-300 px-2.5 py-1.5 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  Sign out
                </button>
              </form>
            </div>
          ) : (
            <form
              action={async () => {
                "use server";
                await signIn("google", { redirectTo: "/problems" });
              }}
            >
              <button
                type="submit"
                className="rounded-md bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-500"
              >
                Sign in with Google
              </button>
            </form>
          )}
        </div>
      </nav>
    </header>
  );
}
