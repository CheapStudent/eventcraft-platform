import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import Organization from '../src/models/Organization.js';
import Event from '../src/models/Event.js';
import TicketCategory from '../src/models/TicketCategory.js';
import Registration from '../src/models/Registration.js';
import { signOrgToken } from '../src/utils/authUtils.js';
import {
  buildDefaultFormSchema,
  buildDefaultLandingConfig,
  generateUniqueSlug,
  slugifyTitle,
} from '../src/utils/eventUtils.js';
import { createEventSchema, ticketsConfigSchema } from '../src/utils/validators.js';

beforeAll(() => {
  process.env.JWT_SECRET = 'test_secret_key_for_vitest_only_32chars';
  process.env.NODE_ENV = 'test';
});

afterEach(() => {
  vi.restoreAllMocks();
});

function mockAuthOrg(orgId = new mongoose.Types.ObjectId()) {
  const token = signOrgToken(orgId.toString());
  vi.spyOn(Organization, 'findById').mockResolvedValue({
    _id: orgId,
    name: 'CodeSpark Club',
    email: 'team@codespark.in',
    isActive: true,
    toJSON() {
      return { _id: orgId.toString(), name: 'CodeSpark Club' };
    },
  });
  return { orgId, token };
}

describe('Unit: eventUtils & Phase 2 validators', () => {
  it('slugifies event titles cleanly', () => {
    expect(slugifyTitle('TechFest 2027! @ Delhi')).toBe('techfest-2027-delhi');
    expect(slugifyTitle('   ')).toBe('event');
  });

  it('generates unique slugs when collision occurs', async () => {
    const findOne = vi
      .fn()
      .mockReturnValueOnce({ select: vi.fn().mockResolvedValue({ _id: 'taken' }) })
      .mockReturnValueOnce({ select: vi.fn().mockResolvedValue(null) });

    const slug = await generateUniqueSlug('TechFest 2027', { findOne });
    expect(slug).toMatch(/^techfest-2027-[a-f0-9]{4}$/);
  });

  it('initializes all 7 required landing sections and starter form fields', () => {
    const landing = buildDefaultLandingConfig({
      title: 'TechFest 2027',
      description: 'Annual college fest',
    });
    expect(landing.sections.map((s) => s.type)).toEqual([
      'about',
      'schedule',
      'speakers',
      'sponsors',
      'venue',
      'faq',
      'contact',
    ]);

    const form = buildDefaultFormSchema();
    expect(form.length).toBeGreaterThanOrEqual(3);
    expect(form.map((f) => f.type)).toEqual(['short_text', 'email', 'phone']);
  });

  it('validates event time order and ticket registration date window', () => {
    const badEvent = createEventSchema.safeParse({
      title: 'Workshop',
      description: 'Hands on Node.js workshop',
      category: 'Workshop',
      eventDate: '2027-03-10',
      startTime: '14:00',
      endTime: '12:00',
      mode: 'offline',
      venue: 'Room 101',
      organizerName: 'CodeSpark',
      contactEmail: 'team@codespark.in',
    });
    expect(badEvent.success).toBe(false);

    const badTickets = ticketsConfigSchema.safeParse({
      maxCapacity: 100,
      regStartDate: '2027-03-10T10:00:00Z',
      regEndDate: '2027-03-09T10:00:00Z',
      categories: [{ name: 'General', quantity: 50 }],
    });
    expect(badTickets.success).toBe(false);
  });
});

