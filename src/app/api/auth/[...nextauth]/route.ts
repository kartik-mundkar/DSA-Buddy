// Auth.js HTTP routes (sign-in, callback, sign-out, session, etc.).
// The Google redirect URI registered in Google Cloud Console must point here:
//   http://localhost:3000/api/auth/callback/google
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
