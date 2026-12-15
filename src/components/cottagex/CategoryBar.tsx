'use client';

import { ArrowRight } from 'lucide-react';
import SmartLink from '@/components/cottagex/SmartLink';

type CategoryBarProps = {
  ctaTitle?: string;
  ctaDescription?: string;
  ctaButtonText?: string;
  ctaButtonLink?: string;
  centered?: boolean;
  hideButton?: boolean;
};

export default function CategoryBar({
  ctaTitle,
  ctaDescription,
  ctaButtonText,
  ctaButtonLink,
  centered = false,
  hideButton = false,
}: CategoryBarProps) {
  const showButton = !hideButton && Boolean(ctaButtonText && ctaButtonLink);
  if (!ctaTitle && !ctaDescription && !showButton) return null;

  return (
    <section className="bg-[#0f51ec] py-10 px-4 sm:px-6 lg:px-8">
      <div
        className={
          centered
            ? 'max-w-4xl mx-auto text-center'
            : 'max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-6'
        }
      >
        <div className={centered ? 'text-center' : 'text-center lg:text-left'}>
          {ctaTitle && (
            <h2
              className="text-2xl sm:text-3xl font-bold text-white"
              style={{ fontFamily: 'var(--font-radio-canada), sans-serif' }}
            >
              {ctaTitle}
            </h2>
          )}
          {ctaDescription && (
            <p className={`text-blue-100 mt-2 ${centered ? 'max-w-2xl mx-auto' : 'max-w-xl'}`}>
              {ctaDescription}
            </p>
          )}
        </div>
        {showButton && ctaButtonLink && (
          <SmartLink
            href={ctaButtonLink}
            className="inline-flex items-center gap-2 bg-white text-[#0f51ec] px-6 py-3 rounded-full font-semibold hover:bg-blue-50 transition-colors shrink-0"
          >
            {ctaButtonText}
            <ArrowRight size={18} />
          </SmartLink>
        )}
      </div>
    </section>
  );
}
