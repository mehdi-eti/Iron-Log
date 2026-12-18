import { NextResponse } from 'next/server';
import { getBootstrapData } from '@/server/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const payload = getBootstrapData();
    return NextResponse.json(payload);
  } catch (err) {
    console.error('Bootstrap error:', err);
    return NextResponse.json({ error: 'خطا در بارگذاری اطلاعات پایگاه‌داده.' }, { status: 500 });
  }
}
