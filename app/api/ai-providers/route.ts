import { NextRequest, NextResponse } from 'next/server';
import {
  AiProviderError,
  createAiProvider,
  listPublicAiProviders,
} from '@/server/ai-providers';
import { getBootstrapData } from '@/server/queries';

export async function GET() {
  try {
    return NextResponse.json({ aiProviders: listPublicAiProviders() });
  } catch (err) {
    console.error('AI providers GET error:', err);
    return NextResponse.json({ error: 'خطا در دریافت لیست کلیدهای API.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      label?: string;
      provider?: string;
      model?: string;
      base_url?: string;
      api_key?: string;
      is_active?: boolean;
    };

    const created = createAiProvider({
      label: body.label,
      provider: body.provider ?? '',
      model: body.model,
      base_url: body.base_url,
      api_key: body.api_key ?? '',
      is_active: body.is_active,
    });

    return NextResponse.json(
      {
        provider: created,
        bootstrap: getBootstrapData(),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('AI providers POST error:', err);
    if (err instanceof AiProviderError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: 'خطا در ذخیره کلید API.' }, { status: 500 });
  }
}
