import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { AppDataProvider } from '@/context/AppDataContext';
import { GeminiProvider } from '@/context/GeminiContext';

export const metadata: Metadata = {
  title: 'Valupak Solution | PT Valupak Reka Tama B2B Packaging Platform',
  description:
    'Secure internal B2B packaging consultancy, CRM pipeline, solution projects, and Gemini intelligence platform for PT Valupak Reka Tama.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans">
        <AuthProvider>
          <AppDataProvider>
            <GeminiProvider>{children}</GeminiProvider>
          </AppDataProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
