'use client';

import { useState, useEffect } from 'react';
import { Globe, Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { getGeneralSettings } from '@/lib/client-general-settings';

export default function Header({ onMenuToggle, initialLogo }: { onMenuToggle?: () => void; initialLogo?: string | null }) {
  const t = useTranslations();
  const lang = useLocale();
  const pathname = usePathname();
  const [logo, setLogo] = useState<string | null>(initialLogo ?? null);

  useEffect(() => {
    if (initialLogo !== undefined) {
      if (initialLogo && initialLogo.startsWith('lib:')) {
        fetch(`/api/library/${initialLogo.slice(4)}`).then(r => r.ok && r.json()).then(d => setLogo(d?.url || '')).catch(() => setLogo(''));
      } else {
        setLogo(initialLogo);
      }
      return;
    }
    getGeneralSettings(lang).then(d => {
      const raw = d.data?.logo ?? null;
      if (raw && raw.startsWith('lib:')) {
        fetch(`/api/library/${raw.slice(4)}`).then(r => r.ok && r.json()).then(d => setLogo(d?.url || '')).catch(() => setLogo(''));
      } else {
        setLogo(raw);
      }
    }).catch(() => {});
  }, [lang, initialLogo]);

  const otherLocale = lang === 'en' ? 'fr' : 'en';
  const otherLocalePath =
    pathname === '/' || pathname === '/en' || pathname === '/fr'
      ? `/${otherLocale}`
      : pathname.startsWith('/en/')
        ? pathname.replace(/^\/en/, '/fr')
        : pathname.startsWith('/fr/')
          ? pathname.replace(/^\/fr/, '/en')
          : `/${otherLocale}`;

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-white/90 border-b border-slate-200/60">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <div className="flex items-center gap-2">
            <button
              onClick={onMenuToggle}
              className="md:hidden flex items-center justify-center w-10 h-10 rounded-xl hover:bg-slate-100 transition-colors min-h-[44px] min-w-[44px]"
              aria-label="Toggle menu"
            >
              <Menu className="w-5 h-5 text-[#191e3b]" />
            </button>
            <Link href={`/${lang}`} prefetch={false} className="flex items-center gap-2 group">
              {logo ? (
                <img src={logo} alt="Chalet Express" className="h-8 sm:h-9 w-auto" />
              ) : (
                <span className="text-xl font-bold text-[#191e3b] whitespace-nowrap">
                  Chalet <span className="text-[#0f51ec]">Express</span>
                </span>
              )}
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href={otherLocalePath}
              prefetch={false}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-slate-100 hover:bg-slate-200 transition-colors min-h-[44px]"
            >
              <Globe className="w-4 h-4 text-[#191e3b]" />
              <span className="text-sm font-semibold text-[#191e3b]">{t('langLabel')}</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
