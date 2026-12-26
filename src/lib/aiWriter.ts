import { format } from 'date-fns';
import type { CampaignObjective, Tone, WriterBrief, WriterResult } from '../types';

/* ------------------------------------------------------------------ */
/* Small text helpers                                                  */
/* ------------------------------------------------------------------ */

type SubjectCtx = { S: string; offer: string | null; brand: string; month: string };

function cleanText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function capFirst(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function softLowerFirst(value: string): string {
  if (/^[A-Z][a-z]/.test(value)) return value.charAt(0).toLowerCase() + value.slice(1);
  return value;
}

function stripEnd(value: string): string {
  return value.replace(/[\s.,;:!?—–-]+$/g, '');
}

function ensureSentence(value: string): string {
  const text = cleanText(value);
  if (!text) return '';
  const result = capFirst(text);
  return /[.!?…]$/.test(result) ? result : `${result}.`;
}

function fitSubject(value: string): string {
  const clean = cleanText(value).replace(/\s+([,.;:!?])/g, '$1');
  if (clean.length <= 82) return clean;
  const cut = clean.slice(0, 79);
  const lastSpace = cut.lastIndexOf(' ');
  const base = cut.slice(0, lastSpace > 40 ? lastSpace : 79);
  return `${stripEnd(base)}…`;
}

function wordCountOf(value: string): number {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

function formatMonth(): string {
  return format(new Date(), 'MMMM');
}

/* ------------------------------------------------------------------ */
/* Brief resolution                                                    */
/* ------------------------------------------------------------------ */

interface ResolvedBrief {
  objective: CampaignObjective;
  tone: Tone;
  brand: string;
  topicFull: string;
  S: string;
  audience: string;
  audienceLower: string;
  points: string[];
  offer: string | null;
  ctaLabel: string;
  ctaSuggestions: string[];
  month: string;
}

function deriveShortTopic(raw: string): string {
  let cleaned = cleanText(raw);
  cleaned = cleaned
    .replace(
      /^(?:we're|we are)\s+(?:excited|happy|pleased|thrilled|delighted)\s+to\s+(?:announce|share|introduce|let you know)(?:\s+that)?\s+/i,
      '',
    )
    .replace(/^(?:introducing|announcing|say hello to)\s+/i, '')
    .replace(/^(?:come\s+)?join us\s+(?:for|at|as)\s+/i, '')
    .replace(/^you'?re invited to\s+/i, '');
  cleaned = stripEnd(cleaned);

  const segments = cleaned
    .split(/\s+[—–]\s+|:\s+|\.\s+|\?\s+|!\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  let short = segments[0] ?? cleaned;
  if (wordCountOf(short) < 3 && segments[1]) {
    short = `${short} — ${segments[1]}`;
  }
  const words = short.split(/\s+/).filter(Boolean);
  if (words.length > 7) short = trimTopicToSevenWords(short);
  return short || 'Something worth sharing';
}

const TOPIC_TAIL_FILLER = new Set([
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'our', 'your', 'my', 'their', 'its',
  'his', 'her', 'and', 'or', 'but', 'so', 'yet', 'nor', 'because', 'while', 'when', 'if',
  'than', 'then', 'as', 'with', 'without', 'plus', 'on', 'in', 'at', 'for', 'to', 'of',
  'from', 'by', 'into', 'onto', 'about', 'until', 'through', 'before', 'after', 'during',
  'over', 'under', 'between', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am', 'has',
  'have', 'had', 'do', 'does', 'did', 'will', 'would', 'can', 'could', 'should', 'may',
  'might', 'must',
]);

const MONTH_NAME = /^(?:january|february|march|april|may|june|july|august|september|october|november|december)$/i;

function trimTopicToSevenWords(phrase: string): string {
  const compressed = phrase
    .replace(/\b(?:is|are|will be|takes place)\s+(on|at)\b/gi, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  const allWords = compressed.split(' ').filter(Boolean);
  if (allWords.length <= 7) return stripEnd(compressed);

  const firstClause = compressed.split(/,\s+|;\s+/)[0]?.trim() ?? '';
  const clauseWords = wordCountOf(firstClause);
  if (firstClause && firstClause !== compressed && clauseWords >= 3 && clauseWords <= 8) {
    return stripEnd(firstClause);
  }

  const kept = allWords.slice(0, 7);
  const lastKept = kept[kept.length - 1].replace(/[^a-zA-Z]/g, '');
  if (MONTH_NAME.test(lastKept) && /^\d/.test(allWords[7] ?? '')) {
    kept.push(allWords[7]);
  }

  while (
    kept.length > 3 &&
    TOPIC_TAIL_FILLER.has(kept[kept.length - 1].toLowerCase().replace(/[^a-z]/g, ''))
  ) {
    kept.pop();
  }
  return stripEnd(kept.join(' '));
}

function findOffer(text: string): string | null {
  const percent = text.match(/\b\d+%\s*off\b/i);
  if (percent) return percent[0].toLowerCase().replace(/\s+/g, ' ');
  const free = text.match(/\bfree\s+(?:shipping|delivery)\b/i);
  if (free) return free[0].toLowerCase();
  const bogo = text.match(/\bbuy one,?\s+get one(?:\s+free)?\b/i);
  if (bogo) return bogo[0];
  return null;
}

function parsePoints(keyPoints: string): string[] {
  const lines = keyPoints
    .split(/\r?\n|;/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

  const points: string[] = [];
  lines.forEach((line) => {
    const sentences = line
      .split(/(?<=[.!?])\s+/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (sentences.length > 1 && wordCountOf(line) > 26) {
      points.push(...sentences);
    } else {
      points.push(line);
    }
  });

  return points
    .slice(0, 5)
    .map((point) => capFirst(stripEnd(point)))
    .filter(Boolean);
}

function resolveBrief(brief: WriterBrief, brandName: string, toneOverride?: Tone): ResolvedBrief {
  const objective = brief.objective || 'newsletter';
  const tone = toneOverride ?? brief.tone ?? 'friendly';
  const brand = cleanText(brandName) || 'our team';
  const topicFull = cleanText(brief.topic) || 'Something worth sharing';
  const S = capFirst(deriveShortTopic(topicFull));
  const audience = cleanText(brief.audience) || 'our community';
  const points = parsePoints(brief.keyPoints);
  const offer = findOffer(`${topicFull} ${brief.keyPoints}`);
  const ctaSuggestions = [...CTA_SUGGESTIONS[objective]];
  const ctaLabel = cleanText(brief.ctaGoal) || ctaSuggestions[0];

  return {
    objective,
    tone,
    brand,
    topicFull,
    S,
    audience,
    audienceLower: softLowerFirst(audience),
    points,
    offer,
    ctaLabel,
    ctaSuggestions,
    month: formatMonth(),
  };
}

/* ------------------------------------------------------------------ */
/* Subject lines                                                       */
/* ------------------------------------------------------------------ */

type SubjectBuilder = (ctx: SubjectCtx) => string[];

const SUBJECT_PATTERNS: Record<CampaignObjective, Record<Tone, SubjectBuilder>> = {
  promotion: {
    professional: ({ S, offer, brand }) => [
      offer ? `${capFirst(offer)}: ${S}` : `${S}: a special offer for you`,
      `A special offer from ${brand}`,
      offer ? `${capFirst(offer)} on ${brand} favorites` : `Now available: ${S}`,
      `The details inside: ${S}`,
      'A thoughtful offer, ready when you are',
    ],
    conversational: ({ S, offer }) => [
      offer ? `${capFirst(offer)}? Yes, really.` : `So, about ${S}…`,
      `A quick heads-up: ${S}`,
      "You're going to like this one",
      `Don't miss it: ${S}`,
      `Here's the short version: ${S}`,
    ],
    persuasive: ({ S, offer }) => [
      offer ? `Don't miss ${offer}: ${S}` : `Don't miss: ${S}`,
      "You'll want a closer look at this",
      offer ? `${capFirst(offer)} — ready when you are` : `Ready when you are: ${S}`,
      `It's here: ${S}`,
      'Why wait? Take a look inside',
    ],
    informative: ({ S, offer, brand }) => [
      offer ? `${capFirst(offer)}: what's included` : `What's included: ${S}`,
      `${S}: the details inside`,
      "A quick look at what's new",
      `Here's what's new from ${brand}`,
      'The short guide to this offer',
    ],
    friendly: ({ S, offer }) => [
      offer ? `A little treat: ${capFirst(offer)}` : 'A little something just for you',
      `We saved you something: ${S}`,
      `Come see what's new: ${S}`,
      `A warm hello — and ${softLowerFirst(S)}`,
      `${S} (we think you'll love it)`,
    ],
  },
  newsletter: {
    professional: ({ S, brand }) => [
      `${S}: your monthly update`,
      `Inside your ${formatMonth()} update`,
      `A note from ${brand}: ${S}`,
      `What's new this month at ${brand}`,
      'Your monthly update, in one quick read',
    ],
    conversational: ({ S, brand }) => [
      "So, here's what's new this month",
      `A quick note from ${brand}: ${S}`,
      'What caught our eye this month',
      `${S} (and a few other good things)`,
      "Grab a coffee — here's the latest",
    ],
    persuasive: ({ S }) => [
      `A fresh idea for ${formatMonth()}: ${S}`,
      "You'll want to read this one",
      `Inside: ${S} — plus what's next`,
      'The one email worth opening this month',
      `${S}: why it matters to you`,
    ],
    informative: ({ S, brand }) => [
      `Inside the ${formatMonth()} update: ${S}`,
      `Your monthly briefing from ${brand}`,
      `What's new: ${S}`,
      `${S} — plus quick updates`,
      "The short version of this month's news",
    ],
    friendly: ({ S, brand }) => [
      `A little note to brighten your ${formatMonth()}`,
      `We've got news: ${S}`,
      `Come see what's new this month`,
      `${S} (plus a little inspiration inside)`,
      `A warm hello from ${brand}`,
    ],
  },
  announcement: {
    professional: ({ S, brand }) => [
      S,
      `An update from ${brand}`,
      `New from ${brand}: ${S}`,
      `We're pleased to share: ${S}`,
      `Here's what's new: ${S}`,
    ],
    conversational: ({ S }) => [
      `So, here's the news: ${S}`,
      `A quick heads-up: ${S}`,
      `We've got something to share: ${S}`,
      `New around here: ${S}`,
      'You heard it here first',
    ],
    persuasive: ({ S }) => [
      `You'll want to see this: ${S}`,
      `Something new is here: ${S}`,
      `A first look at ${S}`,
      `${S} — here's why it matters`,
      "Don't miss what's new",
    ],
    informative: ({ S, brand }) => [
      `Just announced: ${S}`,
      `${S}: what you need to know`,
      `An update from ${brand}`,
      `What's new: ${S}`,
      `The details on ${S}`,
    ],
    friendly: ({ S, brand }) => [
      `We have some news: ${S}`,
      `A little update from ${brand}: ${S}`,
      `Something new just landed: ${S}`,
      `We couldn't wait to share: ${S}`,
      `Guess what? ${S}`,
    ],
  },
  event: {
    professional: ({ S, brand }) => [
      `You're invited: ${S}`,
      `Save the date: ${S}`,
      `An invitation from ${brand}: ${S}`,
      `Join us: ${S}`,
      `${S} — we hope you can make it`,
    ],
    conversational: ({ S }) => [
      `Come join us: ${S}`,
      `Save your spot: ${S}`,
      `We'd love to see you: ${S}`,
      `Something fun is happening: ${S}`,
      `Here's the plan: ${S}`,
    ],
    persuasive: ({ S }) => [
      `You won't want to miss ${S}`,
      `Save your spot for ${S}`,
      `Join us for ${S} — here's what's in store`,
      `Don't miss out: ${S}`,
      `Your invitation to ${S}`,
    ],
    informative: ({ S }) => [
      `Event details: ${S}`,
      `You're invited: ${S} — here's what to know`,
      `Plan your visit: ${S}`,
      `What to expect at ${S}`,
      `${S}: time, place, and what to bring`,
    ],
    friendly: ({ S }) => [
      `You're invited to something special: ${S}`,
      `Come hang out with us: ${S}`,
      `We saved you a spot: ${S}`,
      `Hope you can join us: ${S}`,
      `There's something lovely happening: ${S}`,
    ],
  },
  fundraising: {
    professional: ({ S, brand }) => [
      S,
      `An appeal from ${brand}: ${S}`,
      `Your support can help: ${S}`,
      `A meaningful way to give: ${S}`,
      `Join our effort: ${S}`,
    ],
    conversational: ({ S, brand }) => [
      `Let's make this happen: ${S}`,
      `A quick ask from ${brand}: ${S}`,
      `Here's how you can help: ${S}`,
      `We need your help with ${S}`,
      'Can we count you in?',
    ],
    persuasive: ({ S }) => [
      `Your gift can make a difference: ${S}`,
      `Be part of ${S}`,
      "Together, we can do this",
      `Don't miss the chance to help: ${S}`,
      `Every gift counts: ${S}`,
    ],
    informative: ({ S }) => [
      `How your support helps: ${S}`,
      `${S}: where your gift goes`,
      'The need, the plan, and how to help',
      `An update on ${S}`,
      'What your gift makes possible',
    ],
    friendly: ({ S }) => [
      `Will you help us? ${S}`,
      'Together, we can grow something good',
      `A little help goes a long way: ${S}`,
      `We'd love your support: ${S}`,
      'Good things happen when we gather',
    ],
  },
  retention: {
    professional: ({ S, brand }) => [
      S,
      `A note for you from ${brand}: ${S}`,
      `Because you're part of our community: ${S}`,
      `A thoughtful next step: ${S}`,
      `Here's to you: ${S}`,
    ],
    conversational: ({ S, brand }) => [
      'Good to see you again',
      `A little something for you: ${S}`,
      `Just checking in: ${S}`,
      `A quick note from ${brand}: ${S}`,
      "Here's what's waiting for you",
    ],
    persuasive: ({ S }) => [
      `A little extra for you: ${S}`,
      `Because you're worth it: ${S}`,
      `You'll want to see this: ${S}`,
      'A better next step starts here',
      "Don't miss your next favorite",
    ],
    informative: ({ S, brand }) => [
      `A quick update for you: ${S}`,
      `${S}: what you need to know`,
      `What's new for you at ${brand}`,
      `Your quick guide to ${S}`,
      "Here's what's waiting for you",
    ],
    friendly: ({ S, brand }) => [
      'A warm hello and a little something for you',
      `We've been thinking of you: ${S}`,
      `A little thank-you from ${brand}: ${S}`,
      "Here's a treat, just for you",
      `So glad you're here: ${S}`,
    ],
  },
};

function buildSubjectLines(ctx: ResolvedBrief): string[] {
  const subjectCtx: SubjectCtx = {
    S: ctx.S,
    offer: ctx.offer,
    brand: ctx.brand,
    month: ctx.month,
  };
  const raw = SUBJECT_PATTERNS[ctx.objective][ctx.tone](subjectCtx).map(fitSubject);
  const fallbacks = [
    `A note from ${ctx.brand}`,
    `Inside: ${ctx.S}`,
    `${ctx.S} — the details`,
    `A quick update from ${ctx.brand}`,
    `Worth a look: ${ctx.S}`,
  ];
  const seen = new Set<string>();
  const result: string[] = [];
  [...raw, ...fallbacks].forEach((line) => {
    const key = line.toLowerCase();
    if (line && !seen.has(key) && result.length < 5) {
      seen.add(key);
      result.push(line);
    }
  });
  return result;
}

/* ------------------------------------------------------------------ */
/* Headlines, preheaders, CTAs                                         */
/* ------------------------------------------------------------------ */

const HEADLINES: Record<CampaignObjective, Record<Tone, string>> = {
  promotion: {
    professional: 'A special offer, ready for you',
    conversational: "You're going to like this one",
    persuasive: 'This is worth a closer look',
    informative: 'Your limited-time offer, explained',
    friendly: 'A little something just for you',
  },
  newsletter: {
    professional: 'Your monthly update',
    conversational: "Here's what caught our eye",
    persuasive: 'A fresh idea for you this month',
    informative: 'This month at a glance',
    friendly: 'A little note to brighten your month',
  },
  announcement: {
    professional: 'An important update',
    conversational: "So, here's the news",
    persuasive: 'This changes things — in a good way',
    informative: "What's new and what it means for you",
    friendly: 'We have some exciting news',
  },
  event: {
    professional: "We'd be delighted to see you there",
    conversational: 'Come spend some time with us',
    persuasive: "Save your spot — you won't want to miss it",
    informative: 'Everything you need to know before you go',
    friendly: "You're invited to something special",
  },
  fundraising: {
    professional: 'Together, we can make a difference',
    conversational: "Let's make this happen, together",
    persuasive: 'Your gift can change what happens next',
    informative: 'How your support makes an impact',
    friendly: 'Will you help us grow something good?',
  },
  retention: {
    professional: 'A note of appreciation — and a next step',
    conversational: 'Good to see you again',
    persuasive: "A little extra, because you're worth it",
    informative: 'A quick update, just for you',
    friendly: 'A warm hello and a little thank-you',
  },
};

const PREHEADERS: Record<Tone, (ctx: ResolvedBrief) => string> = {
  professional: ({ brand }) => `Key details from ${brand}, plus your next step.`,
  conversational: () => "Here's the short version — plus what to do next.",
  persuasive: ({ S }) => `${S} — here's why it's worth your time, and how to take the next step.`,
  informative: () => "Inside: the key details, what's new, and how to take the next step.",
  friendly: ({ brand }) => `A little note from ${brand} with everything you need to know.`,
};

const CTA_SUGGESTIONS: Record<CampaignObjective, string[]> = {
  promotion: ['Shop the collection', 'Claim your offer', 'Browse the sale', "See what's new"],
  newsletter: ['Read the full note', "Browse this month's picks", "Explore what's new", 'See the highlights'],
  announcement: ["See what's new", 'Learn more', 'Read the announcement', 'Explore the update'],
  event: ['Save your spot', 'Reserve your place', 'RSVP today', 'See the event details'],
  fundraising: ['Donate today', 'Make a gift', 'Support the cause', 'Give now'],
  retention: ['See what awaits you', 'Explore your picks', 'Take the next step', 'Come back and save'],
};

/* ------------------------------------------------------------------ */
/* Email body generation                                               */
/* ------------------------------------------------------------------ */

const GREETINGS: Record<Tone, string> = {
  professional: 'Hello {{first_name}},',
  conversational: 'Hey {{first_name}},',
  persuasive: 'Hi {{first_name}},',
  informative: 'Hello {{first_name}},',
  friendly: 'Hi {{first_name}},',
};

const LEADS: Record<CampaignObjective, Record<Tone, string>> = {
  promotion: {
    professional: 'Here is how you can make the most of it.',
    conversational: 'And yes — it gets even better.',
    persuasive: 'This is your moment to take advantage, and it is simpler than you might think.',
    informative: 'Here are the key details.',
    friendly: "We think you're going to love it!",
  },
  newsletter: {
    professional: 'Here is a summary of what is inside.',
    conversational: "Grab a coffee — here's what caught our eye.",
    persuasive: "Here's why it's worth a few minutes of your time.",
    informative: "Here are this month's highlights.",
    friendly: "Here's a little something to brighten your day.",
  },
  announcement: {
    professional: 'Here are the details.',
    conversational: "Here's the short version.",
    persuasive: "Here's why you won't want to miss it.",
    informative: 'Here are the key details.',
    friendly: "We're a little excited — here's what's new!",
  },
  event: {
    professional: 'We would be delighted to have you join us.',
    conversational: "We'd love to see you there.",
    persuasive: "You won't want to miss this one.",
    informative: 'Here are the details you need to plan your visit.',
    friendly: "We'd love to see you there!",
  },
  fundraising: {
    professional: 'Your support can make a meaningful difference.',
    conversational: "Here's how your support helps.",
    persuasive: 'This is the moment to make a real difference.',
    informative: 'Here is how your gift helps.',
    friendly: "Here's how we can make it happen together.",
  },
  retention: {
    professional: 'We want to make sure you have the details.',
    conversational: "Here's the scoop.",
    persuasive: "Here's why it's worth your time.",
    informative: 'Here is what you need to know.',
    friendly: "Here's a little something just for you.",
  },
};

const SUPPORT_BASE: Record<CampaignObjective, string> = {
  promotion:
    'Every pick is chosen for quality, ease, and value — no fine print and no surprises.',
  newsletter:
    'Think of this note as a short pause in your day: a handful of updates worth knowing and nothing you need to wade through.',
  announcement:
    "We've taken care to keep things simple, so you can see exactly what's new and what it means for you.",
  event:
    "We've planned the details so all you need to do is show up and enjoy. Come as you are, bring a friend if you like, and stay a while.",
  fundraising:
    'Every contribution — whatever the size — adds up to something real. Together with supporters like you, we can turn this plan into progress.',
  retention:
    "You're part of the reason we do this work, and we don't take that for granted. We hope this makes your next step a little easier.",
};

const HIGHLIGHT_INTROS: Record<Tone, string> = {
  professional: 'Here are the key details:',
  conversational: "Here's the quick rundown:",
  persuasive: "Here's what makes it worth your attention:",
  informative: 'Key details:',
  friendly: 'Here are the highlights:',
};

const HELP_LINES: Record<Tone, string> = {
  professional:
    'If you have questions, simply reply to this email and our team will be glad to help.',
  conversational: 'If anything is unclear, just hit reply — a real person will get back to you.',
  persuasive: 'And the best part? You can take the next step right now, with no extra guesswork.',
  informative: 'If you have questions, a quick reply will reach our team.',
  friendly: "And if you have any questions at all, just hit reply — we're always happy to help!",
};

const CLOSINGS: Record<CampaignObjective, Record<Tone, string>> = {
  promotion: {
    professional: "When you're ready, use the button below to explore the offer.",
    conversational: "Tap the button below when you're ready — it takes less than a minute.",
    persuasive: "Don't wait — tap the button below and treat yourself today.",
    informative: 'Use the button below to see the full offer and place your order.',
    friendly: "Whenever you're ready, tap the button below — it only takes a minute!",
  },
  newsletter: {
    professional: "We hope you enjoy this month's note. Use the button below to read more.",
    conversational: "That's the latest — tap below to see everything we mentioned.",
    persuasive: "Take a minute to explore below; we think you'll find something worth your time.",
    informative: 'Use the button below for the full story and links.',
    friendly: 'Enjoy! Tap the button below to browse everything we mentioned.',
  },
  announcement: {
    professional: 'For full details, please use the button below.',
    conversational: "That's the news — tap below for the full details.",
    persuasive: 'See it for yourself — use the button below to take a closer look.',
    informative: 'Use the button below to read the full details.',
    friendly: "We can't wait for you to see it — tap the button below!",
  },
  event: {
    professional: 'Please use the button below to confirm your place. We hope to see you there.',
    conversational: "Tap the button below to save your spot — we'd love to see you there.",
    persuasive: "Don't wait — tap the button below to save your spot.",
    informative: 'Use the button below for full details and to reserve your place.',
    friendly: "We can't wait to see you! Tap the button below to save your spot.",
  },
  fundraising: {
    professional:
      'Please consider making a gift today using the button below. Every contribution matters.',
    conversational: "Tap the button below to chip in — every little bit helps.",
    persuasive: 'Give today and be part of what happens next — tap the button below.',
    informative: 'Use the button below to make a gift and see how it will be used.',
    friendly: 'Thank you for considering a gift. Tap the button below to help us grow!',
  },
  retention: {
    professional: 'When you are ready, use the button below to take the next step.',
    conversational: "Tap the button below whenever you like — we're here if you need us.",
    persuasive: "Don't wait — tap the button below and see what's waiting for you.",
    informative: 'Use the button below to see the details and next steps.',
    friendly: "Whenever you're ready, tap the button below — we'd love to help!",
  },
};

const SIGNOFF_LINES: Record<Tone, string> = {
  professional: 'Best regards,',
  conversational: 'Talk soon,',
  persuasive: "Here's to your next step,",
  informative: 'Best,',
  friendly: 'Warmly,',
};

function signoffFor(tone: Tone, brandName: string): string {
  return `${SIGNOFF_LINES[tone]}\nThe ${brandName} Team`;
}

function buildBody(ctx: ResolvedBrief): string {
  const blocks: string[] = [];
  blocks.push(GREETINGS[ctx.tone]);
  blocks.push(`${ensureSentence(ctx.topicFull)} ${LEADS[ctx.objective][ctx.tone]}`);

  if (ctx.points.length > 0) {
    blocks.push(
      `${HIGHLIGHT_INTROS[ctx.tone]}\n${ctx.points.map((point) => `• ${point}`).join('\n')}`,
    );
    blocks.push(HELP_LINES[ctx.tone]);
  } else {
    blocks.push(SUPPORT_BASE[ctx.objective]);
    blocks.push(HELP_LINES[ctx.tone]);
  }

  blocks.push(CLOSINGS[ctx.objective][ctx.tone]);
  blocks.push(signoffFor(ctx.tone, ctx.brand));
  return blocks.join('\n\n');
}

/* ------------------------------------------------------------------ */
/* Public generation APIs                                              */
/* ------------------------------------------------------------------ */

export function generateDraft(brief: WriterBrief, brandName: string): WriterResult {
  const ctx = resolveBrief(brief, brandName);
  return {
    subjectLines: buildSubjectLines(ctx),
    preheader: PREHEADERS[ctx.tone](ctx),
    headline: HEADLINES[ctx.objective][ctx.tone],
    body: buildBody(ctx),
    ctaLabel: ctx.ctaLabel,
    ctaSuggestions: ctx.ctaSuggestions,
    tone: ctx.tone,
  };
}

export function generateSubjectLines(brief: WriterBrief, brandName: string): string[] {
  return buildSubjectLines(resolveBrief(brief, brandName));
}

export function suggestCampaignName(brief: WriterBrief): string {
  const topic = cleanText(brief.topic);
  return topic ? capFirst(deriveShortTopic(topic)) : 'New campaign';
}

export const SAMPLE_BRIEF: WriterBrief = {
  objective: 'promotion',
  topic: 'Our Winter Edit is here — 20% off cozy essentials through Sunday.',
  audience: 'our newsletter subscribers',
  keyPoints: [
    'The Slow Morning Set — House Blend, a stoneware dripper, and a simple brew guide.',
    'The Fireside Duo — dark roast and small-batch cocoa, made for sharing.',
    'Use code WINTER20 at checkout before Sunday at midnight.',
  ].join('\n'),
  tone: 'friendly',
  ctaGoal: 'Shop the Winter Edit',
};

/* ------------------------------------------------------------------ */
/* Refinement: tone rules                                              */
/* ------------------------------------------------------------------ */

type Rule = [RegExp, string];

const EXPAND_CONTRACTIONS: Rule[] = [
  [/\bcan't\b/gi, 'cannot'],
  [/\bwon't\b/gi, 'will not'],
  [/\bdon't\b/gi, 'do not'],
  [/\bdoesn't\b/gi, 'does not'],
  [/\bisn't\b/gi, 'is not'],
  [/\baren't\b/gi, 'are not'],
  [/\bwe're\b/gi, 'we are'],
  [/\byou're\b/gi, 'you are'],
  [/\bthey're\b/gi, 'they are'],
  [/\bwe've\b/gi, 'we have'],
  [/\byou've\b/gi, 'you have'],
  [/\bwe'll\b/gi, 'we will'],
  [/\byou'll\b/gi, 'you will'],
  [/\bwe'd\b/gi, 'we would'],
  [/\byou'd\b/gi, 'you would'],
  [/\bit's\b/gi, 'it is'],
  [/\bthat's\b/gi, 'that is'],
  [/\bthere's\b/gi, 'there is'],
  [/\bwhat's\b/gi, 'what is'],
  [/\bhere's\b/gi, 'here is'],
  [/\blet's\b/gi, 'let us'],
  [/\bI'm\b/g, 'I am'],
];

const REWRITE_RULES: Record<Tone, Rule[]> = {
  professional: [
    [/\bhey\b/gi, 'Hello'],
    [/\bHi\b/g, 'Hello'],
    ...EXPAND_CONTRACTIONS,
    [/\bThanks so much\b/gi, 'Thank you'],
    [/\bThanks\b/gi, 'Thank you'],
    [/\bjust hit reply\b/gi, 'simply reply'],
    [/\bchip in\b/gi, 'contribute'],
    [/\bawesome\b/gi, 'excellent'],
    [/\bhuge\b/gi, 'substantial'],
  ],
  conversational: [
    [/\bHello\b/g, 'Hey'],
    [/\bwe are\b/gi, "we're"],
    [/\byou are\b/gi, "you're"],
    [/\bthey are\b/gi, "they're"],
    [/\bdo not\b/gi, "don't"],
    [/\bdoes not\b/gi, "doesn't"],
    [/\bis not\b/gi, "isn't"],
    [/\bcannot\b/gi, "can't"],
    [/\bcan not\b/gi, "can't"],
    [/\bwill not\b/gi, "won't"],
    [/\byou will\b/gi, "you'll"],
    [/\bwe will\b/gi, "we'll"],
    [/\bwe have\b/gi, "we've"],
    [/\byou have\b/gi, "you've"],
    [/\bit is\b/gi, "it's"],
    [/\bthat is\b/gi, "that's"],
    [/\bthere is\b/gi, "there's"],
    [/\bwhat is\b/gi, "what's"],
    [/\bhere is\b/gi, "here's"],
    [/\bI am\b/g, "I'm"],
    [/\bwe would\b/gi, "we'd"],
    [/\bThank you\b/g, 'Thanks'],
    [/\bHowever,\s+/gi, 'That said, '],
    [/\bTherefore,\s+/gi, 'So, '],
    [/\bIn addition,\s+/gi, 'Plus, '],
  ],
  persuasive: [
    [/\bwe think\b/gi, 'we know'],
    [/\bwe hope\b/gi, 'we know'],
    [/\bwe believe\b/gi, 'we know'],
    [/\bif you have any questions(?: at all)?,\s*just hit reply\b/gi, 'Have questions? Just reply'],
    [/\blearn more\b/gi, 'discover more'],
    [/\btake a look\b/gi, 'see for yourself'],
    [/\bavailable\b/gi, 'ready for you'],
    [/\btry\b/gi, 'experience'],
    [/\bcheck out\b/gi, 'discover'],
    [/\bget started\b/gi, 'claim your next step'],
  ],
  informative: [
    ...EXPAND_CONTRACTIONS,
    [/\bamazing\b/gi, 'notable'],
    [/\bawesome\b/gi, 'effective'],
    [/\bhuge\b/gi, 'significant'],
    [/\bwe are excited to\b/gi, 'we are sharing'],
    [/\bwe are thrilled to\b/gi, 'we are pleased to'],
    [/\bcan't wait to\b/gi, 'look forward to'],
    [/\bdon't miss\b/gi, 'review'],
    [/\bcheck out\b/gi, 'see'],
    [/\bgrab\b/gi, 'take'],
  ],
  friendly: [
    [/\bHello\b/g, 'Hi'],
    [/\bwe are pleased to\b/gi, "we're glad to"],
    [/\bwe are happy to\b/gi, "we're happy to"],
    [/\bwe are excited to\b/gi, "we're excited to"],
    [/\bdo not\b/gi, "don't"],
    [/\bcannot\b/gi, "can't"],
    [/\bcan not\b/gi, "can't"],
    [/\bwill not\b/gi, "won't"],
    [/\bwe will\b/gi, "we'll"],
    [/\bwe have\b/gi, "we've"],
    [/\byou will\b/gi, "you'll"],
    [/\bit is\b/gi, "it's"],
    [/\bthat is\b/gi, "that's"],
    [/\bThank you so much\b/gi, 'Thanks so much'],
    [/\bThank you\b/g, 'Thanks'],
  ],
};

const REWRITE_BRIDGES: Record<Tone, string> = {
  professional: 'Thank you for taking the time to read this update.',
  conversational: "That's the short version — reply if you have questions.",
  persuasive: 'And the best part? You can take the next step right now.',
  informative: 'Everything you need to take the next step is in one place.',
  friendly: "We're here if you need anything — just hit reply!",
};

function applyRules(text: string, rules: Rule[]): string {
  let output = text;
  rules.forEach(([pattern, replacement]) => {
    output = output.replace(pattern, (match) => {
      return /^[A-Z]/.test(match) ? capFirst(replacement) : replacement;
    });
  });
  return output;
}

function stripExclamations(text: string): string {
  return text
    .replace(/\?!/g, '?')
    .replace(/!+/g, '.')
    .replace(/\.{2,}/g, '.')
    .replace(/\.(\s*)$/gm, '.');
}

/* ------------------------------------------------------------------ */
/* Refinement: block helpers                                           */
/* ------------------------------------------------------------------ */

function splitBlocks(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);
}

function cleanupBlock(block: string): string {
  return block
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/ +([,.;:!?])/g, '$1')
    .replace(/,\s*([.!?])/g, '$1')
    .replace(/\.{2,}/g, '.')
    .trim();
}

function isBulletBlock(block: string): boolean {
  const lines = block.split('\n').filter((line) => line.trim());
  if (lines.length === 0) return false;
  const bulletLines = lines.filter((line) => /^\s*(?:•|-|\*)\s+/.test(line));
  return bulletLines.length >= Math.ceil(lines.length / 2);
}

const SIGNOFF_START =
  /^(best|warmly|thanks|thank you|cheers|talk soon|regards|sincerely|kind regards|here's to|with gratitude|all the best|take care|best regards|warm regards|fondly|yours truly)\b/i;

function isSignoffBlock(block: string): boolean {
  const trimmed = block.trim();
  const lines = trimmed.split('\n');
  const words = wordCountOf(trimmed);
  if (words > 18 || lines.length > 4) return false;
  const first = lines[0].trim();
  if (!SIGNOFF_START.test(first)) return false;
  const looksLikeClosingLine = /[,!]$/.test(first) && !/[.!?]\s+\S/.test(first.replace(/,$/, ''));
  if (looksLikeClosingLine) return true;
  return lines.length > 1 && words <= 12;
}

function ensureGreeting(blocks: string[], tone: Tone): string[] {
  const greeting = GREETINGS[tone];
  if (blocks.length === 0) return [greeting];
  const first = blocks[0].trim();
  const match = first.match(
    /^(hi|hello|hey|dear|good\s+(?:morning|afternoon|evening))\b[^,!\n]{0,50}[,!]\s*/i,
  );
  if (!match) return [greeting, ...blocks];
  const rest = first.slice(match[0].length).trim();
  const next = [...blocks];
  if (rest) {
    next.splice(0, 1, greeting, rest);
  } else {
    next[0] = greeting;
  }
  return next;
}

/* ------------------------------------------------------------------ */
/* Rewrite                                                             */
/* ------------------------------------------------------------------ */

export function rewriteBody(
  text: string,
  tone: Tone,
  _brief: WriterBrief,
  brandName: string,
): string {
  if (!text.trim()) return '';
  let blocks = splitBlocks(text);
  blocks = ensureGreeting(blocks, tone);

  let hasSignoff = isSignoffBlock(blocks[blocks.length - 1]);
  if (hasSignoff) {
    blocks[blocks.length - 1] = signoffFor(tone, brandName);
  } else {
    blocks.push(signoffFor(tone, brandName));
    hasSignoff = true;
  }

  const signoffIndex = blocks.length - 1;
  const rules = REWRITE_RULES[tone];
  const strict = tone === 'professional' || tone === 'informative';

  blocks = blocks.map((block, index) => {
    if (index === 0 || index === signoffIndex) return block;
    let next = applyRules(block, rules);
    if (strict) next = stripExclamations(next);
    return cleanupBlock(next);
  });

  const joinedLower = blocks.join('\n\n').toLowerCase();
  const bridge = REWRITE_BRIDGES[tone];
  const bridgeMarker = cleanupBlock(applyRules(bridge, rules)).slice(0, 24).toLowerCase();
  if (!joinedLower.includes(bridgeMarker)) {
    const bridgeText = cleanupBlock(strict ? stripExclamations(applyRules(bridge, rules)) : bridge);
    blocks.splice(hasSignoff ? signoffIndex : blocks.length - 1, 0, bridgeText);
  }

  const first = blocks[0].split('\n')[0].trim();
  if (!/^(hi|hello|hey)\b/i.test(first)) {
    blocks[0] = `${GREETINGS[tone]}\n${blocks[0]}`;
  }

  return blocks.map(cleanupBlock).filter(Boolean).join('\n\n');
}

/* ------------------------------------------------------------------ */
/* Shorten                                                             */
/* ------------------------------------------------------------------ */

const SHORTEN_RULES: Rule[] = [
  [/\bin order to\b/gi, 'to'],
  [/\bat this time\b/gi, 'now'],
  [/\bwe would like to\b/gi, "we'd like to"],
  [/\bwould like to\b/gi, 'want to'],
  [/\bmake sure to\b/gi, 'be sure to'],
  [/\bas soon as possible\b/gi, 'soon'],
  [/\bplease do not hesitate to\b/gi, 'feel free to'],
  [/\bdo not hesitate to\b/gi, 'feel free to'],
  [/\ba member of our team\b/gi, 'our team'],
  [/\beverything you need to know\b/gi, 'the details'],
  [/\bwe wanted to\b/gi, 'we'],
  [/\bjust a quick note to\b/gi, ''],
  [/\breally\b\s*/gi, ''],
  [/\bvery\b\s*/gi, ''],
  [/\bactually\b\s*/gi, ''],
  [/\bsimply\b\s*/gi, ''],
  [/\bin addition,?\s*/gi, 'also '],
  [/\bwith that in mind,?\s*/gi, 'so '],
  [/\bin the event that\b/gi, 'if'],
  [/\bfor the purpose of\b/gi, 'for'],
  [/\bhas the ability to\b/gi, 'can'],
  [/\btake a moment to\b/gi, ''],
  [/\bwhat you need to know\b/gi, 'the details'],
];

const SIGNAL_RE =
  /(button below|\d|%|\bcode\b|\btoday\b|\bnow\b|\bfree\b|\bends?\b|\bdeadline\b|\breply\b|\brsvp\b|\bregister\b|\bdonate\b|\border\b|\bshop\b|\bsave\b|\bspot\b|\bgift\b|\boffer\b|\blink\b|\bgoal\b)/gi;

function signalScore(text: string): number {
  const matches = text.match(SIGNAL_RE);
  return matches ? matches.length : 0;
}

function trimWordsSmart(line: string, maxWords: number): string {
  const clean = line.trim();
  if (wordCountOf(clean) <= maxWords) return clean;

  const dashParts = clean.split(/\s+—\s+/);
  if (dashParts.length > 1 && wordCountOf(dashParts[0]) >= 3) {
    return stripEnd(dashParts[0]);
  }

  const colonIndex = clean.indexOf(': ');
  if (colonIndex > 0 && wordCountOf(clean.slice(0, colonIndex)) >= 3) {
    return stripEnd(clean.slice(0, colonIndex));
  }

  const words = clean.split(/\s+/);
  const prefix = words.slice(0, maxWords).join(' ');
  const lastComma = prefix.lastIndexOf(',');
  if (lastComma > prefix.length * 0.45) {
    return stripEnd(prefix.slice(0, lastComma));
  }
  return stripEnd(words.slice(0, maxWords - 1).join(' '));
}

function trimBulletBlock(block: string, maxWords: number): string {
  return block
    .split('\n')
    .map((line) => {
      const match = line.match(/^(\s*(?:•|-|\*)\s+)(.*)$/);
      if (!match) return trimWordsSmart(line, maxWords);
      return `${match[1]}${trimWordsSmart(match[2], maxWords)}`;
    })
    .join('\n');
}

function splitSentences(paragraph: string): string[] {
  return paragraph
    .split(/(?<=[.!?…])\s+(?=[A-Z0-9"“'•])/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function capitalizeBlockStarts(block: string): string {
  return block
    .split('\n')
    .map((line) => {
      const match = line.match(/^(\s*(?:•|-|\*)\s+)?([a-z])(.*)$/);
      if (!match) return line;
      return `${match[1] ?? ''}${match[2].toUpperCase()}${match[3]}`;
    })
    .join('\n');
}

export function shortenBody(text: string): string {
  if (!text.trim()) return '';
  const originalWords = wordCountOf(text);
  if (originalWords <= 24) return text.trim();

  let blocks = splitBlocks(text).map((block) => cleanupBlock(applyRules(block, SHORTEN_RULES)));
  blocks = blocks.map(capitalizeBlockStarts);

  const greetingIdx = /^(hi|hello|hey|dear|good\s+(morning|afternoon|evening))\b/i.test(blocks[0])
    ? 0
    : -1;
  const signoffIdx = isSignoffBlock(blocks[blocks.length - 1]) ? blocks.length - 1 : -1;
  const bulletFlags = blocks.map(isBulletBlock);
  const bodyIndices = blocks
    .map((_, index) => index)
    .filter((index) => index !== greetingIdx && index !== signoffIdx && !bulletFlags[index]);
  const firstBody = bodyIndices[0];
  const lastBody = bodyIndices[bodyIndices.length - 1];

  for (let i = 0; i < blocks.length; i += 1) {
    if (bulletFlags[i]) blocks[i] = trimBulletBlock(blocks[i], 14);
  }

  blocks = blocks.map((block, index) => {
    if (index === greetingIdx || index === signoffIdx || bulletFlags[index]) return block;
    const sentences = splitSentences(block);
    if (sentences.length <= 1) return block;
    const last = sentences[sentences.length - 1];
    const firstIsLeadIn = wordCountOf(sentences[0]) <= 4 || /\?$/.test(sentences[0]);
    const kept = [firstIsLeadIn ? last : sentences[0]];
    if (!firstIsLeadIn && sentences.length >= 3 && signalScore(last) > 0 && last !== kept[0]) {
      kept.push(last);
    }
    return cleanupBlock(kept.join(' '));
  });

  const wordsNow = () => wordCountOf(blocks.filter(Boolean).join(' '));

  const dropInterior = (threshold: number) => {
    const candidates = bodyIndices
      .filter((index) => index !== firstBody && index !== lastBody && blocks[index])
      .sort((a, b) => {
        const scoreDiff = signalScore(blocks[a]) - signalScore(blocks[b]);
        if (scoreDiff !== 0) return scoreDiff;
        return wordCountOf(blocks[b]) - wordCountOf(blocks[a]);
      });
    while (candidates.length > 0 && wordsNow() / originalWords > threshold) {
      const index = candidates.shift();
      if (index !== undefined) blocks[index] = '';
    }
  };

  dropInterior(0.72);

  if (wordsNow() / originalWords > 0.7) {
    for (let i = 0; i < blocks.length; i += 1) {
      if (bulletFlags[i] && blocks[i]) blocks[i] = trimBulletBlock(blocks[i], 9);
    }
  }

  dropInterior(0.68);

  if (wordsNow() / originalWords > 0.72) {
    for (let i = 0; i < blocks.length; i += 1) {
      if (bulletFlags[i] && blocks[i]) {
        const lines = blocks[i].split('\n');
        if (lines.length > 2) blocks[i] = lines.slice(0, 2).join('\n');
      }
    }
  }

  return blocks
    .filter(Boolean)
    .map(cleanupBlock)
    .filter(Boolean)
    .join('\n\n');
}

/* ------------------------------------------------------------------ */
/* Expand                                                              */
/* ------------------------------------------------------------------ */

function expandContexts(objective: CampaignObjective, audienceLower: string): string[] {
  switch (objective) {
    case 'promotion':
      return [
        `We've kept ${audienceLower} in mind with every detail — thoughtful picks, simple choices, and no surprises at checkout.`,
        'There is no fine print to decode: each option is described clearly so you can choose with confidence.',
      ];
    case 'newsletter':
      return [
        'Think of this note as a short pause in your day: a handful of updates worth knowing and nothing you need to wade through.',
        "As always, we've kept things brief and useful — just the parts worth your time, with links to go deeper when you want.",
      ];
    case 'announcement':
      return [
        `We wanted ${audienceLower} to hear it from us first, with all the details in one clear place.`,
        "We've shared the essentials here, and we're happy to answer any questions you have.",
      ];
    case 'event':
      return [
        `We've planned the details with ${audienceLower} in mind, so all you need to do is show up and enjoy.`,
        'Everything is organized so you can plan your visit in a couple of minutes, with no guesswork.',
      ];
    case 'fundraising':
      return [
        `For ${audienceLower}, every contribution — whatever the size — moves us a little closer to the goal.`,
        'Your gift goes straight to the work, and we are glad to show you exactly how it will be used.',
      ];
    case 'retention':
      return [
        `We've thought about what would make this genuinely useful for ${audienceLower}, and we hope it feels like a helpful next step.`,
        'If you have been thinking it over, this note gives you a simple way to take the next step at your own pace.',
      ];
    default:
      return [];
  }
}

const EXPAND_BENEFITS: Record<Tone, string[]> = {
  professional: [
    'If you would like more information before deciding, simply reply to this email — we are happy to help.',
    'We appreciate your time and are glad to assist with any questions you may have.',
  ],
  conversational: [
    'And if anything is unclear, just hit reply — a real person will get back to you.',
    'No pressure and no fine print — take things at your own pace.',
  ],
  persuasive: [
    "There's no better time to act: the next step takes less than a minute, and the benefit lasts much longer.",
    'Small steps add up, and this one is easier than you might think.',
  ],
  informative: [
    'Everything you need to take the next step is in one place, with no extra paperwork or guesswork.',
    'The key facts, links, and next steps are gathered together for easy reference.',
  ],
  friendly: [
    "If you have any questions at all, just reply — we're always happy to help!",
    "We're really glad you're here — and we're happy to help whenever you need us.",
  ],
};

const PS_LINES: Record<CampaignObjective, string> = {
  promotion: "P.S. Questions before you order? Just reply — we're happy to help.",
  newsletter: 'P.S. If someone forwarded this note, you can join the list using the link in the footer.',
  announcement: "P.S. Questions about this update? Reply to this email and we'll help.",
  event: "P.S. Bringing a friend? Just forward this invitation — the more, the merrier.",
  fundraising: 'P.S. Every gift matters, and so does every share. Thank you for being part of this.',
  retention: "P.S. We're here if you need anything — just hit reply.",
};

const MATCH_STOP_WORDS = new Set([
  'about', 'all', 'also', 'and', 'any', 'are', 'as', 'at', 'be', 'been', 'but', 'by', 'can',
  'could', 'did', 'do', 'does', 'for', 'from', 'get', 'got', 'had', 'has', 'have', 'here',
  'how', 'if', 'in', 'into', 'is', 'it', 'its', 'just', 'like', 'made', 'make', 'more', 'most',
  'not', 'off', 'on', 'one', 'only', 'or', 'our', 'out', 'over', 'should', 'so', 'some', 'than',
  'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'to', 'too',
  'up', 'very', 'was', 'we', 'were', 'what', 'when', 'will', 'with', 'would', 'you', 'your',
]);

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function includesMarker(text: string, candidate: string): boolean {
  const existing = ` ${normalizeForMatch(text)} `;
  const normalizedCandidate = normalizeForMatch(candidate);
  if (!normalizedCandidate) return false;
  const words = normalizedCandidate.split(' ');
  const withoutLead = normalizedCandidate.replace(/^(?:and|so|but|plus|also|then)\s+/, '');
  const stems = [
    words.slice(0, 6).join(' '),
    withoutLead.split(' ').slice(0, 5).join(' '),
    words.slice(-5).join(' '),
  ].filter((stem) => stem.split(' ').length >= 3 && stem.length > 10);
  if (stems.some((stem) => existing.includes(` ${stem} `))) return true;

  const existingFlat = existing.trim();
  const helpHint = /\b(?:reply|unclear|questions?|assist|happy to help|glad to help|here if you need)\b/;
  if (helpHint.test(normalizedCandidate) && /\breply\b/.test(existingFlat)) return true;

  const content = [
    ...new Set(words.filter((word) => word.length > 3 && !MATCH_STOP_WORDS.has(word))),
  ];
  if (content.length >= 5) {
    const present = content.filter((word) => existingFlat.includes(word)).length;
    if (present / content.length >= 0.7) return true;
  }
  return false;
}

export function expandBody(
  text: string,
  brief: WriterBrief,
  tone: Tone,
  brandName: string,
): string {
  if (!text.trim()) return '';
  const ctx = resolveBrief(brief, brandName, tone);
  let blocks = splitBlocks(text).map(cleanupBlock);
  blocks = ensureGreeting(blocks, tone);

  const hasSignoff = isSignoffBlock(blocks[blocks.length - 1]);
  if (!hasSignoff) blocks.push(signoffFor(tone, brandName));

  const originalLower = blocks.join('\n\n').toLowerCase();
  const context = expandContexts(ctx.objective, ctx.audienceLower).find(
    (candidate) => !includesMarker(originalLower, candidate),
  );
  const benefitSource = context ? `${originalLower}\n${context}` : originalLower;
  const benefit = EXPAND_BENEFITS[tone].find(
    (candidate) => !includesMarker(benefitSource, candidate),
  );

  if (context) {
    const bodyCountBefore = blocks.length - 2;
    const insertAt = bodyCountBefore >= 1 ? 2 : 1;
    blocks.splice(insertAt, 0, context);
  }

  if (benefit) {
    const bodyCount = blocks.length - 2;
    const insertAt = bodyCount >= 2 ? blocks.length - 2 : blocks.length - 1;
    blocks.splice(insertAt, 0, benefit);
  }

  if (!context && !benefit) {
    if (!originalLower.includes('p.s.')) {
      const ps = cleanupBlock(applyRules(PS_LINES[ctx.objective], REWRITE_RULES[tone]));
      blocks.splice(blocks.length - 1, 0, ps);
    }
  }

  return blocks.map(cleanupBlock).filter(Boolean).join('\n\n');
}
