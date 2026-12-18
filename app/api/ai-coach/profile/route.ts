import { NextRequest, NextResponse } from 'next/server';
import { saveAiProfile } from '@/server/ai-coach-queries';
import type { AiProfileInput } from '@/types/ironlog';

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<AiProfileInput>;
    const saved = saveAiProfile(body);
    return NextResponse.json({ aiProfile: saved });
  } catch (err) {
    console.error('AI Coach profile PUT error:', err);
    return NextResponse.json({ error: 'خطا در ذخیره خودکار پاسخ‌ها.' }, { status: 400 });
  }
}
