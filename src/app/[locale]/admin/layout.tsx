'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname, useParams } from 'next/navigation';
import { SessionProvider, signOut, useSession } from 'next-auth/react';
import AuthGuard from '@/components/cottagex/AuthGuard';
import {
  LayoutDashboard, FileText, BookOpen, Image as ImageIcon, Mail,
  Settings as SettingsIcon, Building2, MapPin, User, ExternalLink,
  ChevronLeft, ChevronRight, Menu, LogOut, Mountain, Search,
  RefreshCw, CheckCircle2, XCircle, X
} from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [favicon, setFavicon] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const params = useParams();
  const locale = (params?.locale as string) || 'en';

  useEffect(() => {
    fetch('/api/admin/settings?section=general').then(r => r.json()).then(d => {
      const raw = d.data?.favicon ?? null;
      if (raw && raw.startsWith('lib:')) {
        fetch(`/api/library/${raw.slice(4)}`).then(r => r.ok && r.json()).then(d => { setFavicon(d?.url || ''); setLoading(false); }).catch(() => { setFavicon(''); setLoading(false); });
      } else {
        setFavicon(raw);
        setLoading(false);
      }
    }).catch(() => setLoading(false));
  }, []);

  return (
    <SessionProvider>
      <AuthGuard>
        <AdminShell
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
          pathname={pathname}
          locale={locale}
          favicon={favicon}
          loading={loading}
        >
          {children}
        </AdminShell>
      </AuthGuard>
    </SessionProvider>
  );
}

function getUserInitials(name?: string | null, email?: string | null): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
    if (parts.length > 0) return parts.map(p => p[0].toUpperCase()).join('');
  }
  if (email && email.trim()) {
    const local = email.trim().split('@')[0];
    if (local) return local.slice(0, 2).toUpperCase();
  }
  return 'CX';
}

