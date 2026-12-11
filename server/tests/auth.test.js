import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import Organization from '../src/models/Organization.js';
import Event from '../src/models/Event.js';
import {
  comparePassword,
  hashPassword,
  signOrgToken,
  verifyOrgToken,
} from '../src/utils/authUtils.js';
import { formatZodError, loginSchema, signupSchema } from '../src/utils/validators.js';
import { verifyEventOwnership } from '../src/middleware/authMiddleware.js';

beforeAll(() => {
  process.env.JWT_SECRET = 'test_secret_key_for_vitest_only_32chars';
  process.env.NODE_ENV = 'test';
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Unit: authUtils & validators', () => {
  it('hashes and verifies passwords accurately', async () => {
    const hash = await hashPassword('Secret123!');
    expect(hash).not.toBe('Secret123!');
    expect(await comparePassword('Secret123!', hash)).toBe(true);
    expect(await comparePassword('WrongPass', hash)).toBe(false);
  });

  it('signs and verifies organization JWT tokens', () => {
    const orgId = new mongoose.Types.ObjectId().toString();
    const token = signOrgToken(orgId);
    const decoded = verifyOrgToken(token);

    expect(decoded.orgId).toBe(orgId);
    expect(decoded.role).toBe('organization');
    expect(() => verifyOrgToken(`${token}tampered`)).toThrow();
  });

  it('validates signup and login schemas with clean errors', () => {
    const validSignup = signupSchema.safeParse({
      name: 'CodeSpark Club',
      email: 'Team@CodeSpark.in',
      phone: '+91 9876543210',
      password: 'password123',
      description: 'Student community',
    });
    expect(validSignup.success).toBe(true);
    expect(validSignup.data.email).toBe('team@codespark.in');

    const badSignup = signupSchema.safeParse({
      name: 'A',
      email: 'not-an-email',
      phone: '12',
      password: '123',
    });
    expect(badSignup.success).toBe(false);
    const formatted = formatZodError(badSignup.error);
    expect(formatted.fieldErrors.name).toBeDefined();
    expect(formatted.fieldErrors.email).toBeDefined();
    expect(formatted.fieldErrors.phone).toBeDefined();
    expect(formatted.fieldErrors.password).toBeDefined();

    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'secret' }).success).toBe(true);
  });
});

