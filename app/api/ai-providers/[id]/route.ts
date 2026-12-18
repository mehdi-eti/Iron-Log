import { NextRequest, NextResponse } from 'next/server';
import {
  activateAiProvider,
  AiProviderError,
  deleteAiProvider,
  updateAiProvider,
} from '@/server/ai-providers';
import { getBootstrapData } from '@/server/queries';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const providerId = Number(id);
    if (!Number.isInteger(providerId) || providerId <= 0) {
      return NextResponse.json({ error: 'شناسه کلید معتبر نیست.' }, { status: 400 });
    }

    const body = (await req.json().catch(() => ({}))) as {
      action?: 'activate';
      label?: string;
      provider?: string;
      model?: string;
      base_url?: string;
      api_key?: string;
      is_active?: boolean;
    };

    const updated =
      body.action === 'activate'
        ? activateAiProvider(providerId, body.is_active !== false)
        : updateAiProvider(providerId, {
            label: body.label,
            provider: body.provider,
            model: body.model,
            base_url: body.base_url,
            api_key: body.api_key,
            is_active: body.is_active,
          });

    return NextResponse.json({
      provider: updated,
      bootstrap: getBootstrapData(),
    });
  } catch (err) {
    console.error('AI providers PUT error:', err);
    if (err instanceof AiProviderError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'خطا در ویرایش کلید API.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const providerId = Number(id);
    if (!Number.isInteger(providerId) || providerId <= 0) {
      return NextResponse.json({ error: 'شناسه کلید معتبر نیست.' }, { status: 400 });
    }

    deleteAiProvider(providerId);
    return NextResponse.json({
      bootstrap: getBootstrapData(),
    });
  } catch (err) {
    console.error('AI providers DELETE error:', err);
    if (err instanceof AiProviderError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'خطا در حذف کلید API.' }, { status: 500 });
  }
}
