import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "软体身体记录系统",
  description: "私人使用的慢性症状记录工具。"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
