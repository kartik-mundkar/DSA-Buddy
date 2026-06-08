// App-wide tunables.

// How many problems a guest may tick before we start nudging them to sign in.
// After this many ticks, every subsequent tick/untick shows the sign-in reminder.
export const GUEST_FREE_TICKS = 2;

export type Theme = "light" | "dark";
export const DEFAULT_THEME: Theme = "light";
export const THEME_COOKIE = "theme";
