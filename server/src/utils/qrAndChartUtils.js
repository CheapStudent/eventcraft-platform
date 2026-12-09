import QRCode from 'qrcode';

/**
 * Generate a PNG data URL QR code encoding registration verification data.
 */
export async function generateTicketQRCode({
  registrationCode,
  eventSlug,
  ticketCategoryName,
}) {
  const payload = JSON.stringify({
    code: registrationCode,
    event: eventSlug,
    ticket: ticketCategoryName,
  });

  return QRCode.toDataURL(payload, {
    width: 240,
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
