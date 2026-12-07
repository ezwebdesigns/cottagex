import { NextRequest, NextResponse } from 'next/server';
import { getCottageDetailById } from '@/lib/cottages';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  let decodedId = '';
  try {
    const { id } = await context.params;
    decodedId = decodeURIComponent(id || '').trim();
  } catch {
    return NextResponse.json({ error: 'Invalid cottage id' }, { status: 400 });
  }

  if (!decodedId || decodedId.length > 200) {
    return NextResponse.json({ error: 'Invalid cottage id' }, { status: 400 });
  }

  try {
    const detail = await getCottageDetailById(decodedId);
    if (!detail) {
      return NextResponse.json({ error: 'Cottage not found' }, { status: 404 });
    }

    return NextResponse.json(
      { detail },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
        },
      },
    );
  } catch (error) {
    console.error('[api/cottages/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to load cottage details' },
      { status: 500 },
    );
  }
}
