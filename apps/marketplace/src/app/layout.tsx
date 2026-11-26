import type { Metadata } from 'next';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/800-italic.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import './globals.css';
import { MarketplaceProvider } from '@/components/cart/marketplace-context';

export const metadata: Metadata = {
  metadataBase: new URL('https://sparesell.lk'),
  title: {
    default: 'SpareSell — Genuine Parts. Smart Prices. | Sri Lanka Auto Parts',
    template: '%s | SpareSell Sri Lanka',
  },
  description:
    "Sri Lanka's multi-merchant automotive spare parts marketplace. Compare genuine OEM & aftermarket parts, verify exact vehicle fitment, and pay via Bank Slip Upload or Cash on Delivery (LKR).",
  keywords: [
    'spare parts Sri Lanka',
    'genuine auto parts Colombo',
    'Toyota parts Sri Lanka',
    'Honda Vezel parts',
    'Suzuki Wagon R spare parts',
    'SpareSell',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_LK',
    siteName: 'SpareSell Sri Lanka',
    title: 'SpareSell — Genuine Parts. Smart Prices.',
    description:
      'Shop verified automotive spare parts across Sri Lankan partner shops & SpareSell Warehouse with 100% vehicle fitment matching.',
    images: ['/images/banners/hero-bg.webp'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-LK">
      <body className="bg-white text-[#08264B] antialiased selection:bg-[#EF1717] selection:text-white min-h-screen flex flex-col">
        <MarketplaceProvider>{children}</MarketplaceProvider>
      </body>
    </html>
  );
}
