import type {
  Campaign,
  CampaignContent,
  CampaignMetrics,
  Contact,
  ContactCategory,
  Settings,
  SubscriptionStatus,
} from '../types';
import { DEFAULT_FOOTER_NOTE, DEFAULT_SETTINGS } from '../lib/catalog';
import { offsetISO } from '../lib/utils';
import { TEMPLATES, cloneTemplate, getDefaultTemplate } from './templates';

/* ------------------------------------------------------------------ */
/* Contacts                                                            */
/* ------------------------------------------------------------------ */

type ContactSeed = [
  name: string,
  email: string,
  organization: string,
  category: ContactCategory,
  status: SubscriptionStatus,
  tags: string[],
];

const CONTACT_SEED: ContactSeed[] = [
  ['Elena Vasquez', 'elena@lindenandco.com', 'Linden & Co.', 'Customers', 'subscribed', ['newsletter', 'vip', 'local']],
  ['Marcus Chen', 'marcus@chendesign.studio', 'Chen Design Studio', 'Customers', 'subscribed', ['newsletter', 'workshops']],
  ['Priya Nair', 'priya@nairdental.com', 'Nair Family Dental', 'Customers', 'subscribed', ['newsletter', 'wholesale']],
  ['Tomás Rivera', 'tomas@riverabikes.com', 'Rivera Bikes', 'Customers', 'subscribed', ['vip', 'local']],
  ['Grace Okafor', 'grace@okaforinteriors.com', 'Okafor Interiors', 'Customers', 'subscribed', ['newsletter', 'events']],
  ['Ben Whitaker', 'ben@whitakerandsons.com', 'Whitaker & Sons', 'Customers', 'subscribed', ['wholesale', 'newsletter']],
  ['Sofia Lindqvist', 'sofia@studiolindqvist.com', 'Studio Lindqvist', 'Customers', 'subscribed', ['newsletter', 'events']],
  ['Daniel Park', 'daniel@parkdentalgroup.com', 'Park Dental Group', 'Customers', 'unsubscribed', ['newsletter']],
  ['Aisha Bello', 'aisha@bellobakery.com', 'Bello Bakery', 'Customers', 'subscribed', ['local', 'wholesale']],
  ["Liam O'Connor", 'liam@oconnorbooks.com', "O'Connor Books", 'Customers', 'subscribed', ['newsletter', 'events']],

  ['Hannah Meyer', 'hannah@meyerarchitects.com', 'Meyer Architects', 'Prospects', 'subscribed', ['new-lead', 'workshops']],
  ['Jordan Ellis', 'jordan@ellisfitness.com', 'Ellis Fitness', 'Prospects', 'pending', ['new-lead']],
  ['Camille Dubois', 'camille@maison-dubois.com', 'Maison Dubois', 'Prospects', 'subscribed', ['newsletter', 'wholesale']],
  ['Noah Williams', 'noah@williamshardware.com', 'Williams Hardware', 'Prospects', 'subscribed', ['new-lead', 'local']],
  ['Mei Tanaka', 'mei@tanakaceramics.com', 'Tanaka Ceramics', 'Prospects', 'subscribed', ['new-lead', 'events']],
  ['Oliver Grant', 'oliver@grantconsulting.com', 'Grant Consulting', 'Prospects', 'unsubscribed', ['new-lead']],
  ['Isabel Moreno', 'isabel@morenoflowers.com', 'Moreno Flowers', 'Prospects', 'subscribed', ['new-lead', 'workshops', 'local']],

  ['Margaret Wilson', 'margaret@wilsonfoundation.org', 'Wilson Foundation', 'Donors', 'subscribed', ['fundraising', 'recurring']],
  ['Samuel Adeyemi', 'samuel@adeyemilegal.com', 'Adeyemi Legal', 'Donors', 'subscribed', ['fundraising', 'vip']],
  ['Clara Jensen', 'clara@jensenrealty.com', 'Jensen Realty', 'Donors', 'subscribed', ['fundraising', 'events']],
  ['Victor Huang', 'victor@huangcapital.com', 'Huang Capital', 'Donors', 'subscribed', ['fundraising', 'recurring']],
  ['Nadia Hassan', 'nadia@hassanfund.org', 'Hassan Community Fund', 'Donors', 'subscribed', ['fundraising', 'partners']],
  ['Peter Novak', 'peter@novaktrust.com', 'Novak Family Trust', 'Donors', 'pending', ['fundraising']],

  ['Ruby Santos', 'ruby@neighborhoodarts.org', 'Neighborhood Arts', 'Volunteers', 'subscribed', ['volunteer', 'events']],
  ['Ethan Brooks', 'ethan@brookslandscaping.com', 'Brooks Landscaping', 'Volunteers', 'subscribed', ['volunteer', 'local']],
  ['Fatima Al-Sayed', 'fatima@greenroots.org', 'Green Roots Collective', 'Volunteers', 'subscribed', ['volunteer', 'fundraising']],
  ['Leo Martin', 'leo@martintutoring.com', 'Martin Tutoring', 'Volunteers', 'subscribed', ['volunteer', 'workshops']],
  ['Zoe Carter', 'zoe@carterstudio.com', 'Carter Studio', 'Volunteers', 'subscribed', ['volunteer', 'events']],
  ['Jamal Thompson', 'jamal@thompsoncatering.com', 'Thompson Catering', 'Volunteers', 'unsubscribed', ['volunteer']],

  ['Ava Mitchell', 'ava@mitchellpr.com', 'Mitchell PR', 'Partners', 'subscribed', ['partners', 'events']],
  ['Lucas Ferreira', 'lucas@ferreiraroasters.com', 'Ferreira Roasters', 'Partners', 'subscribed', ['partners', 'wholesale']],
  ['Chloe Laurent', 'chloe@laurenthospitality.com', 'Laurent Hospitality', 'Partners', 'subscribed', ['partners', 'events']],
  ['Ryan Patel', 'ryan@patelpackaging.com', 'Patel Packaging', 'Partners', 'subscribed', ['partners', 'wholesale']],
  ['Nia Robinson', 'nia@robinsonmedia.com', 'Robinson Media', 'Partners', 'pending', ['partners']],

  ['Arthur Bell', 'arthur@alderstreetlibrary.org', 'Alder Street Library', 'Community', 'subscribed', ['local', 'events']],
  ['Ines Costa', 'ines@alderstreetneighbors.org', 'Alder Street Neighbors', 'Community', 'subscribed', ['local', 'volunteer']],
  ['Felix Wagner', 'felix@wagnerbakery.com', 'Wagner Bakery', 'Community', 'subscribed', ['local', 'newsletter']],
  ['Yara Haddad', 'yara@haddadstudio.com', 'Haddad Studio', 'Community', 'subscribed', ['local', 'events', 'workshops']],
];

