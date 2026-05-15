import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";

import AssetResourceHints from "@/components/AssetResourceHints";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

const themeInitScript = `
  try {
    var theme = window.localStorage.getItem("good-things-theme") === "dark" ? "theme-dark" : "theme-light";
    document.body.classList.remove("theme-light", "theme-dark");
    document.body.classList.add(theme);
  } catch {}
`;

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
      <body className={`${spaceGrotesk.variable} theme-light`} suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <AssetResourceHints />
        {children}
      </body>
    </html>
  );
}
