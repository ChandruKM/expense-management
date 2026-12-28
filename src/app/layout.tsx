import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { THEME_SCRIPT } from "@/utils/theme";
import "./globals.css";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"], // latin-ext has the rupee sign
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Chandru's Wallet - Smart Expense Management",
  description: "Track expenses, budgets, bills and savings",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Chandru's Wallet",
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0a5f5b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <head>
        {/* Before first paint, so the saved theme never flashes */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Chandru's Wallet" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body className="bg-app text-ink min-h-screen">
        {children}
      </body>
    </html>
  );
}
