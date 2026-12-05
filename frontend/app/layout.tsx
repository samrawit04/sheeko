import type { Metadata, Viewport } from 'next';
// Fonts are bundled with the app (no Google Fonts request): Amharic/Tigrinya always render properly,
// even offline or on slow networks, and no third party sees who opens the site.
import '@fontsource-variable/noto-sans-ethiopic';
import '@fontsource-variable/inter';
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
      </head>
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
