"use client";

import { useState } from "react";
import { saveTheme } from "@/app/problems/actions";
import type { Theme } from "@/lib/config";

export function ThemeToggle({ initialTheme }: { initialTheme: Theme }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    // Instant visual feedback; saveTheme persists the cookie (+ DB if logged in).
    document.documentElement.classList.toggle("dark", next === "dark");
    void saveTheme(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      aria-label="Toggle day/night mode"
      className="rounded-md border border-zinc-300 px-2 py-1.5 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
    >
      {theme === "dark" ? "🌙" : "☀️"}
    </button>
  );
}
