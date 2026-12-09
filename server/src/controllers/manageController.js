import Registration from '../models/Registration.js';
import TicketCategory from '../models/TicketCategory.js';
import { computeRegistrationAvailability } from '../utils/publicEventUtils.js';
import { aggregateRegistrationsByDay } from '../utils/qrAndChartUtils.js';
import { formatRegistrationsToCSV } from '../utils/csvExporter.js';
import { buildRegistrationFilterQuery } from '../utils/registrationQueryUtils.js';

/**
 * GET /api/events/:id/manage
 * Returns per-event registration stats, per-ticket breakdown, and remaining seats.
 */
export async function getEventManagementStats(req, res, next) {
  try {
    const [categories, regDocs] = await Promise.all([
      TicketCategory.find({ eventId: req.event._id }).sort({ createdAt: 1 }).lean(),
      Registration.find({ eventId: req.event._id }).select('createdAt').lean(),
    ]);

    const availability = computeRegistrationAvailability(req.event, categories);
    const registrationsOverTime = aggregateRegistrationsByDay(regDocs);

    return res.status(200).json({
      event: req.event,
      stats: {
        totalRegistrations: regDocs.length,
        maxCapacity: req.event.maxCapacity,
        remainingSeats: availability.overallRemainingSeats,
        categories: availability.categories,
        registrationsOverTime,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/events/:id/registrations
 * Returns filtered participants list (search by name/email/phone, filter by category & date).
 */
export async function getEventRegistrations(req, res, next) {
  try {
    const { search, ticketCategoryId, fromDate, toDate } = req.query;
    const query = buildRegistrationFilterQuery({
      eventId: req.event._id,
      search,
      ticketCategoryId,
      fromDate,
      toDate,
    });

    const registrations = await Registration.find(query)
      .sort({ createdAt: -1 })
      .populate('ticketCategoryId', 'name')
      .lean();

    const formatted = registrations.map((reg) => ({
      ...reg,
      ticketCategoryName: reg.ticketCategoryId?.name || 'General',
    }));

    return res.status(200).json({
      registrations: formatted,
      total: formatted.length,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/events/:id/registrations/export
 * Export matching participants (or all participants) as a downloadable CSV file.
 */
export async function exportEventRegistrationsCSV(req, res, next) {
  try {
    const { search, ticketCategoryId, fromDate, toDate } = req.query;
    const query = buildRegistrationFilterQuery({
      eventId: req.event._id,
      search,
      ticketCategoryId,
      fromDate,
      toDate,
    });

    const registrations = await Registration.find(query)
      .sort({ createdAt: -1 })
      .populate('ticketCategoryId', 'name')
      .lean();

    const csv = formatRegistrationsToCSV(registrations, req.event.formSchema || []);
    const filename = `${req.event.slug || 'event'}-participants.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csv);
  } catch (err) {
    return next(err);
  }
}
