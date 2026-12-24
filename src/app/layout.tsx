import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { WebAnalytics } from "@/components/layout/web-analytics";
import { CartProvider } from "@/components/cart/cart-provider";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { siteConfig, siteUrl } from "@/config/site";
import "./globals.css";

const sans = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-sans", display: "swap" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: `Стройматериалы оптом в ${siteConfig.city}е для ТОО и ИП · ${siteConfig.name}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  metadataBase: new URL(siteUrl),
  openGraph: {
    type: "website",
    locale: "ru_KZ",
    siteName: siteConfig.name,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${sans.variable} ${display.variable}`}>
      <body className="flex min-h-screen flex-col font-sans">
        <CartProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <WhatsAppButton />
          <WebAnalytics />
        </CartProvider>
      </body>
    </html>
  );
}
