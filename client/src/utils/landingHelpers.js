export const SECTION_CATALOG = [
  { type: 'about', label: 'About the Event', defaultTitle: 'About the Event' },
  { type: 'schedule', label: 'Event Schedule', defaultTitle: 'Event Schedule' },
  { type: 'speakers', label: 'Speakers / Guests', defaultTitle: 'Speakers & Guests' },
  { type: 'sponsors', label: 'Sponsors', defaultTitle: 'Our Sponsors' },
  { type: 'venue', label: 'Venue Details', defaultTitle: 'Venue & Logistics' },
  { type: 'faq', label: 'FAQs', defaultTitle: 'Frequently Asked Questions' },
  { type: 'contact', label: 'Contact Information', defaultTitle: 'Contact Us' },
];

export const COLOR_PRESETS = [
  { name: 'Royal Blue', primary: '#2563eb', accent: '#0f172a' },
  { name: 'Emerald', primary: '#059669', accent: '#064e3b' },
  { name: 'Violet', primary: '#7c3aed', accent: '#2e1065' },
  { name: 'Crimson', primary: '#dc2626', accent: '#450a0a' },
  { name: 'Amber Gold', primary: '#d97706', accent: '#451a03' },
  { name: 'Teal', primary: '#0d9488', accent: '#134e4a' },
];

export const FONT_OPTIONS = [
  'Inter',
  'Poppins',
  'Playfair Display',
  'Roboto',
  'Merriweather',
];

export function createDefaultSection(type, event = {}) {
  const meta = SECTION_CATALOG.find((s) => s.type === type);
  const title = meta?.defaultTitle || 'Section';
  const id = `sec-${type}-${Date.now().toString(36)}`;

  switch (type) {
    case 'about':
      return { id, type, title, enabled: true, data: { content: event.description || '' } };
    case 'schedule':
      return {
        id,
        type,
        title,
        enabled: true,
        data: { items: [{ time: '10:00 AM', title: 'Opening Keynote', speaker: '', description: '' }] },
      };
    case 'speakers':
      return {
        id,
        type,
        title,
        enabled: true,
        data: { items: [] },
      };
    case 'sponsors':
      return {
        id,
        type,
        title,
        enabled: true,
        data: { items: [] },
      };
    case 'venue':
      return {
        id,
        type,
        title,
        enabled: true,
        data: {
          mode: event.mode || 'offline',
          venue: event.venue || '',
          instructions: '',
        },
      };
    case 'faq':
      return {
        id,
        type,
        title,
        enabled: true,
        data: { items: [{ question: 'Is registration free?', answer: 'Yes, all passes are free.' }] },
      };
    case 'contact':
      return {
        id,
        type,
        title,
        enabled: true,
        data: {
          organizerName: event.organizerName || '',
          email: event.contactEmail || '',
          phone: event.contactPhone || '',
        },
      };
    default:
      return { id, type, title, enabled: true, data: {} };
  }
}

export function moveArrayItem(list, index, direction) {
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= list.length) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  copy.splice(targetIndex, 0, moved);
  return copy;
}

/**
 * Return high-contrast text color (#0f172a or #ffffff) for a given hex background.
 */
export function getContrastTextColor(hexColor = '#2563eb') {
  const clean = String(hexColor || '').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;

  if (!/^[0-9A-Fa-f]{6}$/.test(full)) return '#ffffff';

  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;

  return luminance > 0.62 ? '#0f172a' : '#ffffff';
}
