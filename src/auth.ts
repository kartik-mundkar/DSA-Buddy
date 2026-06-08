// Auth.js (NextAuth v5) configuration.
// - Google provider (reads AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET from env automatically).
// - Prisma adapter -> database-backed sessions in the User/Account/Session tables.
// - Session callback exposes the user's id and role for per-user features (Phase 5+).

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  // The generated Prisma 7 client is structurally compatible with the adapter.
  adapter: PrismaAdapter(prisma as never),
  providers: [Google],
  trustHost: true,
  callbacks: {
    session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
        session.user.role = (user as { role?: string }).role ?? "user";
      }
      return session;
    },
  },
});
