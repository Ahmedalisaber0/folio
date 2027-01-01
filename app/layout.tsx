import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Folio — a quieter place to write",
  description: "A lightweight document editor for thoughtful work.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
