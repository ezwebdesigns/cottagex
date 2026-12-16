'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

type FAQItem = {
  question: string;
  answer: string;
};

type FAQAccordionProps = {
  items: FAQItem[];
  locale?: string;
};

export default function FAQAccordion({ items, locale }: FAQAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (!items || items.length === 0) return null;

  return (
    <div className="mb-12">
      <h2 className="text-2xl md:text-3xl font-bold text-[#191e3b] mb-6">{locale === 'fr' ? 'Foire aux questions' : 'Frequently Asked Questions'}</h2>
      <div className="space-y-3">
        {items.map((item, i) => {
          const isOpen = openIndex === i;
          return (
            <div key={i} className="border border-[#0f51ec]/90 rounded-2xl overflow-hidden bg-white shadow-xs">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : i)}
                className="w-full flex items-center justify-between px-6 py-4 text-left bg-[#0f51ec] hover:bg-[#0d44c9] text-white transition-colors cursor-pointer"
              >
                <span className="font-semibold text-white text-sm md:text-base pr-4">{item.question}</span>
                <ChevronDown size={18} className={`text-white shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="px-6 py-4 bg-[#f8fbff] text-[#191e3b]/85 text-sm leading-relaxed border-t border-blue-100">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
