import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { libraryImages } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { requireAuth } from '@/lib/api-auth';
import { invalidateSettings } from '@/lib/cache';
import { put } from '@vercel/blob';
import { findBase64Fields, base64Error } from '@/lib/no-base64';

export async function GET() {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;
  const files = await db.select().from(libraryImages).orderBy(desc(libraryImages.createdAt));
  return NextResponse.json({ files });
}

export async function POST(request: Request) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;
  try {
    const formData = await request.formData();
    const stringFields: Record<string, string> = {};
    for (const [key, val] of formData.entries()) {
      if (typeof val === 'string') stringFields[key] = val;
    }
    const embedded = findBase64Fields(stringFields);
    if (embedded.length) return NextResponse.json(base64Error(embedded), { status: 400 });

    const file = formData.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });
    if (!file.type.startsWith('image/')) return NextResponse.json({ error: 'Images only' }, { status: 400 });
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: 'Max 5 MB' }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const blob = await put(file.name, Buffer.from(bytes), {
      access: 'public',
      addRandomSuffix: true,
      contentType: file.type,
      ...(process.env.VERCEL_BLOB_STORE_ID ? { storeId: process.env.VERCEL_BLOB_STORE_ID } : {}),
    });

    const [image] = await db.insert(libraryImages).values({
      name: file.name,
      url: blob.url,
      mimetype: file.type,
    }).returning();

    // Library URLs feed resolveLibRefs inside the cached settings blob.
    try { await invalidateSettings(); } catch {}
    revalidatePath('/', 'layout');
    return NextResponse.json({ image }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/library failed:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload error' },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const unauthorized = await requireAuth();
  if (unauthorized) return unauthorized;
  const { id } = await request.json();
  if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });
  await db.select().from(libraryImages).where(eq(libraryImages.id, Number(id))).limit(1);
  const [deleted] = await db.delete(libraryImages).where(eq(libraryImages.id, Number(id))).returning();
  if (!deleted) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try { await invalidateSettings(); } catch {}
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}