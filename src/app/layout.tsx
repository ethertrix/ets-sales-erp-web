import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Ethertrix Sales & Product ERP Portal',
  description:
    'Enterprise 20-Product Multi-Plan Sales, Subscriptions, Invoicing & Payment Portal',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
