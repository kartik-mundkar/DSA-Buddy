import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { GuestSignInPrompt } from "@/components/guest-sign-in-prompt";
import { GuestSync } from "@/components/guest-sync";
import { getResolvedTheme } from "@/lib/theme";
import { auth } from "@/auth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DSAPrep — Company-wise DSA Problems",
  description:
    "Browse, filter, and track company-wise DSA interview problems.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  const theme = await getResolvedTheme(session);
  const isAuthenticated = !!session?.user;

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased ${
        theme === "dark" ? "dark" : ""
      }`}
    >
      <body className="min-h-full flex flex-col bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
        <Navbar theme={theme} session={session} />
        {children}
        <GuestSignInPrompt />
        <GuestSync isAuthenticated={isAuthenticated} />
      </body>
    </html>
  );
}
