import { NextResponse } from 'next/server';
import { cancelActiveAiDraft } from '@/server/ai-coach-queries';

export async function DELETE() {
  try {
    const state = cancelActiveAiDraft();
    return NextResponse.json(state);
  } catch (err) {
    console.error('AI Coach delete draft error:', err);
    return NextResponse.json({ error: 'خطا در لغو پیش‌نویس.' }, { status: 400 });
  }
}
