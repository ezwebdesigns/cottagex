import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { pages } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '@/lib/api-auth';
import { upsertPageFrTranslation } from '@/lib/deepl';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const [enPage] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  if (!enPage) {
    return NextResponse.json({ error: 'Page not found' }, { status: 404 });
  }
  if (enPage.locale === 'fr') {
    return NextResponse.json({ error: 'Page is already in FR' }, { status: 400 });
  }

  let publish = false;
  try {
    const body = await request.json();
    if (typeof body?.publish === 'boolean') publish = body.publish;
  } catch {}

  const res = await upsertPageFrTranslation(enPage, { publish });
  if (!res.ok || !res.page) {
    const status = res.skipped === 'budget' ? 429 : 500;
    return NextResponse.json(
      { error: res.error || 'Failed to translate page', skipped: res.skipped },
      { status },
    );
  }

  return NextResponse.json({ page: res.page, chars: res.chars });
}
