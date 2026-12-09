import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import AdminUser from '../src/models/AdminUser.js';
import Organization from '../src/models/Organization.js';
import Event from '../src/models/Event.js';
import Registration from '../src/models/Registration.js';
import { hashPassword, signAdminToken, signOrgToken } from '../src/utils/authUtils.js';
import {
  aggregateRegistrationsByDay,
  buildTicketQRText,
  generateTicketQRCode,
} from '../src/utils/qrAndChartUtils.js';

beforeAll(() => {
  process.env.JWT_SECRET = 'test_secret_key_for_vitest_only_32chars';
  process.env.NODE_ENV = 'test';
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Unit: QR Code & Timeline Chart Helpers', () => {
  it('formats visitor and ticket details cleanly for QR payload and generates PNG data URL', async () => {
    const details = {
      registrationCode: 'REG-1234ABCD',
      eventName: 'TechFest 2027',
      ticketCategoryName: 'VIP Pass',
      participantName: 'Rahul Sharma',
      participantEmail: 'rahul@example.com',
      participantPhone: '+91 9876543210',
    };

    const text = buildTicketQRText(details);
    expect(text).toContain('Ticket ID: REG-1234ABCD');
    expect(text).toContain('Event: TechFest 2027');
    expect(text).toContain('Ticket Type: VIP Pass');
    expect(text).toContain('Name: Rahul Sharma');
    expect(text).toContain('Email: rahul@example.com');
    expect(text).toContain('Mobile: +91 9876543210');

    const url = await generateTicketQRCode(details);
    expect(url).toMatch(/^data:image\/png;base64,/);
  });

  it('aggregates registrations into sorted daily counts', () => {
    const series = aggregateRegistrationsByDay([
      { createdAt: '2027-02-02T14:00:00Z' },
      { createdAt: '2027-02-01T09:00:00Z' },
      { createdAt: '2027-02-02T18:00:00Z' },
    ]);
    expect(series).toEqual([
      { date: '2027-02-01', count: 1 },
      { date: '2027-02-02', count: 2 },
    ]);
  });
});

describe('Integration: Admin Panel APIs (Module 10 Bonus)', () => {
  it('POST /api/admin/login authenticates admin and rejects invalid password', async () => {
    const adminId = new mongoose.Types.ObjectId();
    const passwordHash = await hashPassword('Admin@123456');

    vi.spyOn(AdminUser, 'countDocuments').mockResolvedValue(1);
    vi.spyOn(AdminUser, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue({
        _id: adminId,
        email: 'admin@eventcraft.local',
        passwordHash,
        toJSON() {
          return { _id: adminId.toString(), email: 'admin@eventcraft.local' };
        },
      }),
    });

    const ok = await request(app)
      .post('/api/admin/login')
      .send({ email: 'admin@eventcraft.local', password: 'Admin@123456' });
    expect(ok.status).toBe(200);
    expect(ok.headers['set-cookie']?.[0]).toContain('adminToken=');

    vi.spyOn(AdminUser, 'findOne').mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({
        _id: adminId,
        email: 'admin@eventcraft.local',
        passwordHash,
      }),
    });
    const bad = await request(app)
      .post('/api/admin/login')
      .send({ email: 'admin@eventcraft.local', password: 'WrongPassword' });
    expect(bad.status).toBe(401);
  });

  it('GET /api/admin/overview blocks organization tokens and returns platform totals for admin', async () => {
    const orgToken = signOrgToken(new mongoose.Types.ObjectId().toString());
    const orgAttempt = await request(app)
      .get('/api/admin/overview')
      .set('Cookie', [`adminToken=${orgToken}`]);
    expect(orgAttempt.status).toBe(403);

    const adminId = new mongoose.Types.ObjectId();
    const adminToken = signAdminToken(adminId.toString());
    vi.spyOn(AdminUser, 'findById').mockResolvedValue({
      _id: adminId,
      email: 'admin@eventcraft.local',
      toJSON() {
        return { _id: adminId.toString(), email: 'admin@eventcraft.local' };
      },
    });

    const orgId = new mongoose.Types.ObjectId();
    const evId = new mongoose.Types.ObjectId();

    vi.spyOn(Organization, 'find').mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([{ _id: orgId, name: 'CodeSpark', isActive: true }]),
      }),
    });
    vi.spyOn(Event, 'find').mockReturnValue({
      sort: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue([
            { _id: evId, title: 'TechFest', slug: 'techfest', status: 'published', organizationId: { _id: orgId, name: 'CodeSpark' } },
          ]),
        }),
      }),
    });
    vi.spyOn(Registration, 'countDocuments').mockResolvedValue(42);
    vi.spyOn(Registration, 'aggregate').mockResolvedValue([{ _id: evId, count: 42 }]);

    const res = await request(app)
      .get('/api/admin/overview')
      .set('Cookie', [`adminToken=${adminToken}`]);

    expect(res.status).toBe(200);
    expect(res.body.stats.totalOrganizations).toBe(1);
    expect(res.body.stats.totalEvents).toBe(1);
    expect(res.body.stats.totalRegistrations).toBe(42);
  });

  it('PATCH /api/admin/orgs/:id/toggle and /events/:id/takedown update status', async () => {
    const adminId = new mongoose.Types.ObjectId();
    const adminToken = signAdminToken(adminId.toString());
    vi.spyOn(AdminUser, 'findById').mockResolvedValue({ _id: adminId });

    const orgId = new mongoose.Types.ObjectId();
    const orgDoc = {
      _id: orgId,
      isActive: true,
      save: vi.fn().mockResolvedValue(true),
      toJSON() {
        return { _id: orgId.toString(), isActive: this.isActive };
      },
    };
    vi.spyOn(Organization, 'findById').mockResolvedValue(orgDoc);

    const toggleRes = await request(app)
      .patch(`/api/admin/orgs/${orgId}/toggle`)
      .set('Cookie', [`adminToken=${adminToken}`]);
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.organization.isActive).toBe(false);

    const evId = new mongoose.Types.ObjectId();
    const evDoc = {
      _id: evId,
      status: 'published',
      save: vi.fn().mockResolvedValue(true),
    };
    vi.spyOn(Event, 'findById').mockResolvedValue(evDoc);

    const takedownRes = await request(app)
      .patch(`/api/admin/events/${evId}/takedown`)
      .set('Cookie', [`adminToken=${adminToken}`]);
    expect(takedownRes.status).toBe(200);
    expect(takedownRes.body.event.status).toBe('cancelled');
  });
});
