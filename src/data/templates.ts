import type { EmailTemplate } from '../types';

export const TEMPLATES: EmailTemplate[] = [
  {
    id: 'tpl-newsletter',
    name: 'Business Newsletter',
    description: 'A calm monthly roundup with a lead story, quick highlights, and a soft call to action.',
    category: 'Newsletter',
    objective: 'newsletter',
    subject: 'Small rituals for a brighter month',
    preheader: "New beans, a reader Q&A, and what's brewing this month.",
    content: {
      eyebrow: 'The Monthly Fieldnote',
      headline: 'Small rituals, brighter mornings.',
      body: `Hi {{first_name}},

A new month has a way of making everything feel like a clean page. This month, we're sharing a few small rituals from our roastery that make the shortest days feel a little warmer.

• The 4-minute morning: Grind fresh, pour slow, and take the first cup by the window. No phone, no rush.
• A new bean on the bar: Our limited La Libertad brings notes of cocoa, orange peel, and brown sugar.
• Community corner: Our Saturday cupping is back. Come taste, ask questions, and meet your neighbors.

Stop by the roastery this week, or brew along at home. Either way, we're glad you're here.`,
      imageUrl: '/images/newsletter.jpg',
      imageAlt: 'A cup of coffee, an open notebook, and a small plant by a window',
      ctaLabel: 'Browse this month’s picks',
      ctaUrl: 'https://fernandfield.example/monthly-picks',
      secondaryHeading: 'Behind the roast',
      secondaryBody:
        'Every bag is roasted in small batches on Tuesdays and shipped within 48 hours — so what lands on your doorstep is as fresh as what we pour at the bar.',
      accentColor: '#3F624C',
      footerNote:
        'You received this note because you joined the Fieldnote list. No longer want these emails? Unsubscribe anytime.',
    },
  },
  {
    id: 'tpl-promotion',
    name: 'Promotional Announcement',
    description: 'A focused seasonal offer with clear reasons to buy and a firm deadline.',
    category: 'Promotion',
    objective: 'promotion',
    subject: 'A little gift for you: 20% off the Winter Edit',
    preheader: 'Warmers for the season, ready to ship. Ends Sunday at midnight.',
    content: {
      eyebrow: 'The Winter Edit · Limited time',
      headline: '20% off the cozy essentials.',
      body: `Hi {{first_name}},

The Winter Edit is here: our favorite cold-weather pairings, bundled for slow mornings and long evenings. For one week only, take 20% off the full collection.

• The Slow Morning Set — our House Blend paired with a stoneware pour-over dripper.
• The Fireside Duo — dark roast and a small-batch cocoa, made for sharing.
• The Gift of Good Mornings — a three-month coffee subscription, wrapped and ready.

Use code WINTER20 at checkout. The offer ends Sunday at midnight, or when the shelves empty — whichever comes first.`,
      imageUrl: '/images/promo.jpg',
      imageAlt: 'A coffee bag, pour-over dripper, and a small wrapped gift on a cream surface',
      ctaLabel: 'Shop the Winter Edit',
      ctaUrl: 'https://fernandfield.example/winter-edit',
      secondaryHeading: 'Why we made it',
      secondaryBody:
        'We asked our regulars what they reach for when the temperature drops. This collection is the answer: fewer, better pieces that make every morning feel like a small occasion.',
      accentColor: '#A5573A',
      footerNote:
        'You received this note because you joined the Fieldnote list. No longer want these emails? Unsubscribe anytime.',
    },
  },
  {
    id: 'tpl-welcome',
    name: 'Welcome Email',
    description: 'A warm first hello that sets expectations and gives new subscribers a reason to act.',
    category: 'Lifecycle',
    objective: 'retention',
    subject: 'Welcome to Fern & Field — your first cup starts here',
    preheader: 'A quick hello, a brewing tip, and a little treat for your first order.',
    content: {
      eyebrow: 'Welcome to the table',
      headline: "We're so glad you found us.",
      body: `Hi {{first_name}},

Welcome to Fern & Field. We're a small team roasting small-batch coffee in Portland, and we believe a great morning doesn't need to be complicated.

Here's what you can expect from us: honest coffee, a new Fieldnote in your inbox once a month, and first word on seasonal releases. No noise, no daily sales — just the good stuff.

To get you started, here's 10% off your first order with code HELLO10. And if you ever want a hand choosing a roast, just reply to this email. A real person will answer.`,
      imageUrl: '/images/welcome.jpg',
      imageAlt: 'A barista pouring latte art into a stoneware cup',
      ctaLabel: 'Explore the roasts',
      ctaUrl: 'https://fernandfield.example/roasts',
      secondaryHeading: 'Not sure where to start?',
      secondaryBody:
        "Tell us how you brew at home and we'll point you to your best match. The House Blend is a favorite for drip and pour-over; Night Owl is for anyone who likes it bold.",
      accentColor: '#3F624C',
      footerNote:
        "You're receiving this because you signed up for Fern & Field updates. No longer want these emails? Unsubscribe anytime.",
    },
  },
  {
    id: 'tpl-appreciation',
    name: 'Customer Appreciation',
    description: 'A genuine thank-you note with a small reward and space for your community story.',
    category: 'Lifecycle',
    objective: 'retention',
    subject: 'A small thank-you from all of us',
    preheader: 'A note of thanks, a free drink on your next visit, and a peek behind the counter.',
    content: {
      eyebrow: 'From our team to you',
      headline: 'Thank you for being part of our story.',
      body: `Hi {{first_name}},

Some milestones deserve a proper thank-you. This year, you helped us roast more than 12,000 bags, welcome hundreds of new faces to the bar, and keep our little corner of Alder Street buzzing.

We don't take that for granted. So on your next visit, your first drink is on us. Just show this email at the counter — no strings, no app, no fuss.

From everyone at the roastery: thank you for choosing small, local, and made-with-care. Here's to many more mornings together.`,
      imageUrl: '/images/thanks.jpg',
      imageAlt: 'Hands holding a warm mug with heart latte art',
      ctaLabel: 'Find your next favorite',
      ctaUrl: 'https://fernandfield.example/menu',
      secondaryHeading: 'A small ask',
      secondaryBody:
        'Know someone who would love our coffee? Forward this note. A friendly introduction is the nicest compliment you can give us.',
      accentColor: '#6E8A6B',
      footerNote:
        'You received this note because you are part of the Fern & Field community. No longer want these emails? Unsubscribe anytime.',
    },
  },
  {
    id: 'tpl-event',
    name: 'Event Invitation',
    description: 'An inviting event email with the essentials, a simple RSVP, and useful visitor notes.',
    category: 'Event',
    objective: 'event',
    subject: "You're invited: Holiday Makers Market on Saturday",
    preheader: 'Local makers, warm drinks, and a first look at our holiday blends.',
    content: {
      eyebrow: "You're invited",
      headline: 'Holiday Makers Market at the roastery.',
      body: `Hi {{first_name}},

This Saturday, our roastery becomes a neighborhood market. Join us from 10am to 4pm for a day of local makers, warm drinks, and a first taste of our holiday blend.

• Meet 12 local makers — ceramics, candles, prints, and small-batch treats.
• Sip the holiday menu — spiced lattes, mulled cider, and fresh pour-overs.
• Make something — a wreath-making corner for all ages starts at 11am.

Entry is free, and the first 50 guests will take home a bag of our holiday blend. Bring a friend, bring a tote, and come hungry.`,
      imageUrl: '/images/event.jpg',
      imageAlt: 'A warmly lit indoor market table with ceramics, candles, and gifts',
      ctaLabel: 'Save your spot',
      ctaUrl: 'https://fernandfield.example/makers-market',
      secondaryHeading: 'Good to know',
      secondaryBody:
        'The market is indoors and family-friendly. Parking is limited on Alder Street, so walking, biking, or the Number 15 bus is your best bet. Well-behaved dogs on leashes are welcome.',
      accentColor: '#A27A3B',
      footerNote:
        'You received this invitation because you subscribed to Fern & Field updates. No longer want these emails? Unsubscribe anytime.',
    },
  },
  {
    id: 'tpl-fundraising',
    name: 'Nonprofit Fundraising Appeal',
    description: 'A story-led appeal that shows the need, explains each gift, and asks with confidence.',
    category: 'Fundraising',
    objective: 'fundraising',
    subject: "Help us grow 5,000 more meals this season",
    preheader: 'A $25 gift turns an empty lot into a neighborhood harvest.',
    content: {
      eyebrow: 'Year-end appeal',
      headline: "Let's grow something that lasts.",
      body: `Hi {{first_name}},

Behind the fence on Alder Street, something is growing. This year, neighbors, volunteers, and a handful of donated seeds turned an empty lot into a half-acre community garden. Together, we grew and shared 3,200 pounds of fresh produce.

Now we're ready for the next season — and we need your help to get there.

• $25 plants a family bed for a full season.
• $60 funds a week of summer youth workshops.
• $150 helps us expand the watering system to five new plots.

Every gift stays in the neighborhood. Can you help us reach our $12,000 goal before December 31?`,
      imageUrl: '/images/fundraising.jpg',
      imageAlt: 'Hands planting seedlings in a raised community garden bed',
      ctaLabel: 'Donate to the garden',
      ctaUrl: 'https://fernandfield.example/garden-appeal',
      secondaryHeading: 'Where your gift goes',
      secondaryBody:
        'Our community garden is a volunteer-led 501(c)(3) nonprofit. Every dollar goes directly to seeds, tools, and stipends for our youth apprentices. Gifts are tax-deductible to the fullest extent allowed by law.',
      accentColor: '#2F5142',
      footerNote:
        'You received this appeal because you support our community programs. No longer want these emails? Unsubscribe anytime.',
    },
  },
  {
    id: 'tpl-product',
    name: 'Product or Service Announcement',
    description: 'A clear launch email that introduces what is new and why it matters to your audience.',
    category: 'Product',
    objective: 'announcement',
    subject: 'Meet the Small Batch Series: three new roasts',
    preheader: 'Limited runs, bold flavors, and a first look for our newsletter family.',
    content: {
      eyebrow: 'New from the roastery',
      headline: 'Introducing the Small Batch Series.',
      body: `Hi {{first_name}},

We've been quietly cupping, tweaking, and re-roasting behind the scenes — and today we're excited to share what's been on our test bench. Meet the Small Batch Series: three limited-run coffees, each with a story worth savoring.

• La Libertad, Guatemala — bright and lively, with cocoa, orange peel, and a clean finish.
• Jabanto, Ethiopia — floral and juicy, with notes of jasmine, peach, and black tea.
• El Roble, Colombia — balanced and sweet, with caramel, red apple, and a soft spice note.

Each release is roasted in tiny quantities, so once a batch is gone, it's gone. Your first bag ships free when you order any two.`,
      imageUrl: '/images/product.jpg',
      imageAlt: 'Three kraft coffee bags with blank labels and a brass scoop',
      ctaLabel: 'Meet the Small Batch Series',
      ctaUrl: 'https://fernandfield.example/small-batch',
      secondaryHeading: 'How we chose them',
      secondaryBody:
        "Every coffee in this series comes from a farm we've visited or a partner we've worked with for years. We paid above fair-trade prices for every pound, and we're proud to put the growers' names on the bag.",
      accentColor: '#4B6169',
      footerNote:
        'You received this note because you joined the Fieldnote list. No longer want these emails? Unsubscribe anytime.',
    },
  },
  {
    id: 'tpl-followup',
    name: 'Follow-up Email',
    description: 'A gentle check-in for warm leads, with answers to common questions and a small nudge.',
    category: 'Follow-up',
    objective: 'retention',
    subject: "Still thinking it over? Here's 10% to help",
    preheader: 'A gentle nudge, a quick answer to your questions, and a little extra time.',
    content: {
      eyebrow: 'Just checking in',
      headline: 'Still thinking about your first order?',
      body: `Hi {{first_name}},

A little while ago you stopped by our shop and signed up for the Fieldnote. We wanted to check in — and make your first step a little easier.

Whether you're deciding between roasts or wondering how fresh coffee lands on your doorstep, we're here to help. Reply to this email with your questions, and a real person from our team will get back to you within one business day.

And if you'd just like to give us a try: take 10% off your first order with code WELCOME10. It's good for the next seven days — no pressure, just a little nudge.`,
      imageUrl: '/images/followup.jpg',
      imageAlt: 'A person typing on a laptop beside a cup of coffee at a wooden table',
      ctaLabel: 'Start with the House Blend',
      ctaUrl: 'https://fernandfield.example/house-blend',
      secondaryHeading: 'Two things people often ask',
      secondaryBody:
        'How fresh is it? We roast and ship every Tuesday and Thursday. Can I pause or cancel a subscription? Anytime — no fees, no phone calls, no hard feelings.',
      accentColor: '#5E6A44',
      footerNote:
        "You're receiving this note because you signed up for Fern & Field updates. No longer want these emails? Unsubscribe anytime.",
    },
  },
];

export function getDefaultTemplate(id: string): EmailTemplate | undefined {
  return TEMPLATES.find((template) => template.id === id);
}

export function cloneTemplate(template: EmailTemplate): EmailTemplate {
  return {
    ...template,
    content: { ...template.content },
  };
}
