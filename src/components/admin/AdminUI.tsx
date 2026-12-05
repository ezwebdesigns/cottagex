'use client';

import type { ReactNode } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';

export const ADMIN_INPUT_CLASS =
  'w-full rounded-2xl border border-slate-200/80 bg-[#f8faff] focus:bg-white px-4 py-2.5 text-sm text-[#191e3b] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f51ec]/25 focus:border-[#0f51ec] transition';

export const ADMIN_TEXTAREA_CLASS = `${ADMIN_INPUT_CLASS} resize-y`;

export const ADMIN_SELECT_CLASS = ADMIN_INPUT_CLASS;

export const ADMIN_PILL_INPUT_CLASS =
  'w-full rounded-full border border-slate-200/80 bg-white px-4 py-2 text-xs font-medium text-[#191e3b] placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#0f51ec]/25 focus:border-[#0f51ec] transition';

export const ADMIN_PILL_SELECT_CLASS =
  'rounded-full border border-slate-200/80 bg-white px-3.5 py-2 text-xs font-medium text-[#191e3b] shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#0f51ec]/25 focus:border-[#0f51ec] transition';

export const ADMIN_LABEL_CLASS = 'block text-xs font-medium text-slate-500 mb-1.5';

export const ADMIN_BTN_PRIMARY =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0f51ec] hover:bg-[#003cba] text-white px-4 py-2 text-xs font-semibold shadow-sm transition disabled:opacity-50 cursor-pointer';

export const ADMIN_BTN_SECONDARY =
  'inline-flex items-center justify-center gap-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200/90 text-[#191e3b] px-4 py-2 text-xs font-semibold shadow-2xs transition disabled:opacity-50 cursor-pointer';

export const ADMIN_BTN_ICON =
  'w-8 h-8 rounded-full inline-flex items-center justify-center text-slate-500 hover:bg-[#eef4ff] hover:text-[#0f51ec] transition disabled:opacity-50 cursor-pointer';

export const ADMIN_BTN_ICON_DANGER =
  'w-8 h-8 rounded-full inline-flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-600 transition disabled:opacity-50 cursor-pointer';

export const ADMIN_SUBCARD_CLASS = 'rounded-[18px] bg-[#f7f9ff] border border-slate-100/90 p-4';

type BadgeTone = 'green' | 'blue' | 'purple' | 'amber' | 'red' | 'slate' | 'cyan';

const BADGE_TONES: Record<BadgeTone, string> = {
  green: 'bg-[#E6F4EA] text-[#1a7a2e]',
  blue: 'bg-[#e8eeff] text-[#003cba]',
  purple: 'bg-purple-50 text-purple-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-[#FDECEA] text-[#a33]',
  slate: 'bg-slate-100 text-slate-600',
  cyan: 'bg-[#e6f7ff] text-[#005161]',
};

export function AdminBadge({
  children,
  tone = 'slate',
  className = '',
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${BADGE_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function AdminPageHeader({
  title,
  description,
  backHref,
  backLabel = 'Back',
  badge,
  actions,
  children,
}: {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="bg-white/90 backdrop-blur-md rounded-[24px] p-5 md:p-6 shadow-sm border border-white">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          {backHref && (
            <a
              href={backHref}
              title={backLabel}
              aria-label={backLabel}
              className="mt-0.5 w-8 h-8 rounded-full bg-[#f7f9ff] hover:bg-[#eef4ff] border border-slate-200/80 flex items-center justify-center text-[#191e3b] hover:text-[#0f51ec] transition flex-shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </a>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-[22px] font-semibold tracking-tight text-[#191e3b]">{title}</h1>
              {badge}
            </div>
            {description && <p className="text-xs text-slate-400 mt-1">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children && <div className="mt-4 pt-4 border-t border-slate-100/90">{children}</div>}
    </section>
  );
}

export function AdminCard({
  title,
  subtitle,
  actions,
  children,
  noPadding = false,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  noPadding?: boolean;
  className?: string;
}) {
  return (
    <section
      className={`bg-white/90 backdrop-blur-md rounded-[24px] shadow-sm border border-white ${
        noPadding ? 'overflow-hidden' : 'p-5 md:p-6'
      } ${className}`}
    >
      {(title || subtitle || actions) && (
        <div
          className={`flex flex-wrap items-start justify-between gap-3 ${
            noPadding ? 'px-5 md:px-6 pt-5 md:pt-6 pb-4' : 'mb-4'
          }`}
        >
          <div>
            {title && <h2 className="text-[15px] font-semibold text-[#191e3b]">{title}</h2>}
            {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function AdminAccordion({
  id,
  title,
  subtitle,
  isOpen,
  onToggle,
  children,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      className="rounded-[24px] bg-white/90 backdrop-blur-md border border-white shadow-sm overflow-hidden"
    >
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-3 px-5 md:px-6 py-4 hover:bg-[#f8faff]/70 transition-colors text-left cursor-pointer"
      >
        <div>
          <h3 className="text-[15px] font-semibold text-[#191e3b]">{title}</h3>
          {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        <span className="w-8 h-8 rounded-full bg-[#f7f9ff] flex items-center justify-center text-slate-400 flex-shrink-0">
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>
      {isOpen && <div className="px-5 md:px-6 pb-6 pt-1 space-y-4 border-t border-slate-100/80">{children}</div>}
    </div>
  );
}

export function AdminEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="py-14 px-6 text-center">
      <div className="w-14 h-14 rounded-2xl bg-[#f3f2ff] text-[#003cba] flex items-center justify-center mx-auto mb-3.5">
        {icon}
      </div>
      <p className="text-sm font-semibold text-[#191e3b]">{title}</p>
      {description && <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function AdminLoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="bg-white/90 backdrop-blur-md rounded-[24px] p-10 text-center text-xs text-slate-400 border border-white shadow-sm">
      {label}
    </div>
  );
}
