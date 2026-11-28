import type { Metadata, Viewport } from "next";
import { Chakra_Petch, DotGothic16 } from "next/font/google";
import Link from "next/link";
import Nav from "@/components/Nav";
import "./globals.css";

const legend = Chakra_Petch({ subsets: ["latin"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"], variable: "--font-legend" });
const dot = DotGothic16({ subsets: ["latin"], weight: "400", variable: "--font-dot" });

export const metadata: Metadata = {
  title: "Spotted",
  description: "Spot rare cars in the wild, show off your build, and climb the standings.",
  appleWebApp: { capable: true, title: "Spotted", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#030404",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${legend.variable} ${dot.variable}`}>
      <body>
        <header className="top">
          <Link href="/" className="logo" aria-label="Spotted home">
            <span className="logo-mark" aria-hidden="true" />
            SPOTTED
          </Link>
          <span className="logo-jp" lang="ja">発見</span>
        </header>
        <main className="main">{children}</main>
        <Nav />
      </body>
    </html>
  );
}
