import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { articles } from '@/db/schema';
import { desc } from 'drizzle-orm';
import { requireAuth } from '@/lib/api-auth';
import { invalidateArticles } from '@/lib/cache';
import { upsertArticleFrTranslation } from '@/lib/deepl';

export async function GET() {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;
  const all = await db.select().from(articles).orderBy(desc(articles.createdAt));
  return NextResponse.json({ posts: all });
}

export async function POST(request: Request) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;
  try {
    const body = await request.json();
    const slug = body.slug || body.title?.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || `article-${Date.now()}`;
    const locale = body.locale === 'fr' ? 'fr' : 'en';
    const isPublished = body.isPublished ?? true;

    const [post] = await db.insert(articles).values({
      title: body.title,
      slug,
      type: body.type || body.articleType || 'standard',
      content: body.content || '',
      excerpt: body.excerpt,
      category: body.category,
      author: body.author || 'Mitch D. - Content Manager',
      featuredImage: body.featuredImage,
      imageAlt: body.imageAlt,
      seoTitle: body.seoTitle,
      metaDescription: body.metaDescription,
      seoKeywords: body.seoKeywords,
      locale,
      translationOf: body.translationOf ?? null,
      faq: body.faq || [],
      ctaTitle: body.ctaTitle,
      ctaButton: body.ctaButton,
      ctaLink: body.ctaLink,
      isPublished,
      publishedAt: isPublished ? (body.publishedAt ? new Date(body.publishedAt) : new Date()) : null,
    }).returning();

    try { await invalidateArticles(); } catch {}
    revalidatePath('/', 'layout');

    let translation: { ok: boolean; chars?: number; skipped?: string; error?: string } | undefined;
    if (post.locale === 'en' && post.isPublished && body.autoTranslate !== false) {
      try {
        const tr = await upsertArticleFrTranslation(post, { publish: true });
        translation = { ok: tr.ok, chars: tr.chars, skipped: tr.skipped, error: tr.error };
      } catch (e: any) {
        console.error('Auto-translate on article POST failed:', e);
        translation = { ok: false, error: e?.message || 'Auto-translation failed' };
      }
    }

    return NextResponse.json({ post, translation }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/articles', error);
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
