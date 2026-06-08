import { redirect } from "next/navigation";

export default function Home() {
  // The problem browser is the landing experience for now.
  // A user dashboard can take this route later (Phase 6).
  redirect("/problems");
}