describe('Unit: verifyEventOwnership middleware', () => {
  function mockRes() {
    const res = {};
    res.status = vi.fn().mockReturnValue(res);
    res.json = vi.fn().mockReturnValue(res);
    return res;
  }

  it('rejects invalid ObjectId with 400', async () => {
    const req = { params: { id: 'invalid-id' }, orgId: new mongoose.Types.ObjectId() };
    const res = mockRes();
    const next = vi.fn();

    await verifyEventOwnership(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 404 when event does not exist', async () => {
    vi.spyOn(Event, 'findById').mockResolvedValue(null);
    const req = {
      params: { id: new mongoose.Types.ObjectId().toString() },
      orgId: new mongoose.Types.ObjectId(),
    };
    const res = mockRes();
    const next = vi.fn();

    await verifyEventOwnership(req, res, next);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(next).not.toHaveBeenCalled();
  });

  it('blocks access with 403 when event belongs to a different organization', async () => {
    const ownerOrgId = new mongoose.Types.ObjectId();
    const otherOrgId = new mongoose.Types.ObjectId();
    vi.spyOn(Event, 'findById').mockResolvedValue({
      _id: new mongoose.Types.ObjectId(),
      organizationId: ownerOrgId,
    });

    const req = {
      params: { id: new mongoose.Types.ObjectId().toString() },
      orgId: otherOrgId,
    };
    const res = mockRes();
    const next = vi.fn();

    await verifyEventOwnership(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('attaches event and calls next when owner matches', async () => {
    const ownerOrgId = new mongoose.Types.ObjectId();
    const mockEvent = {
      _id: new mongoose.Types.ObjectId(),
      organizationId: ownerOrgId,
    };
    vi.spyOn(Event, 'findById').mockResolvedValue(mockEvent);

    const req = {
      params: { id: mockEvent._id.toString() },
      orgId: ownerOrgId,
    };
    const res = mockRes();
    const next = vi.fn();

    await verifyEventOwnership(req, res, next);
    expect(req.event).toBe(mockEvent);
    expect(next).toHaveBeenCalledTimes(1);
  });
});

describe('Integration: Auth API routes', () => {
  it('GET /api/health returns 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /api/auth/signup registers org, sets cookie, and omits passwordHash', async () => {
    const orgId = new mongoose.Types.ObjectId();
    vi.spyOn(Organization, 'findOne').mockResolvedValue(null);
    vi.spyOn(Organization, 'create').mockImplementation(async (doc) => ({
      _id: orgId,
      ...doc,
      isActive: true,
      toJSON() {
        return {
          _id: orgId.toString(),
          name: doc.name,
          email: doc.email,
          phone: doc.phone,
          logoUrl: doc.logoUrl,
          description: doc.description,
          isActive: true,
        };
      },
    }));

    const res = await request(app).post('/api/auth/signup').send({
      name: 'CodeSpark Club',
      email: 'team@codespark.in',
      phone: '+91 9876543210',
      password: 'password123',
      description: 'Tech community',
    });

    expect(res.status).toBe(201);
    expect(res.body.organization.email).toBe('team@codespark.in');
    expect(res.body.organization.passwordHash).toBeUndefined();
    expect(res.headers['set-cookie']?.[0]).toContain('token=');
  });

  it('POST /api/auth/signup returns 409 on duplicate email', async () => {
    vi.spyOn(Organization, 'findOne').mockResolvedValue({ _id: 'existing' });

    const res = await request(app).post('/api/auth/signup').send({
      name: 'CodeSpark Club',
      email: 'team@codespark.in',
      phone: '+91 9876543210',
      password: 'password123',
    });

    expect(res.status).toBe(409);
  });

  it('POST /api/auth/login validates credentials and blocks deactivated orgs', async () => {
    const passwordHash = await hashPassword('password123');
    const orgId = new mongoose.Types.ObjectId();

    const makeQuery = (result) => ({
      select: vi.fn().mockResolvedValue(result),
    });

    vi.spyOn(Organization, 'findOne').mockReturnValueOnce(
      makeQuery({
        _id: orgId,
        name: 'CodeSpark Club',
        email: 'team@codespark.in',
        passwordHash,
        isActive: true,
        toJSON() {
          return { _id: orgId.toString(), name: 'CodeSpark Club', email: 'team@codespark.in' };
        },
      })
    );

    const okRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'team@codespark.in', password: 'password123' });

    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toBeTruthy();
    expect(okRes.headers['set-cookie']?.[0]).toContain('token=');

    vi.spyOn(Organization, 'findOne').mockReturnValueOnce(
      makeQuery({
        _id: orgId,
        email: 'team@codespark.in',
        passwordHash,
        isActive: false,
      })
    );

    const blockedRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'team@codespark.in', password: 'password123' });

    expect(blockedRes.status).toBe(403);
  });

  it('GET /api/auth/me requires valid session cookie', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const orgId = new mongoose.Types.ObjectId();
    const token = signOrgToken(orgId.toString());
    vi.spyOn(Organization, 'findById').mockResolvedValue({
      _id: orgId,
      name: 'CodeSpark Club',
      email: 'team@codespark.in',
      isActive: true,
      toJSON() {
        return { _id: orgId.toString(), name: 'CodeSpark Club', email: 'team@codespark.in' };
      },
    });

    const authed = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`token=${token}`]);

    expect(authed.status).toBe(200);
    expect(authed.body.organization.name).toBe('CodeSpark Club');

    const bearerAuthed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(bearerAuthed.status).toBe(200);
    expect(bearerAuthed.body.organization.name).toBe('CodeSpark Club');
  });
});
