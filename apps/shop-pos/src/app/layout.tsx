import type { Metadata } from 'next';
import '@fontsource/montserrat/latin-600.css';
import '@fontsource/montserrat/latin-700.css';
import '@fontsource/montserrat/latin-800.css';
import '@fontsource/montserrat/latin-800-italic.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'SpareSell Business — Partner Shop Stock & POS Terminal',
    template: '%s | SpareSell Business POS',
  },
  description:
    'Multi-tenant Partner Shop Stock, Arriving Dates, Walk-In Counter POS Billing (80mm / A4), and SpareSell Online Sub-Order Fulfilment Portal.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-[#08264B] antialiased">
        {children}
      </body>
    </html>
  );
}