describe('Integration: Dashboard, Event & Ticket APIs', () => {
  it('GET /api/dashboard returns org-scoped stats and upcoming/past split', async () => {
    const { orgId, token } = mockAuthOrg();
    const futureEventId = new mongoose.Types.ObjectId();
    const pastEventId = new mongoose.Types.ObjectId();

    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const pastDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    vi.spyOn(Event, 'find').mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([
          {
            _id: pastEventId,
            organizationId: orgId,
            title: 'Past Hackathon',
            status: 'closed',
            eventDate: pastDate,
          },
          {
            _id: futureEventId,
            organizationId: orgId,
            title: 'Upcoming Summit',
            status: 'published',
            eventDate: futureDate,
          },
        ]),
      }),
    });

    vi.spyOn(TicketCategory, 'find').mockReturnValue({
      lean: vi.fn().mockResolvedValue([
        { _id: new mongoose.Types.ObjectId(), eventId: futureEventId, name: 'General' },
      ]),
    });

    vi.spyOn(Registration, 'aggregate').mockResolvedValue([
      { _id: futureEventId, count: 4 },
      { _id: pastEventId, count: 2 },
    ]);

    vi.spyOn(Registration, 'find').mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            populate: vi.fn().mockReturnValue({
              lean: vi.fn().mockResolvedValue([
                {
                  _id: new mongoose.Types.ObjectId(),
                  registrationCode: 'EVT-101',
                  participantName: 'Rahul',
                  participantEmail: 'rahul@example.com',
                  eventId: { _id: futureEventId, title: 'Upcoming Summit' },
                  ticketCategoryId: { name: 'General' },
                  createdAt: new Date(),
                },
              ]),
            }),
          }),
        }),
      }),
    });

    const res = await request(app)
      .get('/api/dashboard')
      .set('Cookie', [`token=${token}`]);

    expect(res.status).toBe(200);
    expect(res.body.stats).toEqual({
      totalEvents: 2,
      activeEvents: 1,
      totalRegistrations: 6,
    });
    expect(res.body.upcomingEvents).toHaveLength(1);
    expect(res.body.pastEvents).toHaveLength(1);
    expect(res.body.recentRegistrations[0].participantName).toBe('Rahul');
  });

  it('POST /api/events creates draft event with unique slug and defaults', async () => {
    const { orgId, token } = mockAuthOrg();
    vi.spyOn(Event, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });
    vi.spyOn(Event, 'create').mockImplementation(async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      ...doc,
    }));

    const res = await request(app)
      .post('/api/events')
      .set('Cookie', [`token=${token}`])
      .send({
        title: 'TechFest 2027',
        description: 'Annual developer conference and hackathon',
        category: 'Technology',
        eventDate: '2027-04-15',
        startTime: '10:00',
        endTime: '17:00',
        mode: 'offline',
        venue: 'Main Auditorium',
        organizerName: 'CodeSpark Club',
        contactEmail: 'team@codespark.in',
      });

    expect(res.status).toBe(201);
    expect(res.body.event.slug).toBe('techfest-2027');
    expect(res.body.event.status).toBe('draft');
    expect(String(res.body.event.organizationId)).toBe(String(orgId));
    expect(res.body.event.landingConfig.sections).toHaveLength(7);
  });

  it('GET /api/events/:id blocks access from another organization with 403', async () => {
    const { token } = mockAuthOrg();
    const otherOrgId = new mongoose.Types.ObjectId();
    const eventId = new mongoose.Types.ObjectId();

    vi.spyOn(Event, 'findById').mockResolvedValue({
      _id: eventId,
      organizationId: otherOrgId,
      title: 'Secret Org Event',
    });

    const res = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Cookie', [`token=${token}`]);

    expect(res.status).toBe(403);
  });

  it('PUT /api/events/:id/tickets blocks reducing quantity below bookedCount', async () => {
    const { orgId, token } = mockAuthOrg();
    const eventId = new mongoose.Types.ObjectId();
    const catId = new mongoose.Types.ObjectId();

    vi.spyOn(Event, 'findById').mockResolvedValue({
      _id: eventId,
      organizationId: orgId,
      save: vi.fn(),
    });

    vi.spyOn(TicketCategory, 'find').mockResolvedValue([
      {
        _id: catId,
        eventId,
        name: 'VIP Pass',
        quantity: 20,
        bookedCount: 10,
      },
    ]);

    const res = await request(app)
      .put(`/api/events/${eventId}/tickets`)
      .set('Cookie', [`token=${token}`])
      .send({
        maxCapacity: 50,
        regStartDate: '2027-04-01T09:00:00Z',
        regEndDate: '2027-04-14T23:59:00Z',
        categories: [{ _id: catId.toString(), name: 'VIP Pass', quantity: 5 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/booked seats/i);
  });

  it('PATCH /api/events/:id locks schedule/venue while published and allows title/description updates', async () => {
    const { orgId, token } = mockAuthOrg();
    const eventId = new mongoose.Types.ObjectId();
    const saveMock = vi.fn().mockResolvedValue(true);

    vi.spyOn(Event, 'findById').mockResolvedValue({
      _id: eventId,
      organizationId: orgId,
      status: 'published',
      title: 'TechFest',
      category: 'Technology',
      description: 'Annual summit',
      eventDate: new Date('2026-12-15T00:00:00.000Z'),
      startTime: '10:00',
      endTime: '17:00',
      mode: 'offline',
      venue: 'Noida',
      organizerName: 'CodeClub',
      contactEmail: 'team@codeclub.in',
      contactPhone: '',
      save: saveMock,
    });

    const lockedRes = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Cookie', [`token=${token}`])
      .send({ venue: 'Mumbai' });
    expect(lockedRes.status).toBe(400);
    expect(lockedRes.body.message).toMatch(/locked/i);

    const allowedRes = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Cookie', [`token=${token}`])
      .send({ title: 'TechFest Updated', description: 'Updated description text' });
    expect(allowedRes.status).toBe(200);
    expect(saveMock).toHaveBeenCalledTimes(1);
  });
});
