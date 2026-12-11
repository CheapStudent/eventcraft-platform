import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import TicketCategory from '../models/TicketCategory.js';
import { toPublicUploadPath } from '../middleware/uploadMiddleware.js';
import {
  buildDefaultFormSchema,
  buildDefaultLandingConfig,
  generateUniqueSlug,
} from '../utils/eventUtils.js';
import {
  createEventSchema,
  eventStatusSchema,
  formatZodError,
  landingConfigSchema,
  ticketsConfigSchema,
  updateEventSchema,
  updateFormSchema,
} from '../utils/validators.js';

function extractMediaPaths(req) {
  const bannerFile = req.files?.banner?.[0];
  const logoFile = req.files?.logo?.[0];
  return {
    bannerUrl: bannerFile ? toPublicUploadPath(bannerFile.filename) : undefined,
    logoUrl: logoFile ? toPublicUploadPath(logoFile.filename) : undefined,
  };
}

/**
 * POST /api/events
 * Create a new draft event for the authenticated organization.
 */
export async function createEvent(req, res, next) {
  try {
    const parsed = createEventSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    const data = parsed.data;
    const media = extractMediaPaths(req);
    const slug = await generateUniqueSlug(data.title, Event);

    const bannerUrl = media.bannerUrl ?? (req.body.bannerUrl || '');
    const logoUrl = media.logoUrl ?? (req.body.logoUrl || '');

    const event = await Event.create({
      ...data,
      organizationId: req.orgId,
      slug,
      bannerUrl,
      logoUrl,
      status: 'draft',
      landingConfig: buildDefaultLandingConfig({
        title: data.title,
        description: data.description,
        bannerUrl,
        venue: data.venue,
        mode: data.mode,
        organizerName: data.organizerName,
        contactEmail: data.contactEmail,
        contactPhone: data.contactPhone,
      }),
      formSchema: buildDefaultFormSchema(),
    });

    return res.status(201).json({
      message: 'Event created successfully.',
      event,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/events/:id
 * Fetch a single event owned by the organization along with its ticket categories.
 */
export async function getEventById(req, res, next) {
  try {
    const ticketCategories = await TicketCategory.find({ eventId: req.event._id })
      .sort({ createdAt: 1 })
      .lean();

    return res.status(200).json({
      event: req.event,
      ticketCategories,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/events/:id
 * Update basic details and optional media of an organization-owned event.
 */
export async function updateEvent(req, res, next) {
  try {
    const parsed = updateEventSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    const updates = { ...parsed.data };
    const media = extractMediaPaths(req);
    if (media.bannerUrl) updates.bannerUrl = media.bannerUrl;
    if (media.logoUrl) updates.logoUrl = media.logoUrl;

    // Smart Lock (Option A): protect schedule, venue, organizer, and media while published/closed/cancelled
    if (req.event.status !== 'draft') {
      const existingDate = req.event.eventDate
        ? new Date(req.event.eventDate).toISOString().slice(0, 10)
        : '';
      const incomingDate = updates.eventDate
        ? new Date(updates.eventDate).toISOString().slice(0, 10)
        : existingDate;

      const lockedFieldChanged =
        Boolean(media.bannerUrl || media.logoUrl) ||
        (updates.eventDate !== undefined && incomingDate !== existingDate) ||
        (updates.startTime !== undefined && updates.startTime !== req.event.startTime) ||
        (updates.endTime !== undefined && updates.endTime !== req.event.endTime) ||
        (updates.mode !== undefined && updates.mode !== req.event.mode) ||
        (updates.venue !== undefined && updates.venue !== req.event.venue) ||
        (updates.organizerName !== undefined &&
          updates.organizerName !== req.event.organizerName) ||
        (updates.contactEmail !== undefined &&
          updates.contactEmail !== req.event.contactEmail) ||
        (updates.contactPhone !== undefined &&
          updates.contactPhone !== (req.event.contactPhone || ''));

      if (lockedFieldChanged) {
        return res.status(400).json({
          message:
            'Schedule, venue, organizer details, and media are locked while the event is published. Unpublish to Draft first.',
        });
      }

      // Apply only allowed non-locked fields
      const allowedUpdates = {};
      if (updates.title !== undefined) allowedUpdates.title = updates.title;
      if (updates.category !== undefined) allowedUpdates.category = updates.category;
      if (updates.description !== undefined) allowedUpdates.description = updates.description;

      Object.assign(req.event, allowedUpdates);
      await req.event.save();

      return res.status(200).json({
        message: 'Event updated successfully.',
        event: req.event,
      });
    }

    // Validate combined startTime & endTime if only one was modified
    const effectiveStart = updates.startTime ?? req.event.startTime;
    const effectiveEnd = updates.endTime ?? req.event.endTime;
    if (effectiveEnd <= effectiveStart) {
      return res.status(400).json({
        message: 'End time must be after start time',
        fieldErrors: { endTime: 'End time must be after start time' },
      });
    }

    Object.assign(req.event, updates);
    await req.event.save();

    return res.status(200).json({
      message: 'Event updated successfully.',
      event: req.event,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/events/:id/tickets
 * Configure event maxCapacity, registration dates, and ticket categories.
 */
export async function updateEventTickets(req, res, next) {
  try {
    const parsed = ticketsConfigSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    const { maxCapacity, regStartDate, regEndDate, categories } = parsed.data;
    const existingCategories = await TicketCategory.find({ eventId: req.event._id });
    const existingMap = new Map(existingCategories.map((c) => [String(c._id), c]));

    const totalBooked = existingCategories.reduce((sum, c) => sum + c.bookedCount, 0);
    if (maxCapacity < totalBooked) {
      return res.status(400).json({
        message: `Maximum capacity (${maxCapacity}) cannot be less than already booked seats (${totalBooked}).`,
      });
    }

    const retainedIds = new Set();
    for (const cat of categories) {
      if (cat._id && existingMap.has(cat._id)) {
        const existing = existingMap.get(cat._id);
        if (cat.quantity < existing.bookedCount) {
          return res.status(400).json({
            message: `Category "${cat.name}" quantity (${cat.quantity}) cannot be less than already booked seats (${existing.bookedCount}).`,
          });
        }
        retainedIds.add(cat._id);
      }
    }

    // Prevent deleting a category that already has registrations
    for (const existing of existingCategories) {
      const idStr = String(existing._id);
      if (!retainedIds.has(idStr) && existing.bookedCount > 0) {
        return res.status(400).json({
          message: `Cannot remove "${existing.name}" because ${existing.bookedCount} registration(s) already use it.`,
        });
      }
    }

    // Remove unused unbooked categories
    const idsToDelete = existingCategories
      .filter((c) => !retainedIds.has(String(c._id)))
      .map((c) => c._id);

    if (idsToDelete.length > 0) {
      await TicketCategory.deleteMany({ _id: { $in: idsToDelete }, eventId: req.event._id });
    }

    // Upsert categories in input order
    const savedCategories = [];
    for (const cat of categories) {
      if (cat._id && existingMap.has(cat._id)) {
        const doc = existingMap.get(cat._id);
        doc.name = cat.name;
        doc.description = cat.description || '';
        doc.quantity = cat.quantity;
        await doc.save();
        savedCategories.push(doc);
      } else {
        const created = await TicketCategory.create({
          eventId: req.event._id,
          name: cat.name,
          description: cat.description || '',
          quantity: cat.quantity,
          bookedCount: 0,
        });
        savedCategories.push(created);
      }
    }

    req.event.maxCapacity = maxCapacity;
    req.event.regStartDate = regStartDate;
    req.event.regEndDate = regEndDate;
    await req.event.save();

    return res.status(200).json({
      message: 'Ticket configuration saved successfully.',
      event: req.event,
      ticketCategories: savedCategories,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/events/:id/landing
 * Save customized landing page configuration (theme, hero, ordered sections).
 */
export async function updateLandingConfig(req, res, next) {
  try {
    const parsed = landingConfigSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    req.event.landingConfig = parsed.data;
    if (typeof req.event.markModified === 'function') {
      req.event.markModified('landingConfig');
    }
    await req.event.save();

    return res.status(200).json({
      message: 'Landing page saved successfully.',
      event: req.event,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/events/:id/form
 * Save customized dynamic registration form fields for an event.
 */
export async function updateFormSchemaHandler(req, res, next) {
  try {
    const parsed = updateFormSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    const seenIds = new Set();
    for (const field of parsed.data.fields) {
      if (seenIds.has(field.id)) {
        return res.status(400).json({
          message: `Duplicate field id "${field.id}" is not allowed.`,
        });
      }
      seenIds.add(field.id);
    }

    req.event.formSchema = parsed.data.fields;
    if (typeof req.event.markModified === 'function') {
      req.event.markModified('formSchema');
    }
    await req.event.save();

    return res.status(200).json({
      message: 'Registration form saved successfully.',
      event: req.event,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/events/:id/status
 * Publish, unpublish (draft), close registrations, or cancel an event.
 */
export async function updateEventStatus(req, res, next) {
  try {
    const parsed = eventStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    const nextStatus = parsed.data.status;

    if (nextStatus === 'published') {
      const ticketCount = await TicketCategory.countDocuments({ eventId: req.event._id });
      if (ticketCount === 0) {
        return res.status(400).json({
          message: 'Please configure at least one ticket category before publishing.',
        });
      }
      if (!req.event.formSchema || req.event.formSchema.length === 0) {
        return res.status(400).json({
          message: 'Please add at least one registration form field before publishing.',
        });
      }
    }

    req.event.status = nextStatus;
    await req.event.save();

    return res.status(200).json({
      message: `Event status updated to ${nextStatus}.`,
      event: req.event,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/events/:id
 * Delete an owned event along with its ticket categories and registrations.
 */
export async function deleteEvent(req, res, next) {
  try {
    await Promise.all([
      Registration.deleteMany({ eventId: req.event._id }),
      TicketCategory.deleteMany({ eventId: req.event._id }),
      Event.deleteOne({ _id: req.event._id }),
    ]);

    return res.status(200).json({
      message: 'Event deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}
