import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Virallenth - Chat With Your Documents",
  description: "AI-powered document intelligence with source citations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
