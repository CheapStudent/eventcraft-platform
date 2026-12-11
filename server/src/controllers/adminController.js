import mongoose from 'mongoose';
import AdminUser from '../models/AdminUser.js';
import Event from '../models/Event.js';
import Organization from '../models/Organization.js';
import Registration from '../models/Registration.js';
import {
  comparePassword,
  getAuthCookieOptions,
  hashPassword,
  signAdminToken,
} from '../utils/authUtils.js';
import { formatZodError, loginSchema } from '../utils/validators.js';

/**
 * Seed a default platform admin account from env (or safe fallback) if none exists.
 */
export async function ensureSeededAdmin() {
  const existingCount = await AdminUser.countDocuments();
  if (existingCount > 0) return;

  const email = (process.env.ADMIN_EMAIL || 'admin@eventcraft.local').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || 'Admin@123456';
  const passwordHash = await hashPassword(password);

  await AdminUser.create({
    email,
    passwordHash,
    name: 'Platform Admin',
  });
}

/** POST /api/admin/login */
export async function adminLogin(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    await ensureSeededAdmin();

    const { email, password } = parsed.data;
    const admin = await AdminUser.findOne({ email }).select('+passwordHash');
    if (!admin) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    const valid = await comparePassword(password, admin.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    const token = signAdminToken(admin._id);
    res.cookie('adminToken', token, getAuthCookieOptions());

    return res.status(200).json({
      message: 'Admin logged in successfully.',
      token,
      admin: admin.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/** POST /api/admin/logout */
export function adminLogout(_req, res) {
  res.clearCookie('adminToken', {
    ...getAuthCookieOptions(),
    maxAge: 0,
  });
  return res.status(200).json({ message: 'Admin logged out.' });
}

/** GET /api/admin/me */
export function getAdminMe(req, res) {
  return res.status(200).json({ admin: req.admin.toJSON() });
}

/** GET /api/admin/overview */
export async function getPlatformOverview(_req, res, next) {
  try {
    const [organizations, events, totalRegistrations, regByEvent] = await Promise.all([
      Organization.find().sort({ createdAt: -1 }).lean(),
      Event.find()
        .sort({ createdAt: -1 })
        .populate('organizationId', 'name email isActive')
        .lean(),
      Registration.countDocuments(),
      Registration.aggregate([{ $group: { _id: '$eventId', count: { $sum: 1 } } }]),
    ]);

    const regMap = new Map(regByEvent.map((r) => [String(r._id), r.count]));
    const eventCountByOrg = new Map();

    for (const ev of events) {
      const orgKey = String(ev.organizationId?._id || ev.organizationId);
      eventCountByOrg.set(orgKey, (eventCountByOrg.get(orgKey) || 0) + 1);
    }

    const enrichedOrgs = organizations.map((org) => ({
      ...org,
      eventCount: eventCountByOrg.get(String(org._id)) || 0,
    }));

    const enrichedEvents = events.map((ev) => ({
      ...ev,
      registrationCount: regMap.get(String(ev._id)) || 0,
    }));

    return res.status(200).json({
      stats: {
        totalOrganizations: organizations.length,
        activeOrganizations: organizations.filter((o) => o.isActive).length,
        totalEvents: events.length,
        publishedEvents: events.filter((e) => e.status === 'published').length,
        totalRegistrations,
      },
      organizations: enrichedOrgs,
      events: enrichedEvents,
    });
  } catch (err) {
    return next(err);
  }
}

/** PATCH /api/admin/orgs/:id/toggle */
export async function toggleOrganizationActive(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid organization ID.' });
    }

    const org = await Organization.findById(id);
    if (!org) {
      return res.status(404).json({ message: 'Organization not found.' });
    }

    org.isActive = !org.isActive;
    await org.save();

    return res.status(200).json({
      message: `Organization ${org.isActive ? 'activated' : 'deactivated'}.`,
      organization: org.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/** PATCH /api/admin/events/:id/takedown */
export async function takedownEvent(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid event ID.' });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    const nextStatus = req.body?.status === 'draft' ? 'draft' : 'cancelled';
    event.status = nextStatus;
    await event.save();

    return res.status(200).json({
      message:
        nextStatus === 'cancelled'
          ? 'Event taken down successfully.'
          : 'Event restored to draft.',
      event,
    });
  } catch (err) {
    return next(err);
  }
}
