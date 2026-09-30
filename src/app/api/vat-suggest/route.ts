import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { apiT } from '@/lib/apiLocale'

export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { description } = await req.json();
    if (!description || typeof description !== 'string') {
      return NextResponse.json({ vat_rate: 21, reason: t('vatDefault') });
    }

    const text = description.toLowerCase().trim();

    if (/\b(kniha|knihy|ebook|e-kniha|monografie|učebnice)\b/.test(text)) {
      return NextResponse.json({
        vat_rate: 0,
        reason: t('vatBooks'),
        confidence: 'high',
      });
    }

    if (/\b(ubytování|hotel|penzion|oběd|večeře|stravování|potraviny|léky|zdravotní|voda|vodné|stočné|jízdné|doprava osob)\b/.test(text)) {
      return NextResponse.json({
        vat_rate: 12,
        reason: t('vatReduced'),
        confidence: 'high',
      });
    }

    return NextResponse.json({
      vat_rate: 21,
      reason: t('vatStandard'),
      confidence: 'medium',
    });
  } catch {
    return NextResponse.json({ vat_rate: 21, reason: t('vatError') });
  }
}
