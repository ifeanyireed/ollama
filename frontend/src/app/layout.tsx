import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const dropa = localFont({
  src: "./fonts/Dropa-Regular.woff2",
  display: "block",
  variable: "--font-dropa",
});

export const metadata: Metadata = {
  title: "Local Multi-Agent AI Platform | Nexa Architecture",
  description: "Private local multi-agent AI research, school enrichment, and NERDC lesson note authoring.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={dropa.variable} suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
