'use client';

import { useEffect, useState } from 'react';
import { Trash2, CheckCheck, Mail } from 'lucide-react';
import {
  ADMIN_BTN_ICON_DANGER,
  ADMIN_SUBCARD_CLASS,
  AdminBadge,
  AdminCard,
  AdminEmptyState,
  AdminLoadingState,
  AdminPageHeader,
} from '@/components/admin/AdminUI';

type Message = {
  id: number;
  name: string;
  email: string;
  text: string;
  read: boolean;
  createdAt: string;
};

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchMessages() {
    try {
      const res = await fetch('/api/admin/messages');
      const data = await res.json();
      setMessages(data.messages || []);
    } catch {
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Différé d'un microtask : les mises à jour d'état ont lieu après le rendu.
    void Promise.resolve().then(fetchMessages);
  }, []);

  async function markRead(id: number) {
    await fetch('/api/admin/messages', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    fetchMessages();
  }

  async function deleteMessage(id: number) {
    if (!confirm('Delete this message?')) return;
    await fetch('/api/admin/messages', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    fetchMessages();
  }

  const unreadCount = messages.filter(m => !m.read).length;

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Messages"
        description="Contact form inquiries from visitors"
        badge={
          <div className="flex items-center gap-1.5">
            <AdminBadge tone="blue">{messages.length} total</AdminBadge>
            {unreadCount > 0 && <AdminBadge tone="amber">{unreadCount} unread</AdminBadge>}
          </div>
        }
      />

      {loading ? (
        <AdminLoadingState label="Loading messages..." />
      ) : (
        <AdminCard title="Moderator Inbox" subtitle="Recent inquiries sent from the contact form">
          {messages.length === 0 ? (
            <AdminEmptyState
              icon={<Mail className="w-6 h-6" />}
              title="All caught up!"
              description="No incoming inquiries at the moment."
            />
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`${ADMIN_SUBCARD_CLASS} ${!msg.read ? 'ring-1 ring-[#0f51ec]/25 bg-[#eef4ff]/65' : ''}`}
                >
                  <div className="flex flex-wrap justify-between items-start gap-2 mb-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold text-sm text-[#191e3b]">{msg.name}</h4>
                        {!msg.read && <AdminBadge tone="blue">Unread</AdminBadge>}
                      </div>
                      <p className="text-xs text-[#0f51ec] font-medium mt-0.5">{msg.email}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <AdminBadge tone="slate">
                        {new Date(msg.createdAt).toLocaleDateString()}
                      </AdminBadge>
                      {!msg.read && (
                        <button
                          type="button"
                          onClick={() => markRead(msg.id)}
                          className="w-8 h-8 rounded-full inline-flex items-center justify-center text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                          title="Mark as read"
                        >
                          <CheckCheck size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteMessage(msg.id)}
                        className={ADMIN_BTN_ICON_DANGER}
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  <p className="text-slate-600 text-xs leading-relaxed bg-white/90 border border-slate-100 p-3.5 rounded-2xl">
                    &ldquo;{msg.text}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          )}
        </AdminCard>
      )}
    </div>
  );
}
