import Link from 'next/link';
import type { ReactNode } from 'react';

/** Absolute http(s) URL that does not point to chaletexpress.com. */
export function isExternalUrl(url?: string): boolean {
  const clean = (url || '').trim();
  return /^https?:\/\//i.test(clean) && !clean.toLowerCase().includes('chaletexpress.com');
}

type SmartLinkProps = {
  href?: string;
  className?: string;
  children: ReactNode;
  target?: string;
  rel?: string;
  locale?: string;
};

/**
 * Rewrites a hardcoded /en/ or /fr/ prefix (or chaletexpress.com absolute
 * URL) to the current locale. DB links are often stored with a fixed
 * /en/ prefix — without this, FR visitors get bounced to EN pages.
 * External (affiliate) URLs are never touched.
 */
export function localizeHref(href: string, locale?: string): string {
  const clean = (href || '').trim();
  if (!clean || !locale) return clean;
  if (isExternalUrl(clean)) return clean;
  const abs = clean.match(/^https?:\/\/[^/]+(\/(en|fr)(\/.*)?)$/i);
  if (abs && clean.toLowerCase().includes('chaletexpress.com')) {
    return `/${locale}${abs[1].replace(/^\/(en|fr)/i, '')}`;
  }
  return clean.replace(/^\/(en|fr)(\/|$)/i, `/${locale}$2`);
}

/**
 * Internal links (relative or chaletexpress.com absolute) render as
 * next/link (prefetch, client-side navigation). External links render
 * as plain <a> opening in a new tab with affiliate/security rel tags.
 * No href renders a <div> (same as previous Wrapper pattern).
 */
export default function SmartLink({ href, className, children, target, rel, locale }: SmartLinkProps) {
  const localized = localizeHref(href || '', locale);
  if (!localized) return <div className={className}>{children}</div>;
  if (isExternalUrl(localized)) {
    // Affiliate/commercial outbounds must open in a new tab and be qualified
    // for Google (paid-link guidelines); callers can override via props.
    return (
      <a
        href={localized}
        className={className}
        target={target || '_blank'}
        rel={rel || 'sponsored nofollow noopener noreferrer'}
      >
        {children}
      </a>
    );
  }
  const internal = localized.toLowerCase().includes('chaletexpress.com')
    ? localized.replace(/^https?:\/\/[^/]+/i, '') || '/'
    : localized;
  return <Link href={internal} prefetch={false} className={className}>{children}</Link>;
}
