
import type { Metadata } from "next";
import "./globals.css";
import AuthGuard from "@/components/AuthGuard";

export const metadata: Metadata = {
  title: "نظام عروض الأسعار",
  description: "نظام إدارة عروض الأسعار",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" style={{ colorScheme: "light" }}>
      <body
        style={{
          backgroundColor: "#ffffff",
          color: "#171717",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <AuthGuard>{children}</AuthGuard>
      </body>
    </html>
  );
}
