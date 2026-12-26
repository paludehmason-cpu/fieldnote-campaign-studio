export const CONTACT_CATEGORIES = [
  'Customers',
  'Prospects',
  'Donors',
  'Volunteers',
  'Partners',
  'Community',
] as const;

export type ContactCategory = (typeof CONTACT_CATEGORIES)[number];

export type CampaignObjective =
  | 'promotion'
  | 'newsletter'
  | 'announcement'
  | 'event'
  | 'fundraising'
  | 'retention';

export type CampaignStatus = 'draft' | 'scheduled' | 'completed';

export type TemplateCategory =
  | 'Newsletter'
  | 'Promotion'
  | 'Lifecycle'
  | 'Event'
  | 'Fundraising'
  | 'Product'
  | 'Follow-up';

export type Tone = 'professional' | 'conversational' | 'persuasive' | 'informative' | 'friendly';

export type SubscriptionStatus = 'subscribed' | 'unsubscribed' | 'pending';

export type Audience =
  | { type: 'all' }
  | { type: 'category'; value: ContactCategory }
  | { type: 'tag'; value: string };

export interface CampaignContent {
  eyebrow: string;
  headline: string;
  body: string;
  imageUrl: string;
  imageAlt: string;
  ctaLabel: string;
  ctaUrl: string;
  secondaryHeading: string;
  secondaryBody: string;
  accentColor: string;
  footerNote: string;
}

export interface CampaignMetrics {
  delivered: number;
  opens: number;
  clicks: number;
  unsubscribes: number;
}

export interface Campaign {
  id: string;
  name: string;
  objective: CampaignObjective;
  status: CampaignStatus;
  audience: Audience;
  scheduledDate: string | null;
  scheduledTime: string;
  subject: string;
  preheader: string;
  content: CampaignContent;
  templateId?: string;
  metrics?: CampaignMetrics;
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  organization: string;
  category: ContactCategory;
  status: SubscriptionStatus;
  tags: string[];
  joinedAt: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  objective: CampaignObjective;
  subject: string;
  preheader: string;
  content: CampaignContent;
}

export interface Settings {
  ownerName: string;
  workspaceName: string;
  brandName: string;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  mailingAddress: string;
  defaultFooterNote: string;
  accentColor: string;
}

export interface AppState {
  campaigns: Campaign[];
  contacts: Contact[];
  templates: EmailTemplate[];
  settings: Settings;
}

export interface WriterBrief {
  objective: CampaignObjective;
  topic: string;
  audience: string;
  keyPoints: string;
  tone: Tone;
  ctaGoal: string;
}

export interface WriterResult {
  subjectLines: string[];
  preheader: string;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaSuggestions: string[];
  tone: Tone;
}

export type ToastTone = 'success' | 'info' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}
