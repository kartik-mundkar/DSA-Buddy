// Sort/status types + constants shared between the server data layer and client
// components. Kept free of any server-only imports (no Prisma) so client
// components can import it without pulling the DB driver into the browser bundle.

export type SortKey =
  | "frequency"
  | "acceptance"
  | "title"
  | "difficulty"
  | "companies";
export type SortDir = "asc" | "desc";
export type StatusFilter = "solved" | "unsolved" | "review";

export const SORT_KEYS: SortKey[] = [
  "frequency",
  "acceptance",
  "title",
  "difficulty",
  "companies",
];
export const DEFAULT_SORT: SortKey = "frequency";
export const DEFAULT_DIR: SortDir = "desc";
