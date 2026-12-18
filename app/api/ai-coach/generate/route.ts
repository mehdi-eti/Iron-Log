import { NextRequest, NextResponse } from 'next/server';
import { getAllExercises } from '@/server/queries';
import {
  createGeneratedProgramRecord,
  getSavedAiProfile,
  saveAiProfile,
} from '@/server/ai-coach-queries';
import { CoachApiError, generateCoachProgram } from '@/server/ai-coach';
import type { AiProfileInput } from '@/types/ironlog';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { profile?: Partial<AiProfileInput> };
    const profile = body.profile ? saveAiProfile(body.profile) : getSavedAiProfile();
    const exercises = getAllExercises();

    const { program, assistantWelcome } = await generateCoachProgram(profile, exercises);

    const state = createGeneratedProgramRecord({
      profile,
      programData: program,
      assistantWelcome,
    });

    return NextResponse.json(state, { status: 201 });
  } catch (err) {
    console.error('AI Coach generate error:', err);
    if (err instanceof CoachApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: 'خطا در تولید برنامه توسط مربی هوشمند. لطفاً دوباره امتحان کنید.' },
      { status: 500 }
    );
  }
}
