import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import Organization from '../src/models/Organization.js';
import Event from '../src/models/Event.js';
import TicketCategory from '../src/models/TicketCategory.js';
import Registration from '../src/models/Registration.js';
import { signOrgToken } from '../src/utils/authUtils.js';
import { escapeCsvCell, formatRegistrationsToCSV } from '../src/utils/csvExporter.js';
import { buildRegistrationFilterQuery } from '../src/utils/registrationQueryUtils.js';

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

describe('Unit: csvExporter & registrationQueryUtils', () => {
  it('escapes quotes, commas, formulas while preserving phone numbers', () => {
    expect(escapeCsvCell('+91 9876543210')).toBe('+91 9876543210');
    expect(escapeCsvCell('Hello, "World"')).toBe('"Hello, ""World"""');
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell(['AI', 'Web'])).toBe('AI; Web');
  });

  it('formats registrations with dynamic form columns to CSV', () => {
    const csv = formatRegistrationsToCSV(
      [
        {
          registrationCode: 'REG-1001',
          participantName: 'Rahul Sharma',
          participantEmail: 'rahul@example.com',
          participantPhone: '+91 9876543210',
          ticketCategoryId: { name: 'Student Pass' },
          createdAt: '2027-01-10T10:00:00.000Z',
          responses: { 'f-college': 'IIT Delhi, Campus', 'f-tracks': ['AI', 'Cloud'] },
        },
      ],
      [
        { id: 'f-college', label: 'College' },
        { id: 'f-tracks', label: 'Tracks' },
      ]
    );

    const lines = csv.split('\r\n');
    expect(lines[0]).toBe(
      'Registration ID,Participant Name,Email,Phone,Ticket Category,Registered At,College,Tracks'
    );
    expect(lines[1]).toContain('REG-1001,Rahul Sharma,rahul@example.com,+91 9876543210,Student Pass');
    expect(lines[1]).toContain('"IIT Delhi, Campus",AI; Cloud');
  });

  it('builds safe MongoDB filter query for search, category, and date range', () => {
    const eventId = new mongoose.Types.ObjectId();
    const catId = new mongoose.Types.ObjectId().toString();
    const query = buildRegistrationFilterQuery({
      eventId,
      search: 'rahul',
      ticketCategoryId: catId,
      fromDate: '2027-01-01',
      toDate: '2027-01-15',
    });

    expect(query.eventId).toBe(eventId);
    expect(query.$or).toHaveLength(4);
    expect(String(query.ticketCategoryId)).toBe(catId);
    expect(query.createdAt.$gte).toBeInstanceOf(Date);
    expect(query.createdAt.$lte).toBeInstanceOf(Date);
  });
});

describe('Integration: Event Management & CSV Export APIs', () => {
  it('GET /api/events/:id/manage returns per-event stats and category breakdown', async () => {
    const { orgId, token } = mockAuthOrg();
    const eventId = new mongoose.Types.ObjectId();

    vi.spyOn(Event, 'findById').mockResolvedValue({
      _id: eventId,
      organizationId: orgId,
      title: 'TechFest',
      status: 'published',
      maxCapacity: 100,
    });
    vi.spyOn(TicketCategory, 'find').mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([
          { _id: new mongoose.Types.ObjectId(), name: 'General', quantity: 60, bookedCount: 12 },
          { _id: new mongoose.Types.ObjectId(), name: 'VIP', quantity: 40, bookedCount: 3 },
        ]),
      }),
    });
    vi.spyOn(Registration, 'find').mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(
          Array.from({ length: 15 }, (_, idx) => ({
            createdAt: new Date(`2027-01-${idx < 10 ? '05' : '06'}T10:00:00Z`),
          }))
        ),
      }),
    });

    const res = await request(app)
      .get(`/api/events/${eventId}/manage`)
      .set('Cookie', [`token=${token}`]);

    expect(res.status).toBe(200);
    expect(res.body.stats.totalRegistrations).toBe(15);
    expect(res.body.stats.remainingSeats).toBe(85);
    expect(res.body.stats.categories).toHaveLength(2);
    expect(res.body.stats.registrationsOverTime).toEqual([
      { date: '2027-01-05', count: 10 },
      { date: '2027-01-06', count: 5 },
    ]);
  });

  it('GET /api/events/:id/registrations/export streams downloadable CSV', async () => {
    const { orgId, token } = mockAuthOrg();
    const eventId = new mongoose.Types.ObjectId();

    vi.spyOn(Event, 'findById').mockResolvedValue({
      _id: eventId,
      organizationId: orgId,
      slug: 'techfest-2027',
      formSchema: [{ id: 'f-college', label: 'College' }],
    });

    vi.spyOn(Registration, 'find').mockReturnValue({
      sort: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue([
            {
              registrationCode: 'REG-99',
              participantName: 'Amit',
              participantEmail: 'amit@example.com',
              participantPhone: '9876543210',
              ticketCategoryId: { name: 'General' },
              createdAt: new Date('2027-01-10T10:00:00Z'),
              responses: { 'f-college': 'NIT' },
            },
          ]),
        }),
      }),
    });

    const res = await request(app)
      .get(`/api/events/${eventId}/registrations/export`)
      .set('Cookie', [`token=${token}`]);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toContain('techfest-2027-participants.csv');
    expect(res.text).toContain('REG-99,Amit,amit@example.com,9876543210,General');
    expect(res.text).toContain('NIT');
  });

  it('DELETE /api/events/:id deletes owned event and blocks non-owner with 403', async () => {
    const { orgId, token } = mockAuthOrg();
    const eventId = new mongoose.Types.ObjectId();

    vi.spyOn(Event, 'findById').mockResolvedValueOnce({
      _id: eventId,
      organizationId: new mongoose.Types.ObjectId(),
    });
    const forbidden = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Cookie', [`token=${token}`]);
    expect(forbidden.status).toBe(403);

    vi.spyOn(Event, 'findById').mockResolvedValueOnce({
      _id: eventId,
      organizationId: orgId,
    });
    const delReg = vi.spyOn(Registration, 'deleteMany').mockResolvedValue({ deletedCount: 2 });
    const delCat = vi.spyOn(TicketCategory, 'deleteMany').mockResolvedValue({ deletedCount: 2 });
    const delEv = vi.spyOn(Event, 'deleteOne').mockResolvedValue({ deletedCount: 1 });

    const ok = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Cookie', [`token=${token}`]);
    expect(ok.status).toBe(200);
    expect(delReg).toHaveBeenCalledTimes(1);
    expect(delCat).toHaveBeenCalledTimes(1);
    expect(delEv).toHaveBeenCalledTimes(1);
  });
});
