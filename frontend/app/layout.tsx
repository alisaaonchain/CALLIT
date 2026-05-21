import "./globals.css";
import "@rainbow-me/rainbowkit/styles.css";
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";

const Providers = dynamic(
  () => import("@/components/Providers").then((m) => m.Providers),
  { ssr: false }
);

const WalletButton = dynamic(
  () => import("@/components/WalletButton").then((m) => m.WalletButton),
  {
    ssr: false,
    loading: () => (
      <div className="px-4 py-2 glass rounded-lg text-sm font-mono text-white/30">
        ...
      </div>
    ),
  }
);

export const metadata: Metadata = {
  title: "CALLIT — World Cup Conviction NFTs",
  description:
    "Mint prediction NFTs for FIFA World Cup 2026. Trade convictions. Claim the pool.",
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "CALLIT — World Cup Conviction NFTs",
    description: "Mint prediction NFTs for FIFA World Cup 2026 on X Layer. Trade convictions. Winners split the pool.",
    siteName: "CALLIT",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CALLIT — World Cup Conviction NFTs",
    description: "Mint prediction NFTs for FIFA World Cup 2026 on X Layer.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0a0a0a]">
        <Providers>
          <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2">
                <span className="text-2xl font-extrabold tracking-tight text-pitch text-glow font-condensed">
                  CALLIT
                </span>
                <span className="text-xs text-white/40 font-mono hidden sm:block">
                  X LAYER
                </span>
              </Link>
              <div className="flex items-center gap-2 sm:gap-5">
                <Link
                  href="/"
                  className="text-xs sm:text-sm text-white/60 hover:text-white transition-colors font-condensed tracking-wide"
                >
                  MATCHES
                </Link>
                <Link
                  href="/marketplace"
                  className="text-xs sm:text-sm text-white/60 hover:text-white transition-colors font-condensed tracking-wide"
                >
                  <span className="sm:hidden">MARKET</span>
                  <span className="hidden sm:inline">MARKETPLACE</span>
                </Link>
                <Link
                  href="/predictions"
                  className="text-xs sm:text-sm text-white/60 hover:text-white transition-colors font-condensed tracking-wide"
                >
                  <span className="sm:hidden">MINE</span>
                  <span className="hidden sm:inline">MY CALLS</span>
                </Link>
                <Link
                  href="/leaderboard"
                  className="text-xs sm:text-sm text-white/60 hover:text-white transition-colors font-condensed tracking-wide"
                >
                  <span className="sm:hidden">BOARD</span>
                  <span className="hidden sm:inline">LEADERBOARD</span>
                </Link>
                <WalletButton />
              </div>
            </div>
          </nav>
          <main className="pt-20 pb-12 relative z-10">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
