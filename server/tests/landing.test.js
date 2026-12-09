import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import Organization from '../src/models/Organization.js';
import Event from '../src/models/Event.js';
import { signOrgToken } from '../src/utils/authUtils.js';
import { landingConfigSchema } from '../src/utils/validators.js';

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

const sampleLandingPayload = {
  templateId: 'editorial',
  theme: {
    primaryColor: '#059669',
    accentColor: '#064e3b',
    fontFamily: 'Poppins',
  },
  hero: {
    heading: 'TechFest 2027 Live',
    subheading: 'Biggest student developer summit',
    bannerUrl: '/uploads/banner.png',
    highlights: ['Free Swags', 'Certificates'],
  },
  sections: [
    {
      id: 'sec-speakers',
      type: 'speakers',
      title: 'Speakers',
      enabled: true,
      data: { items: [{ name: 'Asha Rao', role: 'CTO', bio: 'AI builder', photoUrl: '' }] },
    },
    {
      id: 'sec-about',
      type: 'about',
      title: 'About the Event',
      enabled: true,
      data: { content: 'Full day of workshops and talks.' },
    },
  ],
};

describe('Unit: landingConfigSchema', () => {
  it('accepts valid modern and editorial configurations', () => {
    const res = landingConfigSchema.safeParse(sampleLandingPayload);
    expect(res.success).toBe(true);
  });

  it('rejects invalid hex color or unsupported section type', () => {
    const badColor = landingConfigSchema.safeParse({
      ...sampleLandingPayload,
      theme: { primaryColor: 'blue', accentColor: '#000000', fontFamily: 'Inter' },
    });
    expect(badColor.success).toBe(false);

    const badSection = landingConfigSchema.safeParse({
      ...sampleLandingPayload,
      sections: [{ id: 's1', type: 'unknown', title: 'Bad', enabled: true, data: {} }],
    });
    expect(badSection.success).toBe(false);
  });
});

describe('Integration: Landing Builder & Upload APIs', () => {
  it('PATCH /api/events/:id/landing saves customized landingConfig for owner', async () => {
    const { orgId, token } = mockAuthOrg();
    const eventId = new mongoose.Types.ObjectId();
    const saveMock = vi.fn().mockResolvedValue(true);

    vi.spyOn(Event, 'findById').mockResolvedValue({
      _id: eventId,
      organizationId: orgId,
      title: 'TechFest 2027',
      landingConfig: {},
      markModified: vi.fn(),
      save: saveMock,
    });

    const res = await request(app)
      .patch(`/api/events/${eventId}/landing`)
      .set('Cookie', [`token=${token}`])
      .send(sampleLandingPayload);

    expect(res.status).toBe(200);
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(res.body.event.landingConfig.templateId).toBe('editorial');
    expect(res.body.event.landingConfig.sections[0].type).toBe('speakers');
  });

  it('PATCH /api/events/:id/landing returns 403 for non-owner org', async () => {
    const { token } = mockAuthOrg();
    const eventId = new mongoose.Types.ObjectId();

    vi.spyOn(Event, 'findById').mockResolvedValue({
      _id: eventId,
      organizationId: new mongoose.Types.ObjectId(),
    });

    const res = await request(app)
      .patch(`/api/events/${eventId}/landing`)
      .set('Cookie', [`token=${token}`])
      .send(sampleLandingPayload);

    expect(res.status).toBe(403);
  });

  it('POST /api/upload/image requires authentication and an image file', async () => {
    const unauth = await request(app).post('/api/upload/image');
    expect(unauth.status).toBe(401);

    const { token } = mockAuthOrg();
    const noFile = await request(app)
      .post('/api/upload/image')
      .set('Cookie', [`token=${token}`]);
    expect(noFile.status).toBe(400);
  });
});