function AdminShell({
  children, collapsed, setCollapsed, mobileOpen, setMobileOpen, pathname, locale, favicon, loading,
}: {
  children: React.ReactNode;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
  pathname: string;
  locale: string;
  favicon: string | null;
  loading: boolean;
}) {
  const { data: session } = useSession();

  const primaryItems = [
    { label: 'Dashboard', href: `/${locale}/admin/dashboard`, icon: LayoutDashboard },
  ];

  const contentItems = [
    { label: 'Pages', href: `/${locale}/admin/pages`, icon: FileText },
    { label: 'Articles', href: `/${locale}/admin/articles`, icon: BookOpen },
    { label: 'Library', href: `/${locale}/admin/library`, icon: ImageIcon },
    { label: 'Messages', href: `/${locale}/admin/messages`, icon: Mail },
    { label: 'Search', href: `/${locale}/admin/search`, icon: Search },
    { label: 'Cottages', href: `/${locale}/admin/cottages`, icon: Building2 },
    { label: 'Destinations', href: `/${locale}/admin/destinations`, icon: MapPin },
  ];

  const bottomItems = [
    { label: 'Settings', href: `/${locale}/admin/settings`, icon: SettingsIcon },
    { label: 'Profile', href: `/${locale}/admin/profile`, icon: User },
  ];

  const allNavItems = [...primaryItems, ...contentItems, ...bottomItems];

  // Hooks déclarés avant tout retour anticipé (ordre stable entre rendus).
  const [cacheToast, setCacheToast] = useState<{ ok: boolean; msg: string } | null>(null);
  const toastTimer = useRef<number | null>(null);

  if (pathname.endsWith('/admin/login')) {
    return <div className="admin-theme min-h-screen bg-[#EDF7FC]">{children}</div>;
  }

  async function handleClearCache() {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    try {
      const res = await fetch('/api/admin/cache/clear', { method: 'POST' });
      setCacheToast(res.ok ? { ok: true, msg: 'Cache cleared' } : { ok: false, msg: 'Failed to clear cache' });
    } catch {
      setCacheToast({ ok: false, msg: 'Failed to clear cache' });
    }
    toastTimer.current = window.setTimeout(() => setCacheToast(null), 3500);
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');
  const currentSection = allNavItems.find(item => isActive(item.href))?.label || 'Admin';
  const otherLocale = locale === 'fr' ? 'en' : 'fr';
  const switchHref = pathname.replace(/^\/(en|fr)/, `/${otherLocale}`);
  const initials = getUserInitials(session?.user?.name, session?.user?.email);

  const renderBrandEmblem = () => (
    loading ? (
      <div className="w-10 h-10 rounded-full bg-slate-100 animate-pulse flex-shrink-0" />
    ) : favicon ? (
      <img src={favicon} alt="Chaletx" className="w-10 h-10 rounded-full flex-shrink-0 object-cover border border-slate-100 shadow-sm" />
    ) : (
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0f51ec] to-[#006b7f] flex items-center justify-center flex-shrink-0 shadow-sm">
        <Mountain className="w-4 h-4 text-white" strokeWidth={2.5} />
      </div>
    )
  );

  const renderDesktopLink = (item: { label: string; href: string; icon: React.ElementType }) => {
    const active = isActive(item.href);
    const Icon = item.icon;
    return (
      <a
        key={item.href}
        href={item.href}
        title={collapsed ? item.label : undefined}
        aria-current={active ? 'page' : undefined}
        className={`flex items-center transition-all duration-200 rounded-full text-sm font-medium ${
          collapsed ? 'w-10 h-10 justify-center mx-auto' : 'w-full gap-3 px-3 py-2.5'
        } ${
          active
            ? 'bg-[#003cba] text-white shadow-sm shadow-[#003cba]/25'
            : 'text-slate-400 hover:bg-slate-100/80 hover:text-[#191e3b]'
        }`}
      >
        <Icon className="w-4 h-4 flex-shrink-0" />
        {!collapsed && <span className="whitespace-nowrap truncate">{item.label}</span>}
      </a>
    );
  };

  return (
    <div className="admin-theme min-h-screen bg-[#EDF7FC] bg-[radial-gradient(ellipse_at_top_left,_#dceeff_0%,_#EDF7FC_48%,_#e8ecff_100%)] text-[#191e3b] p-2.5 sm:p-4 md:p-5">
      {mobileOpen && (
        <>
          <div className="fixed inset-0 bg-[#191e3b]/25 backdrop-blur-xs z-40 md:hidden" onClick={() => setMobileOpen(false)} />
          <aside className="fixed inset-y-3 left-3 w-64 bg-white/95 backdrop-blur-xl rounded-[28px] border border-white shadow-2xl z-50 flex flex-col p-3 md:hidden">
            <div className="flex items-center gap-2.5 px-2 pb-3 border-b border-slate-100">
              {renderBrandEmblem()}
              <span className="text-lg font-bold text-[#191e3b]">
                Chalet<span className="text-[#0f51ec]">x</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="ml-auto w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto py-3 space-y-1">
              {primaryItems.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-full text-sm font-medium transition ${
                      active ? 'bg-[#003cba] text-white shadow-sm shadow-[#003cba]/25' : 'text-slate-500 hover:bg-slate-100/80 hover:text-[#191e3b]'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{item.label}</span>
                  </a>
                );
              })}
              <div className="h-px bg-slate-100 my-2" />
              {contentItems.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-full text-sm font-medium transition ${
                      active ? 'bg-[#003cba] text-white shadow-sm shadow-[#003cba]/25' : 'text-slate-500 hover:bg-slate-100/80 hover:text-[#191e3b]'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{item.label}</span>
                  </a>
                );
              })}
              <div className="h-px bg-slate-100 my-2" />
              {bottomItems.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-full text-sm font-medium transition ${
                      active ? 'bg-[#003cba] text-white shadow-sm shadow-[#003cba]/25' : 'text-slate-500 hover:bg-slate-100/80 hover:text-[#191e3b]'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-slate-100 space-y-1">
              <a
                href={`/${locale}`}
                target="_blank"
                className="flex items-center gap-3 px-3 py-2.5 rounded-full text-sm font-medium text-slate-500 hover:bg-slate-100/80 hover:text-[#191e3b] transition"
              >
                <ExternalLink className="w-4 h-4 flex-shrink-0" />
                <span>Visit Website</span>
              </a>
              <button
                type="button"
                onClick={() => { setMobileOpen(false); handleClearCache(); }}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-full text-sm font-medium text-slate-500 hover:bg-orange-50 hover:text-orange-600 transition"
              >
                <RefreshCw className="w-4 h-4 flex-shrink-0" />
                <span>Clear Cache</span>
              </button>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: `/${locale}/admin/login` })}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-full text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 transition"
              >
                <LogOut className="w-4 h-4 flex-shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </>
      )}

      <div className="w-full min-h-[calc(100vh-1.25rem)] sm:min-h-[calc(100vh-2rem)] md:min-h-[calc(100vh-2.5rem)] bg-white/70 backdrop-blur-xl rounded-[28px] md:rounded-[32px] border border-white/80 shadow-[0_20px_60px_rgba(15,81,236,0.08)] p-3 md:p-4 flex gap-3 md:gap-4">
        {/* Desktop Floating Pill Sidebar */}
        <aside
          className={`hidden md:flex flex-col flex-shrink-0 h-fit sticky top-4 bg-white/95 backdrop-blur border border-white/80 shadow-sm transition-all duration-300 ${
            collapsed
              ? 'w-[64px] rounded-full py-2.5 px-2 items-center gap-1'
              : 'w-56 rounded-[28px] py-3 px-2.5 items-stretch gap-0.5'
          }`}
        >
          {/* Logo & Toggle */}
          <div className={`flex items-center ${collapsed ? 'flex-col gap-1.5' : 'gap-2.5 px-1.5 pb-1'}`}>
            <a href={`/${locale}/admin/dashboard`} className="flex items-center gap-2.5 min-w-0">
              {renderBrandEmblem()}
              {!collapsed && (
                <span className="text-lg font-bold text-[#191e3b] whitespace-nowrap">
                  Chalet<span className="text-[#0f51ec]">x</span>
                </span>
              )}
            </a>
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`${collapsed ? 'w-7 h-7' : 'ml-auto w-7 h-7'} rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-[#191e3b] transition`}
            >
              {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="w-full h-px bg-slate-100 my-1" />
          {primaryItems.map(renderDesktopLink)}
          <div className="w-full h-px bg-slate-100 my-1" />
          <div className="flex flex-col gap-0.5 w-full">
            {contentItems.map(renderDesktopLink)}
          </div>
          <div className="w-full h-px bg-slate-100 my-1" />
          <div className="flex flex-col gap-0.5 w-full">
            {bottomItems.map(renderDesktopLink)}
            <a
              href={`/${locale}`}
              target="_blank"
              title={collapsed ? 'Visit Website' : undefined}
              className={`flex items-center transition-all duration-200 rounded-full text-sm font-medium text-slate-400 hover:bg-slate-100/80 hover:text-[#191e3b] ${
                collapsed ? 'w-10 h-10 justify-center mx-auto' : 'w-full gap-3 px-3 py-2.5'
              }`}
            >
              <ExternalLink className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span className="whitespace-nowrap">Visit Website</span>}
            </a>
            <button
              type="button"
              onClick={handleClearCache}
              title={collapsed ? 'Clear Cache' : undefined}
              className={`flex items-center transition-all duration-200 rounded-full text-sm font-medium text-slate-400 hover:bg-orange-50 hover:text-orange-600 ${
                collapsed ? 'w-10 h-10 justify-center mx-auto' : 'w-full gap-3 px-3 py-2.5'
              }`}
            >
              <RefreshCw className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span className="whitespace-nowrap">Clear Cache</span>}
            </button>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: `/${locale}/admin/login` })}
              title={collapsed ? 'Logout' : undefined}
              className={`flex items-center transition-all duration-200 rounded-full text-sm font-medium text-slate-400 hover:bg-red-50 hover:text-red-600 ${
                collapsed ? 'w-10 h-10 justify-center mx-auto' : 'w-full gap-3 px-3 py-2.5'
              }`}
            >
              <LogOut className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span className="whitespace-nowrap">Logout</span>}
            </button>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Floating Pill Topbar */}
          <header className="flex flex-wrap items-center gap-2.5 mb-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="md:hidden w-9 h-9 rounded-full bg-white/95 border border-white shadow-sm flex items-center justify-center text-[#191e3b]"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 bg-white/95 rounded-full pl-2 pr-4 py-1.5 shadow-sm border border-white">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0f51ec] to-[#006b7f] flex items-center justify-center text-white">
                <Mountain className="w-3.5 h-3.5" strokeWidth={2.5} />
              </div>
              <span className="text-xs text-slate-400 font-medium">Chaletx Admin</span>
              <span className="text-slate-300 text-xs">›</span>
              <span className="text-xs font-semibold text-[#191e3b]">{currentSection}</span>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearCache}
                className="rounded-full bg-white/95 border border-white shadow-sm px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0f51ec] hover:bg-white flex items-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear Cache</span>
              </button>
              <a
                href={`/${locale}`}
                target="_blank"
                className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-white shadow-sm px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0f51ec] hover:bg-white transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Visit Site</span>
              </a>
              {/* Editing-locale badge + switcher: /en/admin edits EN rows, /fr/admin edits FR rows */}
              <div
                title={
                  locale === 'fr'
                    ? 'Vous éditez la version FR — visible sur /fr/… Pensez à reporter sur EN si besoin (pas de synchro auto).'
                    : 'You are editing the EN version — visible on /en/… Remember to mirror on FR if needed (no auto-sync).'
                }
                className="flex items-center rounded-full bg-white/95 border border-white shadow-sm p-0.5 text-[11px] font-semibold cursor-help"
              >
                {(['en', 'fr'] as const).map((l) => (
                  <a
                    key={l}
                    href={l === locale ? pathname : switchHref}
                    aria-current={l === locale ? 'page' : undefined}
                    className={`px-2.5 py-1 rounded-full transition-colors ${
                      l === locale ? 'bg-[#003cba] text-white' : 'text-slate-500 hover:text-[#191e3b]'
                    }`}
                  >
                    {l.toUpperCase()}
                  </a>
                ))}
              </div>
              <a
                href={`/${locale}/admin/profile`}
                title={session?.user?.name || session?.user?.email || 'Profile'}
                aria-label="Profile"
                className="w-9 h-9 rounded-full bg-gradient-to-br from-[#003cba] to-[#006b7f] flex items-center justify-center text-white text-xs font-semibold shadow-sm border-2 border-white hover:scale-105 transition-transform"
              >
                {initials}
              </a>
            </div>
          </header>

          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>

      {cacheToast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 pl-3 pr-4 py-3 rounded-2xl bg-white/95 backdrop-blur-md shadow-lg border text-sm font-medium ${
            cacheToast.ok ? 'border-emerald-200 text-emerald-800' : 'border-red-200 text-red-800'
          }`}
        >
          {cacheToast.ok
            ? <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
            : <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />}
          {cacheToast.msg}
        </div>
      )}
    </div>
  );
}
