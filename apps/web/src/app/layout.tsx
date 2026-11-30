import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HTC Group | Corporate Website",
  description: "HTC corporate website — development foundation",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
