import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import TicketCategory from '../models/TicketCategory.js';

/**
 * GET /api/dashboard
 * Returns organization-scoped event stats, upcoming/past split, and recent registrations.
 */
export async function getDashboardSummary(req, res, next) {
  try {
    const events = await Event.find({ organizationId: req.orgId })
      .sort({ eventDate: 1, createdAt: -1 })
      .lean();

    const eventIds = events.map((ev) => ev._id);

    const [categories, regCounts, recentRegs] = eventIds.length
      ? await Promise.all([
          TicketCategory.find({ eventId: { $in: eventIds } }).lean(),
          Registration.aggregate([
            { $match: { eventId: { $in: eventIds } } },
            { $group: { _id: '$eventId', count: { $sum: 1 } } },
          ]),
          Registration.find({ eventId: { $in: eventIds } })
            .sort({ createdAt: -1 })
            .limit(10)
            .populate('eventId', 'title slug')
            .populate('ticketCategoryId', 'name')
            .lean(),
        ])
      : [[], [], []];

    const regCountByEvent = new Map(
      regCounts.map((item) => [String(item._id), item.count])
    );

    const ticketCountByEvent = new Map();
    for (const cat of categories) {
      const key = String(cat.eventId);
      ticketCountByEvent.set(key, (ticketCountByEvent.get(key) || 0) + 1);
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const upcomingEvents = [];
    const pastEvents = [];
    let activeEvents = 0;
    let totalRegistrations = 0;

    for (const ev of events) {
      const key = String(ev._id);
      const registrationCount = regCountByEvent.get(key) || 0;
      const ticketCategoryCount = ticketCountByEvent.get(key) || 0;

      if (ev.status === 'published') {
        activeEvents += 1;
      }
      totalRegistrations += registrationCount;

      const enriched = {
        ...ev,
        registrationCount,
        ticketCategoryCount,
      };

      if (new Date(ev.eventDate) >= startOfToday) {
        upcomingEvents.push(enriched);
      } else {
        pastEvents.push(enriched);
      }
    }

    // Show most recent past events first
    pastEvents.reverse();

    const formattedRecent = recentRegs.map((reg) => ({
      _id: reg._id,
      registrationCode: reg.registrationCode,
      participantName: reg.participantName,
      participantEmail: reg.participantEmail,
      eventTitle: reg.eventId?.title || 'Event',
      eventId: reg.eventId?._id || null,
      ticketCategoryName: reg.ticketCategoryId?.name || 'General',
      createdAt: reg.createdAt,
    }));

    return res.status(200).json({
      stats: {
        totalEvents: events.length,
        activeEvents,
        totalRegistrations,
      },
      upcomingEvents,
      pastEvents,
      recentRegistrations: formattedRecent,
    });
  } catch (err) {
    return next(err);
  }
}
