import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import Organization from '../src/models/Organization.js';
import Event from '../src/models/Event.js';
import { signOrgToken } from '../src/utils/authUtils.js';
import { updateFormSchema } from '../src/utils/validators.js';
import {
  extractParticipantSummary,
  validateDynamicResponses,
} from '../src/utils/formValidator.js';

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

const sampleSchema = [
  { id: 'f-name', label: 'Full Name', type: 'short_text', required: true, options: [] },
  { id: 'f-email', label: 'Email', type: 'email', required: true, options: [] },
  { id: 'f-phone', label: 'Phone', type: 'phone', required: true, options: [] },
  { id: 'f-age', label: 'Age', type: 'number', required: false, options: [] },
  {
    id: 'f-year',
    label: 'Year',
    type: 'dropdown',
    required: true,
    options: ['1st', '2nd', '3rd'],
  },
  {
    id: 'f-tracks',
    label: 'Tracks',
    type: 'checkbox',
    required: false,
    options: ['AI', 'Web'],
  },
];

describe('Unit: updateFormSchema & validateDynamicResponses', () => {
  it('accepts valid schema with all field types and rejects missing options on choice fields', () => {
    expect(updateFormSchema.safeParse({ fields: sampleSchema }).success).toBe(true);

    const missingOptions = updateFormSchema.safeParse({
      fields: [{ id: 'f-1', label: 'City', type: 'dropdown', required: true, options: [] }],
    });
    expect(missingOptions.success).toBe(false);
  });

  it('validates required fields, email, phone, options, and extracts summary', () => {
    const bad = validateDynamicResponses(sampleSchema, {
      'f-name': '',
      'f-email': 'not-an-email',
      'f-phone': '12',
      'f-year': 'InvalidYear',
    });
    expect(bad.valid).toBe(false);
    expect(bad.fieldErrors['f-name']).toBeDefined();
    expect(bad.fieldErrors['f-email']).toBeDefined();
    expect(bad.fieldErrors['f-phone']).toBeDefined();
    expect(bad.fieldErrors['f-year']).toBeDefined();

    const good = validateDynamicResponses(sampleSchema, {
      'f-name': 'Rahul Sharma',
      'f-email': 'Rahul@Example.com',
      'f-phone': '+91 9876543210',
      'f-age': '21',
      'f-year': '3rd',
      'f-tracks': ['AI'],
    });
    expect(good.valid).toBe(true);
    expect(good.sanitized['f-email']).toBe('rahul@example.com');
    expect(good.sanitized['f-age']).toBe(21);

    const summary = extractParticipantSummary(sampleSchema, good.sanitized);
    expect(summary).toEqual({
      participantName: 'Rahul Sharma',
      participantEmail: 'rahul@example.com',
      participantPhone: '+91 9876543210',
    });
  });
});

describe('Integration: PATCH /api/events/:id/form', () => {
  it('saves formSchema for owning organization', async () => {
    const { orgId, token } = mockAuthOrg();
    const eventId = new mongoose.Types.ObjectId();
    const saveMock = vi.fn().mockResolvedValue(true);

    vi.spyOn(Event, 'findById').mockResolvedValue({
      _id: eventId,
      organizationId: orgId,
      formSchema: [],
      markModified: vi.fn(),
      save: saveMock,
    });

    const res = await request(app)
      .patch(`/api/events/${eventId}/form`)
      .set('Cookie', [`token=${token}`])
      .send({ fields: sampleSchema });

    expect(res.status).toBe(200);
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(res.body.event.formSchema).toHaveLength(6);
  });

  it('rejects duplicate field IDs with 400 and non-owner org with 403', async () => {
    const { orgId, token } = mockAuthOrg();
    const eventId = new mongoose.Types.ObjectId();

    vi.spyOn(Event, 'findById').mockResolvedValueOnce({
      _id: eventId,
      organizationId: orgId,
    });

    const dupRes = await request(app)
      .patch(`/api/events/${eventId}/form`)
      .set('Cookie', [`token=${token}`])
      .send({
        fields: [
          { id: 'dup', label: 'A', type: 'short_text', required: true },
          { id: 'dup', label: 'B', type: 'short_text', required: false },
        ],
      });
    expect(dupRes.status).toBe(400);

    vi.spyOn(Event, 'findById').mockResolvedValueOnce({
      _id: eventId,
      organizationId: new mongoose.Types.ObjectId(),
    });

    const forbiddenRes = await request(app)
      .patch(`/api/events/${eventId}/form`)
      .set('Cookie', [`token=${token}`])
      .send({ fields: sampleSchema });
    expect(forbiddenRes.status).toBe(403);
  });
});
