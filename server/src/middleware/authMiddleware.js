import mongoose from 'mongoose';
import Organization from '../models/Organization.js';
import Event from '../models/Event.js';
import { verifyOrgToken } from '../utils/authUtils.js';

/**
 * Extract JWT from HTTP-only cookie or Authorization header, verify it,
 * and attach the active Organization document to req.org and req.orgId.
 */
export async function verifyOrgAuth(req, res, next) {
  try {
    const bearerHeader = req.headers.authorization;
    const bearerToken =
      bearerHeader && bearerHeader.startsWith('Bearer ')
        ? bearerHeader.slice(7).trim()
        : null;
    const token = req.cookies?.token || bearerToken;

    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    const decoded = verifyOrgToken(token);
    if (!decoded?.orgId || decoded.role !== 'organization') {
      return res.status(401).json({ message: 'Invalid authentication token.' });
    }

    const org = await Organization.findById(decoded.orgId);
    if (!org) {
      return res.status(401).json({ message: 'Organization account not found.' });
    }

    if (!org.isActive) {
      return res.status(403).json({
        message: 'Your organization account has been deactivated. Contact platform support.',
      });
    }

    req.org = org;
    req.orgId = org._id;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Session expired or invalid. Please log in again.' });
    }
    return next(err);
  }
}

/**
 * Server-side multi-tenant isolation guard:
 * ensures the requested event (:id) exists and belongs to the authenticated organization.
 */
export async function verifyEventOwnership(req, res, next) {
  try {
    const eventId = req.params.id;
    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID format.' });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    if (!event.organizationId.equals(req.orgId)) {
      return res.status(403).json({
        message: 'Forbidden: you do not have permission to access this event.',
      });
    }

    req.event = event;
    return next();
  } catch (err) {
    return next(err);
  }
}
