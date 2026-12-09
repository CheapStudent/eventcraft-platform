import QRCode from 'qrcode';

/**
 * Build a clean, human-readable digital ticket text encoded inside the QR code
 * so any mobile camera or QR scanner displays full visitor & ticket details offline.
 */
export function buildTicketQRText({
  registrationCode,
  eventName,
  ticketCategoryName,
  participantName,
  participantEmail,
  participantPhone,
}) {
  return [
    'EventCraft Ticket',
    `Ticket ID: ${registrationCode || 'N/A'}`,
    `Event: ${eventName || 'Event'}`,
    `Ticket Type: ${ticketCategoryName || 'General'}`,
    `Name: ${participantName || 'Participant'}`,
    `Email: ${participantEmail || 'N/A'}`,
    `Mobile: ${participantPhone || 'N/A'}`,
  ].join('\n');
}

/**
 * Generate a PNG data URL QR code encoding visitor & ticket verification details.
 */
export async function generateTicketQRCode(details) {
  const payload = buildTicketQRText(details);

  return QRCode.toDataURL(payload, {
    width: 260,
    margin: 2,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

/**
 * Group registration timestamps into sorted daily counts [{ date: 'YYYY-MM-DD', count }].
 */
export function aggregateRegistrationsByDay(registrations = []) {
  const counts = new Map();

  for (const reg of registrations) {
    if (!reg?.createdAt) continue;
    const d = new Date(reg.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    const dayKey = d.toISOString().slice(0, 10);
    counts.set(dayKey, (counts.get(dayKey) || 0) + 1);
  }

  return Array.from(counts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));
}
