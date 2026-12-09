/**
 * Escape a single CSV cell per RFC 4180 and neutralize spreadsheet formula prefixes (=, @).
 */
export function escapeCsvCell(rawValue) {
  if (rawValue === null || rawValue === undefined) {
    return '';
  }

  let str = Array.isArray(rawValue) ? rawValue.join('; ') : String(rawValue);
  if (str.startsWith('=') || str.startsWith('@')) {
    str = `'${str}`;
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Convert populated Registration documents and event formSchema into a CSV string.
 */
export function formatRegistrationsToCSV(registrations = [], formSchema = []) {
  const fixedHeaders = [
    'Registration ID',
    'Participant Name',
    'Email',
    'Phone',
    'Ticket Category',
    'Registered At',
  ];

  const dynamicHeaders = formSchema.map((f) => f.label);
  const headerRow = [...fixedHeaders, ...dynamicHeaders].map(escapeCsvCell).join(',');

  const rows = registrations.map((reg) => {
    const fixedValues = [
      reg.registrationCode || '',
      reg.participantName || '',
      reg.participantEmail || '',
      reg.participantPhone || '',
      reg.ticketCategoryId?.name || reg.ticketCategoryName || '',
      reg.createdAt ? new Date(reg.createdAt).toISOString() : '',
    ];

    const responses = reg.responses && typeof reg.responses === 'object' ? reg.responses : {};
    const dynamicValues = formSchema.map((field) => responses[field.id] ?? '');

    return [...fixedValues, ...dynamicValues].map(escapeCsvCell).join(',');
  });

  return [headerRow, ...rows].join('\r\n');
}
