import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Good Things",
  description: "A terminal-aesthetic workspace built with SRCL components.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="theme-light">{children}</body>
    </html>
  );
}
