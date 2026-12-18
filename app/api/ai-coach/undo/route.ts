import { NextRequest, NextResponse } from 'next/server';
import { getAiCoachState, setCurrentProgramVersion } from '@/server/ai-coach-queries';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { targetVersion?: number };
    const state = getAiCoachState();
    if (!state.generatedProgramId || state.versions.length === 0) {
      return NextResponse.json({ error: 'نسخه‌ای برای بازگردانی وجود ندارد.' }, { status: 400 });
    }

    let targetVersion = Number(body.targetVersion);
    if (!targetVersion || Number.isNaN(targetVersion)) {
      const idx = state.versions.findIndex((v) => v.version_number === state.currentVersion);
      if (idx > 0) {
        targetVersion = state.versions[idx - 1].version_number;
      } else {
        targetVersion = state.versions[0].version_number;
      }
    }

    const updated = setCurrentProgramVersion(state.generatedProgramId, targetVersion);
    return NextResponse.json(updated);
  } catch (err) {
    console.error('AI Coach undo error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'خطا در بازگردانی نسخه.' },
      { status: 400 }
    );
  }
}
