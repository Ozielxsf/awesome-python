import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spotted",
  description: "Spot cars in the wild, identify them with AI, and build your garage.",
  appleWebApp: { capable: true, title: "Spotted", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0b0d10",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <Link href="/" className="logo">SPOTTED<span>.</span></Link>
        </header>
        <main className="main">{children}</main>
        <Nav />
      </body>
    </html>
  );
}
