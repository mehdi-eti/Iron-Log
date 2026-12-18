import type { Metadata, Viewport } from 'next';
import { Vazirmatn, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700', '800', '900'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0A0C0F' },
    { media: '(prefers-color-scheme: light)', color: '#F6F7F9' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'آیرون‌لاگ | مدیریت هوشمند تمرینات بدنسازی',
  description:
    'اپلیکیشن فارسی و آفلاین‌پسند مدیریت تمرینات بدنسازی، برنامه‌ریزی، ثبت ست‌ها، نوت آماده Apple Notes، رکوردهای شخصی و نمودار پیشرفت.',
  openGraph: {
    title: 'آیرون‌لاگ | مدیریت هوشمند تمرینات بدنسازی',
    description:
      'اپلیکیشن فارسی و آفلاین‌پسند مدیریت تمرینات بدنسازی، برنامه‌ریزی، ثبت ست‌ها و نوت Apple Notes.',
    type: 'website',
    locale: 'fa_IR',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'آیرون‌لاگ | IronLog',
    description: 'مدیریت حرفه‌ای تمرینات بدنسازی و پیشرفت.',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'آیرون‌لاگ',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`dark ${vazirmatn.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-[#F6F7F9] text-slate-900 dark:bg-[#0A0C0F] dark:text-slate-100 antialiased selection:bg-[var(--accent)] selection:text-[var(--accent-fg)]"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
