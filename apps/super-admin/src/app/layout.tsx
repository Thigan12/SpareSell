import type { Metadata } from 'next';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'SpareSell — Super Admin Console & Central Warehouse',
  description:
    'Sovereign multi-tenant e-commerce catalog curation, margin protection, bank slip verification, order splitting, and central warehouse dispatch management.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slateCanvas text-slateText antialiased">
        {children}
      </body>
    </html>
  );
}
