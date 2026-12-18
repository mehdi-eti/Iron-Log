import { NextRequest, NextResponse } from 'next/server';
import {
  getAiProviderSecretById,
  updateProviderTestResult,
} from '@/server/ai-providers';
import { testAiProviderConnection } from '@/server/ai-coach';
import { getBootstrapData } from '@/server/queries';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const providerId = Number(id);
    if (!Number.isInteger(providerId) || providerId <= 0) {
      return NextResponse.json({ error: 'شناسه کلید معتبر نیست.' }, { status: 400 });
    }

    const secret = getAiProviderSecretById(providerId);
    if (!secret) {
      return NextResponse.json({ error: 'کلید مورد نظر پیدا نشد.' }, { status: 404 });
    }

    const result = await testAiProviderConnection(secret);
    updateProviderTestResult(providerId, result.ok ? 'ok' : 'error', result.message);

    return NextResponse.json({
      ok: result.ok,
      message: result.message,
      bootstrap: getBootstrapData(),
    });
  } catch (err) {
    console.error('AI provider test error:', err);
    return NextResponse.json(
      { error: 'خطا در تست اتصال کلید API.' },
      { status: 500 }
    );
  }
}
