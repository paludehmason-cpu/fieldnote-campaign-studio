import { addDays, format, isValid, parseISO } from 'date-fns';
import type {
  Audience,
  Campaign,
  CampaignMetrics,
  Contact,
  ContactCategory,
} from '../types';
import { CONTACT_CATEGORIES } from '../types';

/* ---------- Class names ---------- */

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

/* ---------- IDs ---------- */

export function makeId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${random}`;
}

/* ---------- Dates ---------- */

export function toISODate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function offsetISO(days: number, base: Date = new Date()): string {
  return toISODate(addDays(base, days));
}

export function safeParseISO(value?: string | null): Date | null {
  if (!value) return null;
  try {
    const parsed = parseISO(value);
    return isValid(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function formatDate(value?: string | null, pattern = 'MMM d, yyyy'): string {
  const date = safeParseISO(value);
  return date ? format(date, pattern) : 'No date set';
}

export function formatTimeLabel(time?: string | null): string {
  if (!time) return 'Time not set';
  const [hoursRaw, minutesRaw] = time.split(':');
  const hours = Number(hoursRaw);
  const minutes = Number(minutesRaw);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return time;
  const date = new Date(2024, 0, 1, hours, minutes);
  return format(date, 'h:mm a');
}

export function scheduleLabel(campaign: Pick<Campaign, 'scheduledDate' | 'scheduledTime'>): string {
  if (!campaign.scheduledDate) return 'Not scheduled';
  return `${formatDate(campaign.scheduledDate, 'MMM d, yyyy')} · ${formatTimeLabel(campaign.scheduledTime)}`;
}

/* ---------- Formatting ---------- */

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function truncate(value: string, max = 80): string {
  const text = value.trim();
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}

export function wordCount(value: string): number {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

/* ---------- Metrics ---------- */

export interface MetricRates {
  openRate: number;
  clickRate: number;
  unsubRate: number;
}

export interface AggregatedMetrics extends CampaignMetrics, MetricRates {
  campaigns: number;
}

export function campaignRates(metrics?: CampaignMetrics): MetricRates | null {
  if (!metrics || metrics.delivered <= 0) return null;
  return {
    openRate: metrics.opens / metrics.delivered,
    clickRate: metrics.clicks / metrics.delivered,
    unsubRate: metrics.unsubscribes / metrics.delivered,
  };
}

export function formatPercent(rate: number | null | undefined, digits = 1): string {
  if (rate === null || rate === undefined || Number.isNaN(rate)) return '—';
  return `${(rate * 100).toFixed(digits)}%`;
}

export function aggregateMetrics(campaigns: Campaign[]): AggregatedMetrics {
  const withMetrics = campaigns.filter((campaign) => campaign.metrics);
  const totals = withMetrics.reduce<CampaignMetrics>(
    (sum, campaign) => {
      const metrics = campaign.metrics as CampaignMetrics;
      return {
        delivered: sum.delivered + metrics.delivered,
        opens: sum.opens + metrics.opens,
        clicks: sum.clicks + metrics.clicks,
        unsubscribes: sum.unsubscribes + metrics.unsubscribes,
      };
    },
    { delivered: 0, opens: 0, clicks: 0, unsubscribes: 0 },
  );

  return {
    ...totals,
    campaigns: withMetrics.length,
    openRate: totals.delivered ? totals.opens / totals.delivered : 0,
    clickRate: totals.delivered ? totals.clicks / totals.delivered : 0,
    unsubRate: totals.delivered ? totals.unsubscribes / totals.delivered : 0,
  };
}

/* ---------- Audiences ---------- */

export function audienceLabel(audience: Audience): string {
  if (audience.type === 'all') return 'All subscribers';
  if (audience.type === 'category') return audience.value;
  return `#${audience.value}`;
}

export function audienceFullLabel(audience: Audience): string {
  if (audience.type === 'all') return 'All subscribers';
  if (audience.type === 'category') return `Category · ${audience.value}`;
  return `Tag · ${audience.value}`;
}

export function contactMatchesAudience(contact: Contact, audience: Audience): boolean {
  if (contact.status !== 'subscribed') return false;
  if (audience.type === 'all') return true;
  if (audience.type === 'category') return contact.category === audience.value;
  return contact.tags.includes(audience.value.toLowerCase());
}

export function countAudience(contacts: Contact[], audience: Audience): number {
  return contacts.filter((contact) => contactMatchesAudience(contact, audience)).length;
}

export function tagOptions(contacts: Contact[]): { tag: string; count: number }[] {
  const map = new Map<string, number>();
  contacts.forEach((contact) => {
    contact.tags.forEach((tag) => {
      const key = tag.toLowerCase();
      map.set(key, (map.get(key) ?? 0) + 1);
    });
  });
  return [...map.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function categoryCounts(contacts: Contact[]): Record<ContactCategory, number> {
  const counts = Object.fromEntries(CONTACT_CATEGORIES.map((category) => [category, 0])) as Record<
    ContactCategory,
    number
  >;
  contacts.forEach((contact) => {
    counts[contact.category] += 1;
  });
  return counts;
}

export function normalizeTags(input: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  input.forEach((raw) => {
    const tag = raw.trim().toLowerCase().replace(/\s+/g, '-');
    if (tag && !seen.has(tag)) {
      seen.add(tag);
      result.push(tag);
    }
  });
  return result;
}

/* ---------- Browser helpers ---------- */

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'campaign'
  );
}

export function emailLooksValid(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}
