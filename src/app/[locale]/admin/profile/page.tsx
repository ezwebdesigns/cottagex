'use client';

import { useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { User, Shield, Mail, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import {
  ADMIN_SUBCARD_CLASS,
  AdminBadge,
  AdminCard,
  AdminPageHeader,
} from '@/components/admin/AdminUI';

export default function ProfilePage() {
  const { data: session } = useSession();
  const params = useParams();
  const locale = (params?.locale as string) || 'en';

  const name = session?.user?.name || 'Admin';
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'CX';

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Profile"
        description="Your administrator account details"
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-4">
        <AdminCard>
          <div className="flex items-center gap-4 mb-6 pb-5 border-b border-slate-100">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#003cba] to-[#006b7f] flex items-center justify-center text-white text-lg font-semibold shadow-sm border-2 border-white flex-shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[18px] font-semibold text-[#191e3b]">{name}</h2>
                <AdminBadge tone="blue">Administrator</AdminBadge>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{session?.user?.email || 'Chalet Express Admin'}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className={ADMIN_SUBCARD_CLASS}>
              <div className="flex items-center gap-2 text-slate-400 mb-1.5">
                <User className="w-4 h-4 text-[#003cba]" />
                <span className="text-[11px] uppercase tracking-wider font-semibold">Username</span>
              </div>
              <p className="text-sm font-medium text-[#191e3b] truncate">{session?.user?.name || '—'}</p>
            </div>

            <div className={ADMIN_SUBCARD_CLASS}>
              <div className="flex items-center gap-2 text-slate-400 mb-1.5">
                <Mail className="w-4 h-4 text-[#003cba]" />
                <span className="text-[11px] uppercase tracking-wider font-semibold">Email</span>
              </div>
              <p className="text-sm font-medium text-[#191e3b] truncate">{session?.user?.email || '—'}</p>
            </div>

            <div className={ADMIN_SUBCARD_CLASS}>
              <div className="flex items-center gap-2 text-slate-400 mb-1.5">
                <Shield className="w-4 h-4 text-[#003cba]" />
                <span className="text-[11px] uppercase tracking-wider font-semibold">Role</span>
              </div>
              <p className="text-sm font-medium text-[#191e3b]">Administrator</p>
            </div>
          </div>
        </AdminCard>

        <section className="bg-[#191e3b] rounded-[24px] p-5 md:p-6 shadow-sm flex flex-col justify-between text-white">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold text-white">Account Access</h2>
                <p className="text-[11px] text-white/55 mt-0.5">Session &amp; workspace permissions</p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Active
              </span>
            </div>

            <div className="mt-6 space-y-3 text-xs text-white/75">
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span>Privilege level</span>
                <span className="font-semibold text-white">Full Admin</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span>Active locale</span>
                <span className="font-semibold text-white">{locale.toUpperCase()}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
            <a
              href={`/${locale}/admin/dashboard`}
              className="text-white/70 hover:text-white transition-colors"
            >
              &larr; Dashboard
            </a>
            <a
              href={`/${locale}/admin/settings`}
              className="inline-flex items-center gap-1 text-[#77e1fb] hover:text-white font-medium transition-colors"
            >
              Settings <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
