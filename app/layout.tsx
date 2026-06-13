import type { Metadata } from "next";
import ".//globals.css";

export const metadata: Metadata = {
  title: "CivicOps AI",
  description:
    "Autonomous civic grievance and urban operations system for smart cities.",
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