import mongoose from 'mongoose';
import Event from '../models/Event.js';
import TicketCategory from '../models/TicketCategory.js';
import Registration from '../models/Registration.js';
import {
  extractParticipantSummary,
  validateDynamicResponses,
} from '../utils/formValidator.js';
import {
  computeRegistrationAvailability,
  generateRegistrationCode,
} from '../utils/publicEventUtils.js';
import { generateTicketQRCode } from '../utils/qrAndChartUtils.js';
import { sendRegistrationConfirmationEmail } from '../utils/mailer.js';

/**
 * GET /api/public/events/:slug
 * Fetch a published/closed/cancelled event with live ticket seat counts (no login required).
 */
export async function getPublicEventBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const event = await Event.findOne({ slug })
      .populate('organizationId', 'name logoUrl description isActive')
      .lean();

    if (!event || event.status === 'draft' || event.organizationId?.isActive === false) {
      return res.status(404).json({ message: 'Event not found or not published yet.' });
    }

    const categories = await TicketCategory.find({ eventId: event._id })
      .sort({ createdAt: 1 })
      .lean();

    const availability = computeRegistrationAvailability(event, categories);

    return res.status(200).json({
      event,
      availability,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/public/events/:slug/register
 * Validate dynamic responses, atomically reserve a seat, save registration, and send email.
 */
export async function registerForPublicEvent(req, res, next) {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const { ticketCategoryId, responses } = req.body || {};

    if (!mongoose.isValidObjectId(ticketCategoryId)) {
      return res.status(400).json({ message: 'Please select a valid ticket category.' });
    }

    const event = await Event.findOne({ slug })
      .populate('organizationId', 'name isActive')
      .lean();

    if (!event || event.status === 'draft' || event.organizationId?.isActive === false) {
      return res.status(404).json({ message: 'Event not found or unavailable.' });
    }

    const categories = await TicketCategory.find({ eventId: event._id }).lean();
    const availability = computeRegistrationAvailability(event, categories);

    if (!availability.isOpen) {
      return res.status(409).json({
        message: availability.closedMessage || 'Registrations are currently closed.',
        closedReason: availability.closedReason,
      });
    }

    // Validate all dynamic form fields server-side
    const validation = validateDynamicResponses(event.formSchema || [], responses);
    if (!validation.valid) {
      const firstErr = Object.values(validation.fieldErrors)[0] || 'Invalid form inputs.';
      return res.status(400).json({
        message: firstErr,
        fieldErrors: validation.fieldErrors,
      });
    }

    // Atomically increment bookedCount only if seats remain in the selected category
    const updatedCategory = await TicketCategory.findOneAndUpdate(
      {
        _id: ticketCategoryId,
        eventId: event._id,
        $expr: { $lt: ['$bookedCount', '$quantity'] },
      },
      { $inc: { bookedCount: 1 } },
      { new: true }
    );

    if (!updatedCategory) {
      return res.status(409).json({
        message: 'Selected ticket category is sold out or invalid.',
      });
    }

    // Verify event-wide maxCapacity wasn't exceeded concurrently
    const totalAgg = await TicketCategory.aggregate([
      { $match: { eventId: event._id } },
      { $group: { _id: null, totalBooked: { $sum: '$bookedCount' } } },
    ]);
    const totalBookedNow = totalAgg[0]?.totalBooked || 0;

    if (event.maxCapacity && totalBookedNow > event.maxCapacity) {
      await TicketCategory.updateOne(
        { _id: updatedCategory._id },
        { $inc: { bookedCount: -1 } }
      );
      return res.status(409).json({
        message: 'Event has reached its maximum registration limit.',
      });
    }

    const summary = extractParticipantSummary(
      event.formSchema || [],
      validation.sanitized,
      req.body
    );

    const registrationCode = generateRegistrationCode();

    let registration;
    try {
      registration = await Registration.create({
        registrationCode,
        eventId: event._id,
        ticketCategoryId: updatedCategory._id,
        participantName: summary.participantName,
        participantEmail: summary.participantEmail || 'not-provided@participant.local',
        participantPhone: summary.participantPhone,
        responses: validation.sanitized,
      });
    } catch (createErr) {
      // Roll back seat reservation if DB write fails
      await TicketCategory.updateOne(
        { _id: updatedCategory._id },
        { $inc: { bookedCount: -1 } }
      );
      throw createErr;
    }

    const qrCodeDataUrl = await generateTicketQRCode({
      registrationCode,
      eventName: event.title,
      ticketCategoryName: updatedCategory.name,
      participantName: registration.participantName,
      participantEmail: registration.participantEmail,
      participantPhone: registration.participantPhone,
    });

    const emailStatus = await sendRegistrationConfirmationEmail({
      to: summary.participantEmail,
      participantName: summary.participantName,
      event,
      ticketCategoryName: updatedCategory.name,
      registrationCode,
    });

    return res.status(201).json({
      message: 'Registration confirmed!',
      registration: {
        _id: registration._id,
        registrationCode: registration.registrationCode,
        participantName: registration.participantName,
        participantEmail: registration.participantEmail,
        participantPhone: registration.participantPhone,
        ticketCategoryName: updatedCategory.name,
        qrCodeDataUrl,
        createdAt: registration.createdAt,
      },
      eventSummary: {
        title: event.title,
        slug: event.slug,
        eventDate: event.eventDate,
        startTime: event.startTime,
        endTime: event.endTime,
        mode: event.mode,
        venue: event.venue,
        organizerName: event.organizerName,
        contactEmail: event.contactEmail,
      },
      emailStatus,
    });
  } catch (err) {
    return next(err);
  }
}
