import type {
  Audience,
  Campaign,
  EmailTemplate,
  Settings,
  Tone,
  WriterBrief,
  WriterResult,
} from '../types';
import { DEFAULT_IMAGES_BY_OBJECTIVE, IMAGE_LIBRARY } from './catalog';
import { generateDraft, suggestCampaignName } from './aiWriter';
import { makeId, offsetISO } from './utils';

/* ------------------------------------------------------------------ */
/* Construction helpers                                                */
/* ------------------------------------------------------------------ */

function altForImage(url: string): string {
  return IMAGE_LIBRARY.find((image) => image.url === url)?.alt ?? '';
}

export function blankCampaign(settings: Settings, overrides: Partial<Campaign> = {}): Campaign {
  const now = new Date().toISOString();
  const id = overrides.id ?? makeId('cmp');
  const base: Campaign = {
    id,
    name: '',
    objective: 'newsletter',
    status: 'draft',
    audience: { type: 'all' },
    scheduledDate: offsetISO(7),
    scheduledTime: '09:00',
    subject: '',
    preheader: '',
    content: {
      eyebrow: `A note from ${settings.brandName}`,
      headline: '',
      body: 'Hi {{first_name}},\n\n',
      imageUrl: '/images/newsletter.jpg',
      imageAlt: altForImage('/images/newsletter.jpg'),
      ctaLabel: '',
      ctaUrl: '',
      secondaryHeading: '',
      secondaryBody: '',
      accentColor: settings.accentColor,
      footerNote: settings.defaultFooterNote,
    },
    createdAt: now,
    updatedAt: now,
  };

  return {
    ...base,
    ...overrides,
    content: overrides.content ? { ...overrides.content } : base.content,
  };
}

export function campaignFromTemplate(
  template: EmailTemplate,
  settings: Settings,
  id?: string,
): Campaign {
  return blankCampaign(settings, {
    id: id ?? makeId('cmp'),
    name: template.name,
    objective: template.objective,
    subject: template.subject,
    preheader: template.preheader,
    templateId: template.id,
    status: 'draft',
    scheduledDate: offsetISO(7),
    scheduledTime: '09:00',
    content: { ...template.content },
  });
}

export function campaignFromWriter(
  result: WriterResult,
  brief: WriterBrief,
  subject: string,
  settings: Settings,
  ctaUrl = '',
): Campaign {
  const image = DEFAULT_IMAGES_BY_OBJECTIVE[brief.objective];
  const name = suggestCampaignName(brief);
  return blankCampaign(settings, {
    id: makeId('cmp'),
    name,
    objective: brief.objective,
    status: 'draft',
    audience: { type: 'all' },
    scheduledDate: offsetISO(7),
    scheduledTime: '09:00',
    subject: subject || result.subjectLines[0] || '',
    preheader: result.preheader,
    content: {
      eyebrow: `A note from ${settings.brandName}`,
      headline: result.headline,
      body: result.body,
      imageUrl: image,
      imageAlt: altForImage(image),
      ctaLabel: result.ctaLabel,
      ctaUrl,
      secondaryHeading: '',
      secondaryBody: '',
      accentColor: settings.accentColor,
      footerNote: settings.defaultFooterNote,
    },
  });
}

export function applyWriterToCampaign(
  campaign: Campaign,
  result: WriterResult,
  brief: WriterBrief,
  subject: string,
  settings: Settings,
  ctaUrl = '',
): Campaign {
  const image = campaign.content.imageUrl || DEFAULT_IMAGES_BY_OBJECTIVE[brief.objective];
  return {
    ...campaign,
    subject: subject || campaign.subject,
    preheader: result.preheader || campaign.preheader,
    objective: brief.objective,
    updatedAt: new Date().toISOString(),
    content: {
      ...campaign.content,
      eyebrow: campaign.content.eyebrow || `A note from ${settings.brandName}`,
      headline: result.headline,
      body: result.body,
      imageUrl: image,
      imageAlt: campaign.content.imageAlt || altForImage(image),
      ctaLabel: result.ctaLabel,
      ctaUrl: ctaUrl || campaign.content.ctaUrl,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Campaign → writer                                                   */
/* ------------------------------------------------------------------ */

export function audiencePhrase(audience: Audience): string {
  if (audience.type === 'all') return 'our subscribers';
  if (audience.type === 'category') return audience.value.toLowerCase();
  return `${audience.value.replace(/-/g, ' ')} contacts`;
}

export function briefFromCampaign(
  campaign: Campaign,
  tone: Tone = 'friendly',
): WriterBrief {
  return {
    objective: campaign.objective,
    topic: campaign.content.headline || campaign.name || '',
    audience: audiencePhrase(campaign.audience),
    keyPoints: campaign.content.secondaryBody || '',
    tone,
    ctaGoal: campaign.content.ctaLabel || '',
  };
}

export function resultFromCampaign(
  campaign: Campaign,
  brandName: string,
  tone: Tone = 'friendly',
): WriterResult | null {
  if (!campaign.content.headline && !campaign.content.body.trim()) return null;
  const brief = briefFromCampaign(campaign, tone);
  const generated = generateDraft(brief, brandName);
  const subjects: string[] = [];
  const addSubject = (value: string) => {
    const clean = value.trim();
    if (clean && !subjects.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      subjects.push(clean);
    }
  };
  addSubject(campaign.subject);
  generated.subjectLines.forEach(addSubject);
  return {
    subjectLines: subjects.slice(0, 5),
    preheader: campaign.preheader || generated.preheader,
    headline: campaign.content.headline || generated.headline,
    body: campaign.content.body || generated.body,
    ctaLabel: campaign.content.ctaLabel || generated.ctaLabel,
    ctaSuggestions: generated.ctaSuggestions,
    tone,
  };
}

/* ------------------------------------------------------------------ */
/* Duplication                                                         */
/* ------------------------------------------------------------------ */

export function duplicateCampaignSource(campaign: Campaign): Campaign {
  const now = new Date().toISOString();
  const baseName = campaign.name.trim() || 'Untitled campaign';
  return {
    ...campaign,
    id: makeId('cmp'),
    name: `${baseName} (copy)`,
    status: 'draft',
    scheduledDate: null,
    metrics: undefined,
    createdAt: now,
    updatedAt: now,
    audience: { ...campaign.audience },
    content: { ...campaign.content },
  };
}

