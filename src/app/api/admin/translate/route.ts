import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/api-auth';
import { translateTexts } from '@/lib/deepl';

export async function POST(request: Request) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    const { text, targetLang = 'FR', sourceLang, isHtml } = body;

    if (!text || (typeof text !== 'string' && !Array.isArray(text))) {
      return NextResponse.json(
        { error: 'Invalid or missing "text" field.' },
        { status: 400 },
      );
    }

    const isArray = Array.isArray(text);
    const textsToTranslate: string[] = isArray ? text : [text];

    if (textsToTranslate.length === 0 || (textsToTranslate.length === 1 && !String(textsToTranslate[0] ?? '').trim())) {
      return NextResponse.json({
        translated: text,
        translations: [],
        chars: 0,
      });
    }

    const detectedHtml = typeof isHtml === 'boolean'
      ? isHtml
      : textsToTranslate.some((t) => /<[a-z][\s\S]*>/i.test(String(t ?? '')));

    const res = await translateTexts({
      texts: textsToTranslate,
      targetLang: String(targetLang || 'FR').toUpperCase(),
      sourceLang: sourceLang ? String(sourceLang).toUpperCase() : undefined,
      isHtml: detectedHtml,
    });

    if (!res.ok) {
      const status = res.skipped === 'budget' ? 429 : 500;
      return NextResponse.json(
        { error: res.error || 'Translation failed', skipped: res.skipped },
        { status },
      );
    }

    return NextResponse.json({
      translated: isArray ? res.translations : (res.translations[0] ?? text),
      translations: res.translations.map((t) => ({ text: t })),
      chars: res.chars,
    });
  } catch (error: any) {
    console.error('Translation route error:', error);
    return NextResponse.json(
      { error: error?.message || 'Translation request failed' },
      { status: 500 },
    );
  }
}
