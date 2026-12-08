import crypto from 'crypto';

/**
 * Convert an event title into a URL-safe lowercase slug.
 */
export function slugifyTitle(title) {
  const base = String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return base || 'event';
}

/**
 * Generate a unique readable slug against the Event collection.
 */
export async function generateUniqueSlug(title, EventModel, excludeEventId = null) {
  const baseSlug = slugifyTitle(title);
  let candidate = baseSlug;
  let attempts = 0;

  while (attempts < 10) {
    const query = { slug: candidate };
    if (excludeEventId) {
      query._id = { $ne: excludeEventId };
    }
    const existing = await EventModel.findOne(query).select('_id');
    if (!existing) {
      return candidate;
    }
    attempts += 1;
    const suffix = crypto.randomBytes(2).toString('hex');
    candidate = `${baseSlug}-${suffix}`;
  }

  return `${baseSlug}-${Date.now().toString(36)}`;
}

/**
 * Create sensible default landingConfig for a newly created event
 * so all 7 required sections are ready in the Landing Page Builder.
 */
export function buildDefaultLandingConfig({
  title,
  description,
  bannerUrl = '',
  venue = '',
  mode = 'offline',
  organizerName = '',
  contactEmail = '',
  contactPhone = '',
}) {
  return {
    templateId: 'modern',
    theme: {
      primaryColor: '#2563eb',
      accentColor: '#0f172a',
      fontFamily: 'Inter',
    },
    hero: {
      heading: title || 'Upcoming Event',
      subheading: description ? description.slice(0, 160) : '',
      bannerUrl,
      highlights: [],
    },
    sections: [
      {
        id: 'sec-about',
        type: 'about',
        title: 'About the Event',
        enabled: true,
        data: { content: description || '' },
      },
      {
        id: 'sec-schedule',
        type: 'schedule',
        title: 'Event Schedule',
        enabled: true,
        data: { items: [] },
      },
      {
        id: 'sec-speakers',
        type: 'speakers',
        title: 'Speakers / Guests',
        enabled: true,
        data: { items: [] },
      },
      {
        id: 'sec-sponsors',
        type: 'sponsors',
        title: 'Sponsors',
        enabled: false,
        data: { items: [] },
      },
      {
        id: 'sec-venue',
        type: 'venue',
        title: 'Venue Details',
        enabled: true,
        data: {
          mode,
          venue,
          instructions: '',
        },
      },
      {
        id: 'sec-faq',
        type: 'faq',
        title: 'FAQs',
        enabled: true,
        data: { items: [] },
      },
      {
        id: 'sec-contact',
        type: 'contact',
        title: 'Contact Information',
        enabled: true,
        data: {
          organizerName,
          email: contactEmail,
          phone: contactPhone,
        },
      },
    ],
  };
}

/**
 * Default starter fields for the Dynamic Registration Form Builder.
 */
export function buildDefaultFormSchema() {
  return [
    {
      id: 'field-full-name',
      label: 'Full Name',
      type: 'short_text',
      required: true,
      placeholder: 'Enter your full name',
      options: [],
    },
    {
      id: 'field-email',
      label: 'Email Address',
      type: 'email',
      required: true,
      placeholder: 'you@example.com',
      options: [],
    },
    {
      id: 'field-phone',
      label: 'Phone Number',
      type: 'phone',
      required: true,
      placeholder: '+91 9876543210',
      options: [],
    },
  ];
}
