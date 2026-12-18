# IronLog | آیرون‌لاگ

A Persian-first strength training companion for planning workouts, logging sets, and following progress. Built with Next.js, React, TypeScript, and SQLite.

[English](#english) · [فارسی](#فارسی) · [Screenshots / تصاویر](#screenshots--تصاویر)

## Screenshots / تصاویر

### Dashboard / داشبورد
![IronLog dashboard](docs/screenshots/dashboard.png)

### AI coach / مربی هوشمند
![IronLog AI coach](docs/screenshots/ai-coach.png)

### Progress / پیشرفت
![IronLog progress tracking](docs/screenshots/progress.png)

## English

### Features

- A dashboard with the next workout, weekly activity, and training volume.
- Training programs, workout sessions, set logging, and an exercise library.
- Progress charts, personal records, goals, body measurements, and workout history.
- An AI coach for creating and refining personalized training plans. Configure Gemini, OpenAI, Claude, OpenRouter, DeepSeek, Groq, or a compatible custom provider in settings.
- Persian right-to-left interface, Jalali calendar, themes, and backup tools.

### Getting started

**Requirements:** Node.js and pnpm. The SQLite dependency is native, so your platform may need the appropriate build tools.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Create a profile and configure an AI provider in **Settings** if you want to use the AI coach. The rest of the app does not require an AI key.

For a production server:

```bash
pnpm build
pnpm start
```

Run `pnpm lint` to check the code. See [`.env.example`](.env.example) for optional environment variables; copy it to `.env.local` before setting them.

### Data and configuration

The server creates `data/ironlog.db` on first use. Set `IRONLOG_DATA_DIR` to use another directory; measurement uploads and the generated provider-key encryption file are stored there too. Back up the data directory, including `.ironlog_key`, while the app is stopped. If `AI_KEYS_ENCRYPTION_SECRET` is set, retain the same secret securely to decrypt saved provider keys after restoring. The optional `GEMINI_API_KEY` is a fallback when no provider is active.

AI requests send the information needed to generate a plan to the configured provider. Review that provider's data policies before submitting personal information.

### Project structure

- `app/` — application entry point and API routes
- `features/` and `components/` — screens and shared UI
- `server/` — SQLite, queries, and AI integrations
- `lib/` and `types/` — utilities and shared types

## فارسی

<div dir="rtl">

آیرون‌لاگ همراهی برای برنامه‌ریزی تمرینات قدرتی، ثبت ست‌ها و پیگیری پیشرفت است. رابط برنامه فارسی و راست‌به‌چپ است و با Next.js، React، TypeScript و SQLite ساخته شده است.

### امکانات

- داشبورد تمرین بعدی، فعالیت هفتگی و حجم تمرین
- ساخت و مدیریت برنامه، ثبت جلسات و ست‌ها و کتابخانه حرکات
- نمودار پیشرفت، رکوردهای شخصی، هدف‌ها، اندازه‌های بدن و تاریخچه تمرین
- مربی هوشمند برای ساخت و اصلاح برنامه شخصی؛ با پشتیبانی از Gemini، OpenAI، Claude، OpenRouter، DeepSeek، Groq و سرویس سفارشی سازگار
- تقویم شمسی، پوسته‌های ظاهری و ابزار پشتیبان‌گیری

### راه‌اندازی

به Node.js و pnpm نیاز دارید. وابستگی SQLite بومی است و ممکن است سیستم شما به ابزارهای ساخت نیاز داشته باشد.

</div>

```bash
pnpm install --frozen-lockfile
pnpm dev
```

<div dir="rtl">

نشانی <a href="http://localhost:3000">localhost:3000</a> را باز کنید و پروفایل خود را بسازید. برای استفاده از مربی هوشمند، یک ارائه‌دهنده را در بخش تنظیمات پیکربندی کنید؛ سایر بخش‌ها به کلید هوش مصنوعی نیاز ندارند.

برای اجرای نسخه تولیدی:

</div>

```bash
pnpm build
pnpm start
```

<div dir="rtl">

برای بررسی کد از <code>pnpm lint</code> استفاده کنید. متغیرهای اختیاری در فایل <a href=".env.example">.env.example</a> آمده‌اند؛ برای تنظیم آن‌ها یک نسخه با نام <code>.env.local</code> بسازید.

### داده‌ها و تنظیمات

پایگاه داده در نخستین اجرا در مسیر <code>data/ironlog.db</code> ساخته می‌شود. با متغیر <code>IRONLOG_DATA_DIR</code> می‌توانید مسیر دیگری انتخاب کنید؛ تصاویر اندازه‌گیری و فایل کلید رمزگذاری ارائه‌دهنده‌ها نیز در همان پوشه قرار می‌گیرند. هنگام خاموش بودن برنامه از کل پوشه داده، شامل فایل <code>.ironlog_key</code>، نسخه پشتیبان بگیرید. اگر <code>AI_KEYS_ENCRYPTION_SECRET</code> را تنظیم می‌کنید، برای بازیابی کلیدهای ذخیره‌شده باید همان مقدار را به‌صورت امن نگه دارید. متغیر اختیاری <code>GEMINI_API_KEY</code> زمانی استفاده می‌شود که ارائه‌دهنده فعالی تنظیم نشده باشد.

درخواست‌های مربی، اطلاعات لازم برای ساخت برنامه را به ارائه‌دهنده انتخاب‌شده ارسال می‌کنند؛ پیش از وارد کردن اطلاعات شخصی، سیاست داده آن سرویس را بررسی کنید.

### ساختار پروژه

- <code>app/</code>: نقطه ورود و مسیرهای API
- <code>features/</code> و <code>components/</code>: صفحه‌ها و اجزای رابط
- <code>server/</code>: پایگاه داده، پرس‌وجوها و ارتباط با سرویس‌های هوش مصنوعی
- <code>lib/</code> و <code>types/</code>: ابزارها و نوع‌های مشترک

</div>
