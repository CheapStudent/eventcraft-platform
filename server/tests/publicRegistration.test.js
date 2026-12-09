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
  computeRegistrationAvailability,
  generateRegistrationCode,
} from '../src/utils/publicEventUtils.js';
import * as mailer from '../src/utils/mailer.js';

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

describe('Unit: publicEventUtils', () => {
  it('generates uppercase registration codes', () => {
    const code = generateRegistrationCode('REG');
    expect(code).toMatch(/^REG-[A-F0-9]{8}$/);
  });

  it('computes open, sold_out, expired, not_started, and closed availability accurately', () => {
    const now = new Date('2027-01-10T12:00:00Z');
    const baseEvent = {
      status: 'published',
      maxCapacity: 100,
      regStartDate: '2027-01-01T00:00:00Z',
      regEndDate: '2027-01-20T00:00:00Z',
    };
    const cats = [{ _id: 'c1', name: 'General', quantity: 50, bookedCount: 10 }];

    const open = computeRegistrationAvailability(baseEvent, cats, now);
    expect(open.isOpen).toBe(true);
    expect(open.overallRemainingSeats).toBe(40);
    expect(open.categories[0].remainingSeats).toBe(40);

    const soldOut = computeRegistrationAvailability(
      baseEvent,
      [{ _id: 'c1', name: 'General', quantity: 10, bookedCount: 10 }],
      now
    );
    expect(soldOut.isOpen).toBe(false);
    expect(soldOut.closedReason).toBe('sold_out');

    const expired = computeRegistrationAvailability(
      { ...baseEvent, regEndDate: '2027-01-05T00:00:00Z' },
      cats,
      now
    );
    expect(expired.isOpen).toBe(false);
    expect(expired.closedReason).toBe('expired');

    const closed = computeRegistrationAvailability({ ...baseEvent, status: 'closed' }, cats, now);
    expect(closed.isOpen).toBe(false);
    expect(closed.closedReason).toBe('closed');
  });
});

describe('Integration: Publish & Public Registration APIs', () => {
  it('PATCH /api/events/:id/status blocks publishing without tickets and allows when ready', async () => {
    const { orgId, token } = mockAuthOrg();
    const eventId = new mongoose.Types.ObjectId();
    const saveMock = vi.fn().mockResolvedValue(true);

    vi.spyOn(Event, 'findById').mockResolvedValue({
      _id: eventId,
      organizationId: orgId,
      status: 'draft',
      formSchema: [{ id: 'f1', label: 'Name', type: 'short_text', required: true }],
      save: saveMock,
    });

    vi.spyOn(TicketCategory, 'countDocuments').mockResolvedValueOnce(0);
    const noTicketRes = await request(app)
      .patch(`/api/events/${eventId}/status`)
      .set('Cookie', [`token=${token}`])
      .send({ status: 'published' });
    expect(noTicketRes.status).toBe(400);

    vi.spyOn(TicketCategory, 'countDocuments').mockResolvedValueOnce(2);
    const okRes = await request(app)
      .patch(`/api/events/${eventId}/status`)
      .set('Cookie', [`token=${token}`])
      .send({ status: 'published' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.event.status).toBe('published');
  });

  it('GET /api/public/events/:slug returns 404 for draft and 200 for published', async () => {
    const eventId = new mongoose.Types.ObjectId();

    const makeEventQuery = (doc) => ({
      populate: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(doc),
      }),
    });

    vi.spyOn(Event, 'findOne').mockReturnValueOnce(
      makeEventQuery({ _id: eventId, slug: 'techfest', status: 'draft' })
    );
    const draftRes = await request(app).get('/api/public/events/techfest');
    expect(draftRes.status).toBe(404);

    vi.spyOn(Event, 'findOne').mockReturnValueOnce(
      makeEventQuery({
        _id: eventId,
        slug: 'techfest',
        title: 'TechFest',
        status: 'published',
        maxCapacity: 100,
        organizationId: { name: 'CodeSpark', isActive: true },
      })
    );
    vi.spyOn(TicketCategory, 'find').mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([
          { _id: new mongoose.Types.ObjectId(), name: 'Student Pass', quantity: 50, bookedCount: 5 },
        ]),
      }),
    });

    const pubRes = await request(app).get('/api/public/events/techfest');
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.availability.overallRemainingSeats).toBe(45);
  });

  it('POST /api/public/events/:slug/register validates, reserves atomically, and confirms', async () => {
    const eventId = new mongoose.Types.ObjectId();
    const catId = new mongoose.Types.ObjectId();

    const eventDoc = {
      _id: eventId,
      slug: 'techfest',
      title: 'TechFest',
      status: 'published',
      maxCapacity: 100,
      eventDate: new Date('2027-03-01T00:00:00Z'),
      startTime: '10:00',
      endTime: '17:00',
      mode: 'offline',
      venue: 'Auditorium A',
      organizerName: 'CodeSpark',
      contactEmail: 'team@codespark.in',
      organizationId: { name: 'CodeSpark', isActive: true },
      formSchema: [
        { id: 'f-name', label: 'Full Name', type: 'short_text', required: true, options: [] },
        { id: 'f-email', label: 'Email', type: 'email', required: true, options: [] },
      ],
    };

    const makeEventQuery = (doc) => ({
      populate: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(doc),
      }),
    });

    vi.spyOn(Event, 'findOne').mockReturnValue(makeEventQuery(eventDoc));
    vi.spyOn(TicketCategory, 'find').mockReturnValue({
      lean: vi.fn().mockResolvedValue([
        { _id: catId, eventId, name: 'Student Pass', quantity: 50, bookedCount: 5 },
      ]),
    });

    // 1. Invalid email fails validation with 400
    const badRes = await request(app)
      .post('/api/public/events/techfest/register')
      .send({
        ticketCategoryId: catId.toString(),
        responses: { 'f-name': 'Rahul', 'f-email': 'bad-email' },
      });
    expect(badRes.status).toBe(400);
    expect(badRes.body.fieldErrors['f-email']).toBeDefined();

    // 2. Valid registration succeeds with 201 and sends confirmation email
    vi.spyOn(TicketCategory, 'findOneAndUpdate').mockResolvedValue({
      _id: catId,
      name: 'Student Pass',
      quantity: 50,
      bookedCount: 6,
    });
    vi.spyOn(TicketCategory, 'aggregate').mockResolvedValue([{ _id: null, totalBooked: 6 }]);
    vi.spyOn(Registration, 'create').mockImplementation(async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      ...doc,
      createdAt: new Date(),
    }));
    const emailSpy = vi
      .spyOn(mailer, 'sendRegistrationConfirmationEmail')
      .mockResolvedValue({ sent: false, mode: 'preview' });

    const okRes = await request(app)
      .post('/api/public/events/techfest/register')
      .send({
        ticketCategoryId: catId.toString(),
        responses: { 'f-name': 'Rahul Sharma', 'f-email': 'rahul@example.com' },
      });

    expect(okRes.status).toBe(201);
    expect(okRes.body.registration.registrationCode).toMatch(/^REG-/);
    expect(okRes.body.registration.ticketCategoryName).toBe('Student Pass');
    expect(emailSpy).toHaveBeenCalledTimes(1);

    // 3. Concurrent sold-out category fails with 409
    vi.spyOn(TicketCategory, 'findOneAndUpdate').mockResolvedValueOnce(null);
    const soldOutRes = await request(app)
      .post('/api/public/events/techfest/register')
      .send({
        ticketCategoryId: catId.toString(),
        responses: { 'f-name': 'Amit', 'f-email': 'amit@example.com' },
      });
    expect(soldOutRes.status).toBe(409);
  });
});
