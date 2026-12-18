import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'آیرون‌لاگ — مدیریت تمرینات بدنسازی',
    short_name: 'آیرون‌لاگ',
    description: 'مدیریت کامل برنامه تمرینی، ثبت ست‌ها، نوت Apple Notes و تحلیل پیشرفت بدنسازی',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    dir: 'rtl',
    lang: 'fa',
    background_color: '#0A0C0F',
    theme_color: '#0A0C0F',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
