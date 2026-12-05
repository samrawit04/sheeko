import type { Metadata, Viewport } from 'next';
import './globals.css';
import { LanguageProvider } from '@/lib/i18n';

// The tab title and icon are the shop's — never the support side's.
export const metadata: Metadata = {
  title: 'sheeko — ፋሽን፣ ጌጣጌጥ፣ ውበት',
  description: 'ልብስ፣ ጌጣጌጥና የውበት ምርቶች በአዲስ አበባ።',
  appleWebApp: { capable: true, title: 'sheeko', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // translate="no" + the "notranslate" meta stop Chrome/Google Translate from auto-translating
    // the page (that was what switched the language by itself). The app has its own switcher.
    <html lang="am" translate="no" className="notranslate">
      <head>
        <meta name="google" content="notranslate" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
