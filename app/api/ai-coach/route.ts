import { NextResponse } from 'next/server';
import { getAiCoachState } from '@/server/ai-coach-queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const state = getAiCoachState();
    return NextResponse.json(state);
  } catch (err) {
    console.error('AI Coach GET error:', err);
    return NextResponse.json({ error: 'خطا در بارگذاری وضعیت مربی هوشمند.' }, { status: 500 });
  }
}
