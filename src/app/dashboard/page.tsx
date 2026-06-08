import Link from "next/link";
import { auth, signIn } from "@/auth";
import { getUserProgress } from "@/lib/user-progress";
import { ProgressBar } from "@/components/progress-bar";

export const metadata = { title: "Dashboard · DSAPrep" };

const DIFF_COLOR: Record<string, string> = {
  EASY: "bg-emerald-500",
  MEDIUM: "bg-amber-500",
  HARD: "bg-rose-500",
};

export default async function DashboardPage() {
  const session = await auth();

  // Guests can't have a dashboard — invite sign-in.
  if (!session?.user?.id) {
    return (
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Your progress</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Sign in with Google to track solved problems and see your progress by
          difficulty.
        </p>
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/dashboard" });
          }}
          className="mt-6"
        >
          <button
            type="submit"
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Sign in with Google
          </button>
        </form>
        <Link href="/problems" className="mt-4 inline-block text-sm text-indigo-600">
          Browse problems as a guest →
        </Link>
      </main>
    );
  }

  const { byDifficulty, overall, reviewCount } = await getUserProgress(session.user.id);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight">Your progress</h1>
      <p className="text-sm text-zinc-500">
        {session.user.name ? `Welcome back, ${session.user.name}.` : "Welcome back."}
      </p>

      {/* Overall */}
      <section className="mt-6 rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
        <ProgressBar label="Overall" solved={overall.solved} total={overall.total} />
      </section>

      {/* Per-difficulty */}
      <section className="mt-4 space-y-4 rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="text-sm font-semibold text-zinc-500">By difficulty</h2>
        {byDifficulty.map((d) => (
          <ProgressBar
            key={d.difficulty}
            label={d.difficulty.charAt(0) + d.difficulty.slice(1).toLowerCase()}
            solved={d.solved}
            total={d.total}
            color={DIFF_COLOR[d.difficulty] ?? "bg-indigo-500"}
          />
        ))}
      </section>

      {/* Quick links */}
      <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DashLink href="/problems?status=solved" label="Solved" value={overall.solved} />
        <DashLink
          href="/problems?status=unsolved"
          label="Unsolved"
          value={overall.total - overall.solved}
        />
        <DashLink href="/problems?status=review" label="For review" value={reviewCount} />
        <DashLink href="/problems" label="All problems" value={overall.total} />
      </section>
    </main>
  );
}

function DashLink({ href, label, value }: { href: string; label: string; value: number }) {
  return (
    <Link
      href={href}
      className="rounded-lg border border-zinc-200 p-4 hover:border-indigo-400 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
    >
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-xs text-zinc-500">{label}</div>
    </Link>
  );
}