export function buildSeedContacts(): Contact[] {
  return CONTACT_SEED.map(([name, email, organization, category, status, tags], index) => ({
    id: `con-${String(index + 1).padStart(3, '0')}`,
    name,
    email,
    organization,
    category,
    status,
    tags,
    joinedAt: offsetISO(-(240 - index * 5)),
  }));
}

/* ------------------------------------------------------------------ */
/* Campaigns                                                           */
/* ------------------------------------------------------------------ */

function templateContent(templateId: string, overrides: Partial<CampaignContent>): CampaignContent {
  const template = getDefaultTemplate(templateId) ?? TEMPLATES[0];
  return { ...template.content, ...overrides };
}

function isoHoursAgo(hours: number, now = new Date()): string {
  return new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString();
}

export function buildSeedCampaigns(now: Date = new Date()): Campaign[] {
  const footer = DEFAULT_FOOTER_NOTE;

  const autumnLaunch: Campaign = {
    id: 'cmp-autumn-launch',
    name: 'Autumn Blend Launch',
    objective: 'promotion',
    status: 'completed',
    audience: { type: 'all' },
    scheduledDate: offsetISO(-112, now),
    scheduledTime: '09:00',
    subject: 'Meet the Autumn Blend: our coziest roast yet',
    preheader: 'Notes of maple, toasted pecan, and a little nostalgia — now in limited batches.',
    templateId: 'tpl-product',
    content: templateContent('tpl-product', {
      eyebrow: 'New from the roastery',
      headline: 'Fall is officially in the cup.',
      body: `Hi {{first_name}},

The Autumn Blend is back — and this year it's our coziest roast yet. Think maple syrup, toasted pecan, and a smooth finish that tastes like your favorite sweater feels.

• Tasting notes — maple, toasted pecan, and a soft cocoa finish.
• How to brew — lovely as drip, pour-over, or a rich, spiced latte.
• Roasted fresh — in small batches every Tuesday and shipped within 48 hours.

Bags are limited to 300 this season, and our first batch is already halfway out the door. Bring home a little warmth.`,
      imageUrl: '/images/product.jpg',
      imageAlt: 'Three kraft coffee bags with blank labels and a brass scoop',
      ctaLabel: 'Shop the Autumn Blend',
      ctaUrl: 'https://fernandfield.example/autumn-blend',
      secondaryHeading: 'A blend made for the season',
      secondaryBody:
        'We spent the summer cupping more than forty lots to find the right balance of sweetness and body. The result is a medium roast that feels made for cool mornings — comforting, never heavy.',
      accentColor: '#A27A3B',
      footerNote: footer,
    }),
    metrics: { delivered: 29, opens: 13, clicks: 3, unsubscribes: 0 },
    createdAt: isoHoursAgo(3100, now),
    updatedAt: isoHoursAgo(960, now),
  };

  const octoberNewsletter: Campaign = {
    id: 'cmp-october-newsletter',
    name: 'October Fieldnote: Community at the Counter',
    objective: 'newsletter',
    status: 'completed',
    audience: { type: 'all' },
    scheduledDate: offsetISO(-74, now),
    scheduledTime: '08:30',
    subject: 'October at the counter: new beans and a thank-you',
    preheader: "A busy month, a new single origin, and the people who make our corner feel like home.",
    templateId: 'tpl-newsletter',
    content: templateContent('tpl-newsletter', { footerNote: footer }),
    metrics: { delivered: 31, opens: 17, clicks: 4, unsubscribes: 0 },
    createdAt: isoHoursAgo(2000, now),
    updatedAt: isoHoursAgo(480, now),
  };

  const gardenAppeal: Campaign = {
    id: 'cmp-garden-appeal',
    name: 'Year-End Garden Appeal',
    objective: 'fundraising',
    status: 'completed',
    audience: { type: 'all' },
    scheduledDate: offsetISO(-46, now),
    scheduledTime: '10:00',
    subject: 'Help us grow 5,000 more meals this season',
    preheader: 'A $25 gift turns an empty lot into a neighborhood harvest.',
    templateId: 'tpl-fundraising',
    content: templateContent('tpl-fundraising', { footerNote: footer }),
    metrics: { delivered: 30, opens: 14, clicks: 4, unsubscribes: 1 },
    createdAt: isoHoursAgo(1300, now),
    updatedAt: isoHoursAgo(290, now),
  };

  const makersMarket: Campaign = {
    id: 'cmp-makers-market',
    name: "Holiday Makers Market — You're Invited",
    objective: 'event',
    status: 'completed',
    audience: { type: 'all' },
    scheduledDate: offsetISO(-19, now),
    scheduledTime: '09:00',
    subject: "You're invited: Holiday Makers Market on Saturday",
    preheader: 'Local makers, warm drinks, and a first look at our holiday blends.',
    templateId: 'tpl-event',
    content: templateContent('tpl-event', { footerNote: footer }),
    metrics: { delivered: 31, opens: 18, clicks: 5, unsubscribes: 0 },
    createdAt: isoHoursAgo(700, now),
    updatedAt: isoHoursAgo(70, now),
  };

  const regularsThankYou: Campaign = {
    id: 'cmp-regulars-thankyou',
    name: 'A Small Thank You to Our Regulars',
    objective: 'retention',
    status: 'completed',
    audience: { type: 'all' },
    scheduledDate: offsetISO(-6, now),
    scheduledTime: '09:15',
    subject: 'A small thank-you from all of us',
    preheader: 'A note of thanks, a free drink on your next visit, and a peek behind the counter.',
    templateId: 'tpl-appreciation',
    content: templateContent('tpl-appreciation', { footerNote: footer }),
    metrics: { delivered: 30, opens: 16, clicks: 3, unsubscribes: 0 },
    createdAt: isoHoursAgo(400, now),
    updatedAt: isoHoursAgo(48, now),
  };

  const newYearReset: Campaign = {
    id: 'cmp-new-year-reset',
    name: 'New Year Reset: 15% Off Starter Kits',
    objective: 'promotion',
    status: 'scheduled',
    audience: { type: 'category', value: 'Customers' },
    scheduledDate: offsetISO(5, now),
    scheduledTime: '09:00',
    subject: 'Start the year slow: 15% off starter kits',
    preheader: 'Everything you need for a better morning ritual — until January 10.',
    templateId: 'tpl-promotion',
    content: templateContent('tpl-promotion', {
      eyebrow: 'The New Year Reset · Limited time',
      headline: '15% off your slowest, best mornings.',
      body: `Hi {{first_name}},

The New Year Reset is here: everything you need to build a morning ritual you actually look forward to. For one week only, take 15% off our Starter Kits.

• The Slow Morning Kit — our House Blend, a stoneware dripper, and a simple brew guide.
• The Espresso Starter — a bag of Night Owl espresso, a tamper, and a milk pitcher.
• The Try-It-All Set — three 4oz bags to taste your way through the roastery.

Use code RESET15 at checkout. The offer ends January 10, or when the kits sell out — whichever comes first.`,
      ctaLabel: 'Shop the Starter Kits',
      ctaUrl: 'https://fernandfield.example/starter-kits',
      secondaryHeading: 'Why a starter kit?',
      secondaryBody:
        'A good morning ritual should feel simple, not like a new hobby. Each kit comes with the tools we use behind the bar and a one-page guide to getting the most from your first brew.',
      accentColor: '#A5573A',
      footerNote: footer,
    }),
    createdAt: isoHoursAgo(150, now),
    updatedAt: isoHoursAgo(1, now),
  };

  const januaryFieldnote: Campaign = {
    id: 'cmp-january-fieldnote',
    name: 'January Fieldnote: Small Rituals',
    objective: 'newsletter',
    status: 'scheduled',
    audience: { type: 'all' },
    scheduledDate: offsetISO(12, now),
    scheduledTime: '08:30',
    subject: 'Small rituals for a brighter January',
    preheader: "New beans, a reader Q&A, and what's brewing this month.",
    templateId: 'tpl-newsletter',
    content: templateContent('tpl-newsletter', { footerNote: footer }),
    createdAt: isoHoursAgo(140, now),
    updatedAt: isoHoursAgo(7, now),
  };

  const welcomeCampaign: Campaign = {
    id: 'cmp-welcome',
    name: 'Welcome to Fern & Field',
    objective: 'retention',
    status: 'draft',
    audience: { type: 'tag', value: 'new-lead' },
    scheduledDate: offsetISO(18, now),
    scheduledTime: '10:00',
    subject: 'Welcome to Fern & Field — your first cup starts here',
    preheader: 'A quick hello, a brewing tip, and a little treat for your first order.',
    templateId: 'tpl-welcome',
    content: templateContent('tpl-welcome', { footerNote: footer }),
    createdAt: isoHoursAgo(90, now),
    updatedAt: isoHoursAgo(22, now),
  };

  const springWholesale: Campaign = {
    id: 'cmp-spring-wholesale',
    name: 'Wholesale Partners: Spring Preview',
    objective: 'announcement',
    status: 'draft',
    audience: { type: 'category', value: 'Partners' },
    scheduledDate: null,
    scheduledTime: '09:00',
    subject: 'First look: our spring wholesale lineup',
    preheader: 'Early access for our wholesale partners — preview the spring list before it goes live.',
    templateId: 'tpl-product',
    content: templateContent('tpl-product', {
      eyebrow: 'For our wholesale partners',
      headline: 'A first look at the spring lineup.',
      body: `Hi {{first_name}},

Spring planning starts now, and we wanted our wholesale partners to see the new lineup before anyone else. We've added three seasonal coffees and a simpler way to build your opening order.

• Three new single origins — a bright washed Ethiopia, a balanced Colombia, and a lively Guatemala.
• Updated case sizes — 5lb bags and 12x12oz cases, both available for every roast.
• Better order windows — place your spring order by February 15 to lock in current pricing.

We're proud to keep pricing steady again this year, even with higher green coffee costs. Thank you for growing with us.`,
      imageUrl: '/images/product.jpg',
      imageAlt: 'Three kraft coffee bags with blank labels and a brass scoop',
      ctaLabel: 'View the wholesale line sheet',
      ctaUrl: 'https://fernandfield.example/wholesale',
      secondaryHeading: "Let's plan your spring menu",
      secondaryBody:
        "Our wholesale team is happy to arrange a tasting box or help you choose a house blend. Reply to this email and we'll set up a time.",
      accentColor: '#3F624C',
      footerNote:
        "You're receiving this because you're a wholesale partner of Fern & Field. No longer want these emails? Unsubscribe anytime.",
    }),
    createdAt: isoHoursAgo(80, now),
    updatedAt: isoHoursAgo(3, now),
  };

  return [
    autumnLaunch,
    octoberNewsletter,
    gardenAppeal,
    makersMarket,
    regularsThankYou,
    newYearReset,
    januaryFieldnote,
    welcomeCampaign,
    springWholesale,
  ];
}

/* ------------------------------------------------------------------ */
/* Full initial state                                                  */
/* ------------------------------------------------------------------ */

export function buildInitialState(): {
  campaigns: Campaign[];
  contacts: Contact[];
  templates: typeof TEMPLATES;
  settings: Settings;
} {
  return {
    campaigns: buildSeedCampaigns(),
    contacts: buildSeedContacts(),
    templates: TEMPLATES.map(cloneTemplate),
    settings: { ...DEFAULT_SETTINGS },
  };
}

export type { CampaignMetrics };
