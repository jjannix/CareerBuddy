import type { Metadata, Viewport } from 'next';
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'CareerBuddy',
    template: '%s · CareerBuddy',
  },
  description: 'Local-first football career tracking and analytics.',
};

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#090c0f',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
