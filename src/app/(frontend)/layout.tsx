import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { GeistSans } from "geist/font/sans";
import { ThemeProvider } from "@/components/theme-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { site } from "@/lib/site";
import { assetUrl } from '@/lib/cdn';
import "./globals.css";

// Load GeistMono without `<link rel="preload" as="font">` so its 71 KB variable WOFF2 never competes with the LCP cover image on mobile 4G.
const GeistMono = localFont({
  src: "../../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  preload: false,
  display: "swap",
  adjustFontFallback: false,
  fallback: [
    "ui-monospace",
    "SFMono-Regular",
    "Roboto Mono",
    "Menlo",
    "Monaco",
    "Liberation Mono",
    "DejaVu Sans Mono",
    "Courier New",
    "monospace",
  ],
  weight: "100 900",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: "%s · Mason" },
  description: site.description,
  applicationName: site.siteName,
  creator: site.name,
  referrer: "strict-origin-when-cross-origin",
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: assetUrl('favicon.ico'), sizes: '16x16 32x32 48x48', type: 'image/x-icon' },
      { url: assetUrl('icon.png'), sizes: '48x48', type: 'image/webp' },
      { url: assetUrl('icons/icon-192.png'), sizes: '192x192', type: 'image/webp' },
    ],
    apple: [{ url: assetUrl('apple-icon.png'), sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfcfe" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0e10" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`} data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://cdn.0xmason.com" crossOrigin="" />
      </head>
      <body>
        <ThemeProvider>
          <a href="#main-content" className="skip-link">跳到正文</a>
          <SiteHeader />
          {children}
          <SiteFooter />
        </ThemeProvider>
      </body>
    </html>
  );
}
