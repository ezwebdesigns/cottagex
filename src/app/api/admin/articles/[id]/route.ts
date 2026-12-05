import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { articles } from '@/db/schema';
import { and, eq, or } from 'drizzle-orm';
import { requireAuth } from '@/lib/api-auth';
import { invalidateArticles } from '@/lib/cache';
import { upsertArticleFrTranslation } from '@/lib/deepl';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;
  const { id } = await params;
  const [post] = await db.select().from(articles).where(eq(articles.id, Number(id))).limit(1);
  if (!post) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ post });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;
  const { id } = await params;
  const body = await request.json();
  const { autoTranslate, retranslateFr, id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...updateFields } = body;

  const [post] = await db.update(articles)
    .set({ ...updateFields, updatedAt: new Date() })
    .where(eq(articles.id, Number(id)))
    .returning();
  if (!post) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  try { await invalidateArticles(); } catch {}
  revalidatePath('/', 'layout');

  let translation: { ok: boolean; chars?: number; skipped?: string; error?: string } | undefined;
  if (post.locale === 'en' && post.isPublished && autoTranslate !== false) {
    try {
      const [existingFr] = await db
        .select({ id: articles.id })
        .from(articles)
        .where(
          and(
            eq(articles.locale, 'fr'),
            or(eq(articles.translationOf, post.id), eq(articles.slug, post.slug)),
          ),
        )
        .limit(1);

      if (!existingFr || retranslateFr === true) {
        const tr = await upsertArticleFrTranslation(post, { publish: true });
        translation = { ok: tr.ok, chars: tr.chars, skipped: tr.skipped, error: tr.error };
      }
    } catch (e: any) {
      console.error('Auto-translate on article PATCH failed:', e);
      translation = { ok: false, error: e?.message || 'Auto-translation failed' };
    }
  }

  return NextResponse.json({ post, translation });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;
  const { id } = await params;
  const [deleted] = await db.delete(articles).where(eq(articles.id, Number(id))).returning();
  if (!deleted) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try { await invalidateArticles(); } catch {}
  revalidatePath('/', 'layout');
  return NextResponse.json({ success: true });
}
