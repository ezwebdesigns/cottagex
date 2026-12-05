import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { articles } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '@/lib/api-auth';
import { upsertArticleFrTranslation } from '@/lib/deepl';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const [enArticle] = await db.select().from(articles).where(eq(articles.id, Number(id))).limit(1);
  if (!enArticle) {
    return NextResponse.json({ error: 'Article not found' }, { status: 404 });
  }
  if (enArticle.locale === 'fr') {
    return NextResponse.json({ error: 'Article is already in FR' }, { status: 400 });
  }

  let publish = false;
  try {
    const body = await request.json();
    if (typeof body?.publish === 'boolean') publish = body.publish;
  } catch {}

  const res = await upsertArticleFrTranslation(enArticle, { publish });
  if (!res.ok || !res.post) {
    const status = res.skipped === 'budget' ? 429 : 500;
    return NextResponse.json(
      { error: res.error || 'Failed to translate article', skipped: res.skipped },
      { status },
    );
  }

  return NextResponse.json({ post: res.post, chars: res.chars });
}
