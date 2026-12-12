import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource/barlow-condensed/latin-900.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Red Flag",
  description:
    "Everyone’s got a red flag. Set up a personalized Cheater Wrapped, just for fun.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
