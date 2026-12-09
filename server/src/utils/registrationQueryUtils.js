import mongoose from 'mongoose';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Build a safe MongoDB filter query for event participants.
 */
export function buildRegistrationFilterQuery({
  eventId,
  search = '',
  ticketCategoryId = '',
  fromDate = '',
  toDate = '',
}) {
  const query = { eventId };

  const trimmedSearch = String(search || '').trim();
  if (trimmedSearch) {
    const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
    query.$or = [
      { participantName: regex },
      { participantEmail: regex },
      { participantPhone: regex },
      { registrationCode: regex },
    ];
  }

  if (ticketCategoryId && mongoose.isValidObjectId(ticketCategoryId)) {
    query.ticketCategoryId = new mongoose.Types.ObjectId(ticketCategoryId);
  }

  if (fromDate || toDate) {
    const dateFilter = {};
    if (fromDate) {
      const start = new Date(fromDate);
      if (!Number.isNaN(start.getTime())) {
        start.setHours(0, 0, 0, 0);
        dateFilter.$gte = start;
      }
    }
    if (toDate) {
      const end = new Date(toDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        dateFilter.$lte = end;
      }
    }
    if (Object.keys(dateFilter).length > 0) {
      query.createdAt = dateFilter;
    }
  }

  return query;
}
