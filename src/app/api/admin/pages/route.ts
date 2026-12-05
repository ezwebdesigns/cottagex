import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { pages } from '@/db/schema';
import { desc } from 'drizzle-orm';
import { requireAuth } from '@/lib/api-auth';
import { invalidatePages } from '@/lib/cache';

export async function GET() {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;
  const all = await db.select().from(pages).orderBy(desc(pages.createdAt));
  return NextResponse.json({ pages: all });
}

export async function POST(request: Request) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;
  try {
    const body = await request.json();
    const slug = body.slug || body.title?.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || `page-${Date.now()}`;
    const locale = body.locale === 'fr' ? 'fr' : 'en';
    const isPublished = body.isPublished ?? true;
    const [page] = await db.insert(pages).values({
      title: body.title,
      slug,
      template: body.template || 'standard',
      content: body.content || '',
      seoTitle: body.seoTitle,
      metaDescription: body.metaDescription,
      featuredImage: body.featuredImage,
      faq: body.faq || [],
      ctaTitle: body.ctaTitle,
      ctaButton: body.ctaButton,
      ctaLink: body.ctaLink,
      ctaDescription: body.ctaDescription,
      exploreTitle: body.exploreTitle,
      exploreSubtitle: body.exploreSubtitle,
      exploreDescription: body.exploreDescription,
      exploreItems: body.exploreItems || [],
      locationData: body.locationData || {},
      locale,
      translationOf: body.translationOf ?? null,
      isPublished,
      publishedAt: isPublished ? (body.publishedAt ? new Date(body.publishedAt) : new Date()) : null,
    }).returning();
    try { await invalidatePages(); } catch {}
    revalidatePath('/', 'layout');
    return NextResponse.json({ page }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/pages', error);
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
