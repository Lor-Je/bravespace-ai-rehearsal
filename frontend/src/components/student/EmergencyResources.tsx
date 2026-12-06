import React, { useState } from 'react';
import { Phone, Shield, HeartHandshake, AlertTriangle, ExternalLink, Copy, Check } from 'lucide-react';

export const EmergencyResources: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const hotlines = [
    {
      id: 'deped',
      name: 'DepEd Learner Rights and Protection Center (LRPC)',
      desc: 'Official Department of Education Child Protection & Anti-Bullying Desk',
      phone: '(02) 8637-2306 / (02) 8632-1372',
      email: 'lrpc@deped.gov.ph',
      badge: 'DepEd National Hotline',
      badgeColor: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40',
    },
    {
      id: 'ncmh',
      name: 'National Center for Mental Health (NCMH) Crisis Hotline',
      desc: '24/7 Free mental health counseling and suicide prevention hotline',
      phone: '1553 / 0917-899-USAP (8727)',
      badge: '24/7 Toll-Free Crisis',
      badgeColor: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40',
    },
    {
      id: 'pnp',
      name: 'PNP Women and Children Protection Center (WCPC)',
      desc: 'Immediate emergency police assistance for physical violence and harassment',
      phone: '(02) 8532-6690 / 117 / 911',
      badge: 'Emergency Response',
      badgeColor: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40',
    },
    {
      id: 'hopeline',
      name: 'Hopeline Philippines',
      desc: '24/7 Youth and student emotional support and mental health line',
      phone: '(02) 8804-4673 / 0917-558-4673',
      badge: 'Youth Crisis Support',
      badgeColor: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-400/40',
    },
  ];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-2xl pro-card-elevated p-6 shadow-pro-lg border border-pro-border">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-400/40 shadow-glow-rose">
            <HeartHandshake className="w-5 h-5 text-rose-500" />
          </div>
          <div>
            <h2 className="font-display font-extrabold text-xl text-[var(--text-primary)]">
              Immediate Safety & Crisis Hotlines
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-medium">
              If you or someone you know is in immediate danger, please reach out to national emergency services right away.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {hotlines.map((h) => (
          <div
            key={h.id}
            className="rounded-2xl pro-card-elevated p-5 shadow-pro-md border border-pro-border hover:border-sky-400 transition-all flex flex-col justify-between btn-tactile"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${h.badgeColor}`}>
                  {h.badge}
                </span>
              </div>
              <h3 className="font-display font-extrabold text-base text-[var(--text-primary)] mb-1">
                {h.name}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mb-4 leading-relaxed font-medium">
                {h.desc}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-pro-card border border-pro-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 truncate">
                <Phone className="w-4 h-4 text-sky-500 shrink-0" />
                <span className="font-mono font-extrabold text-sm text-[var(--text-primary)] truncate select-all">
                  {h.phone}
                </span>
              </div>
              <button
                onClick={() => handleCopy(h.id, h.phone)}
                className="p-1.5 rounded-lg bg-pro-surface hover:bg-sky-600 text-[var(--text-primary)] hover:text-white transition-all btn-tactile shrink-0"
                title="Copy Hotline"
              >
                {copiedId === h.id ? (
                  <Check className="w-4 h-4 text-emerald-500 font-bold" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
