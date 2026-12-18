import { NextRequest, NextResponse } from 'next/server';
import { getAllExercises } from '@/server/queries';
import {
  appendProgramModificationVersion,
  getAiCoachState,
} from '@/server/ai-coach-queries';
import { CoachApiError, modifyCoachProgram } from '@/server/ai-coach';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { message?: string };
    const feedbackMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!feedbackMessage) {
      return NextResponse.json({ error: 'لطفاً درخواست تغییر خود را بنویسید.' }, { status: 400 });
    }

    const state = getAiCoachState();
    if (!state.activeRequestId || !state.generatedProgramId || state.versions.length === 0) {
      return NextResponse.json(
        { error: 'هنوز برنامه‌ای در پیش‌نمایش فعال نیست.' },
        { status: 400 }
      );
    }

    const activeVer =
      state.versions.find((v) => v.version_number === state.currentVersion) ??
      state.versions[state.versions.length - 1];

    const exercises = getAllExercises();

    const result = await modifyCoachProgram({
      currentProgram: activeVer.program_data,
      currentVersion: activeVer.version_number,
      feedbackMessage,
      profile: state.aiProfile,
      recentMessages: state.messages,
      exercises,
    });

    const nextState = appendProgramModificationVersion({
      requestId: state.activeRequestId,
      generatedProgramId: state.generatedProgramId,
      userMessage: feedbackMessage,
      assistantReply: result.assistantReply,
      changeSummary: result.changeSummary,
      changeReason: result.changeReason,
      safetyNotes: result.safetyConflictWarning,
      updatedProgram: result.program,
    });

    return NextResponse.json(nextState);
  } catch (err) {
    console.error('AI Coach feedback error:', err);
    if (err instanceof CoachApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: 'خطا در اعمال تغییرات روی برنامه. لطفاً دوباره امتحان کنید.' },
      { status: 500 }
    );
  }
}
