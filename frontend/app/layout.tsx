import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'SpaceVerse — Intelligent workspace operations', description: 'A spatial workspace booking platform.' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
