import type {
  CampaignObjective,
  CampaignStatus,
  Settings,
  TemplateCategory,
  Tone,
} from '../types';

export interface ObjectiveMeta {
  value: CampaignObjective;
  label: string;
  description: string;
}

export const OBJECTIVES: ObjectiveMeta[] = [
  {
    value: 'promotion',
    label: 'Promotion',
    description: 'Drive sales or sign-ups with a clear offer.',
  },
  {
    value: 'newsletter',
    label: 'Newsletter',
    description: 'Share updates, stories, and useful ideas.',
  },
  {
    value: 'announcement',
    label: 'Announcement',
    description: 'Tell your audience something new.',
  },
  {
    value: 'event',
    label: 'Event',
    description: 'Invite people and drive attendance.',
  },
  {
    value: 'fundraising',
    label: 'Fundraising',
    description: 'Raise support for your cause or project.',
  },
  {
    value: 'retention',
    label: 'Customer retention',
    description: 'Keep customers close and coming back.',
  },
];

export function objectiveMeta(value: CampaignObjective): ObjectiveMeta {
  return OBJECTIVES.find((item) => item.value === value) ?? OBJECTIVES[0];
}

export interface ToneMeta {
  value: Tone;
  label: string;
  description: string;
}

export const TONES: ToneMeta[] = [
  { value: 'professional', label: 'Professional', description: 'Clear, polished, and composed.' },
  { value: 'conversational', label: 'Conversational', description: 'Relaxed, direct, and human.' },
  { value: 'persuasive', label: 'Persuasive', description: 'Confident, benefit-led, and motivating.' },
  { value: 'informative', label: 'Informative', description: 'Organized, factual, and helpful.' },
  { value: 'friendly', label: 'Friendly', description: 'Warm, upbeat, and approachable.' },
];

export function toneMeta(value: Tone): ToneMeta {
  return TONES.find((item) => item.value === value) ?? TONES[0];
}

export interface StatusMeta {
  value: CampaignStatus;
  label: string;
  description: string;
}

export const STATUS_OPTIONS: StatusMeta[] = [
  { value: 'draft', label: 'Draft', description: 'Still being planned or written.' },
  { value: 'scheduled', label: 'Scheduled', description: 'Planned for a future date.' },
  { value: 'completed', label: 'Completed', description: 'Finished and ready to review.' },
];

export function statusLabel(value: CampaignStatus): string {
  return STATUS_OPTIONS.find((item) => item.value === value)?.label ?? 'Draft';
}

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Newsletter',
  'Promotion',
  'Lifecycle',
  'Event',
  'Fundraising',
  'Product',
  'Follow-up',
];

export interface ImageOption {
  url: string;
  label: string;
  alt: string;
}

export const IMAGE_LIBRARY: ImageOption[] = [
  {
    url: '/images/newsletter.jpg',
    label: 'Morning coffee',
    alt: 'A cup of coffee, an open notebook, and a small plant by a window',
  },
  {
    url: '/images/promo.jpg',
    label: 'Winter gift set',
    alt: 'A coffee bag, pour-over dripper, and a small wrapped gift on a cream surface',
  },
  {
    url: '/images/welcome.jpg',
    label: 'At the bar',
    alt: 'A barista pouring latte art into a stoneware cup',
  },
  {
    url: '/images/thanks.jpg',
    label: 'Latte heart',
    alt: 'Hands holding a warm mug with heart latte art',
  },
  {
    url: '/images/event.jpg',
    label: 'Makers market',
    alt: 'A warmly lit indoor market table with ceramics, candles, and gifts',
  },
  {
    url: '/images/fundraising.jpg',
    label: 'Community garden',
    alt: 'Hands planting seedlings in a raised community garden bed',
  },
  {
    url: '/images/product.jpg',
    label: 'Small batch bags',
    alt: 'Three kraft coffee bags with blank labels and a brass scoop',
  },
  {
    url: '/images/followup.jpg',
    label: 'Cafe workspace',
    alt: 'A person typing on a laptop beside a cup of coffee at a wooden table',
  },
];

export const DEFAULT_IMAGES_BY_OBJECTIVE: Record<CampaignObjective, string> = {
  promotion: '/images/promo.jpg',
  newsletter: '/images/newsletter.jpg',
  announcement: '/images/product.jpg',
  event: '/images/event.jpg',
  fundraising: '/images/fundraising.jpg',
  retention: '/images/followup.jpg',
};

export const ACCENT_SWATCHES: { name: string; value: string }[] = [
  { name: 'Forest', value: '#3F624C' },
  { name: 'Pine', value: '#2F5142' },
  { name: 'Sage', value: '#6E8A6B' },
  { name: 'Moss', value: '#5E6A44' },
  { name: 'Clay', value: '#A5573A' },
  { name: 'Ochre', value: '#A27A3B' },
  { name: 'Slate', value: '#4B6169' },
  { name: 'Charcoal', value: '#343A34' },
];

export const SAMPLE_RECIPIENT = 'Maya';

export const DEFAULT_FOOTER_NOTE =
  'You received this email because you subscribed to Fern & Field updates. No longer want these emails? Unsubscribe anytime.';

export const DEFAULT_SETTINGS: Settings = {
  ownerName: 'Maya Chen',
  workspaceName: 'Fern & Field Coffee Roasters',
  brandName: 'Fern & Field',
  fromName: 'Maya at Fern & Field',
  fromEmail: 'hello@fernandfield.co',
  replyTo: 'maya@fernandfield.co',
  mailingAddress: '214 Alder Street, Portland, OR 97214',
  defaultFooterNote: DEFAULT_FOOTER_NOTE,
  accentColor: '#3F624C',
};
