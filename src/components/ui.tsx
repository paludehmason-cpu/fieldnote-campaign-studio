import type { CSSProperties, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  CalendarDays,
  HeartHandshake,
  Megaphone,
  Newspaper,
  Repeat2,
  Tag,
} from 'lucide-react';
import type { CampaignObjective, CampaignStatus } from '../types';
import { statusLabel } from '../lib/catalog';
import { cn } from '../lib/utils';

/* ------------------------------------------------------------------ */
/* Brand mark                                                          */
/* ------------------------------------------------------------------ */

export function BrandMark({
  size = 32,
  light = false,
  className,
}: {
  size?: number;
  light?: boolean;
  className?: string;
}) {
  const style = { width: size, height: size } as CSSProperties;
  return (
    <span
      className={cn('brand-mark', light && 'brand-mark-light', className)}
      style={style}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" width={size * 0.66} height={size * 0.66} fill="none">
        <path
          d="M6.2 15.4C6.1 10 9.7 6.1 17.1 6c-.1 6.6-3.2 10.6-8.4 10.6-1.1 0-2-.4-2.5-1.2Z"
          fill="currentColor"
        />
        <path
          d="M4.3 19.8c2.1-4.8 5.2-8.1 9.3-10.2"
          stroke="var(--mark-cut, #2f4b3a)"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Objective icon                                                      */
/* ------------------------------------------------------------------ */

const OBJECTIVE_ICONS: Record<CampaignObjective, LucideIcon> = {
  promotion: Tag,
  newsletter: Newspaper,
  announcement: Megaphone,
  event: CalendarDays,
  fundraising: HeartHandshake,
  retention: Repeat2,
};

export function ObjectiveIcon({
  objective,
  size = 16,
  className,
}: {
  objective: CampaignObjective;
  size?: number;
  className?: string;
}) {
  const Icon = OBJECTIVE_ICONS[objective];
  return <Icon size={size} className={className} aria-hidden="true" />;
}

/* ------------------------------------------------------------------ */
/* Status badge                                                        */
/* ------------------------------------------------------------------ */

export function StatusBadge({ status }: { status: CampaignStatus }) {
  return (
    <span className={cn('status-badge', `status-${status}`)}>
      <span className="status-dot" aria-hidden="true" />
      {statusLabel(status)}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Page header                                                         */
/* ------------------------------------------------------------------ */

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header-text">
        {eyebrow ? <div className="page-eyebrow">{eyebrow}</div> : null}
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Demo note                                                           */
/* ------------------------------------------------------------------ */

export function DemoNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('demo-note', className)}>
      <span className="demo-note-pill">Demo data</span>
      <p>{children}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* KPI card                                                            */
/* ------------------------------------------------------------------ */

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'default',
}: {
  label: string;
  value: string;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: 'default' | 'accent' | 'warm';
}) {
  return (
    <div className={cn('kpi-card', `kpi-${tone}`)}>
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span className="kpi-icon">
          <Icon size={17} aria-hidden="true" />
        </span>
      </div>
      <div className="kpi-value">{value}</div>
      {hint ? <div className="kpi-hint">{hint}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty state                                                         */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={cn('empty-state', compact && 'empty-state-compact')}>
      <span className="empty-state-icon">
        <Icon size={22} aria-hidden="true" />
      </span>
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action ? <div className="empty-state-action">{action}</div> : null}
    </div>
  );
}
