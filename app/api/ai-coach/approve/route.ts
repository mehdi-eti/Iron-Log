import { NextRequest, NextResponse } from 'next/server';
import { getBootstrapData } from '@/server/queries';
import { approveAiProgramIntoLibrary, getAiCoachState } from '@/server/ai-coach-queries';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      generatedProgramId?: number;
      versionNumber?: number;
      customName?: string;
      activate?: boolean;
    };

    const currentState = getAiCoachState();
    const generatedProgramId = Number(body.generatedProgramId ?? currentState.generatedProgramId);
    if (!generatedProgramId) {
      return NextResponse.json({ error: 'برنامه‌ای برای تأیید یافت نشد.' }, { status: 400 });
    }

    const result = approveAiProgramIntoLibrary({
      generatedProgramId,
      versionNumber: body.versionNumber ? Number(body.versionNumber) : undefined,
      customName: body.customName,
      activate: body.activate !== false,
    });

    const bootstrap = getBootstrapData();
    return NextResponse.json({
      bootstrap,
      coachState: result.state,
      createdProgramId: result.createdProgramId,
    });
  } catch (err) {
    console.error('AI Coach approve error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'خطا در ذخیره نهایی برنامه.' },
      { status: 400 }
    );
  }
}
