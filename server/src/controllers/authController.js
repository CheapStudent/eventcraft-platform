import Organization from '../models/Organization.js';
import {
  comparePassword,
  getAuthCookieOptions,
  hashPassword,
  signOrgToken,
} from '../utils/authUtils.js';
import { formatZodError, loginSchema, signupSchema } from '../utils/validators.js';
import { toPublicUploadPath } from '../middleware/uploadMiddleware.js';

/** POST /api/auth/signup — Register a new organization and start an authenticated session. */
export async function signup(req, res, next) {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    const { name, email, phone, password, description } = parsed.data;
    const existing = await Organization.findOne({ email });
    if (existing) {
      return res.status(409).json({
        message: 'An organization with this email is already registered.',
      });
    }

    const passwordHash = await hashPassword(password);
    const logoUrl = req.file
      ? toPublicUploadPath(req.file.filename)
      : req.body.logoUrl || '';

    const org = await Organization.create({
      name,
      email,
      phone,
      passwordHash,
      logoUrl,
      description,
    });

    const token = signOrgToken(org._id);
    res.cookie('token', token, getAuthCookieOptions());

    return res.status(201).json({
      message: 'Organization registered successfully.',
      token,
      organization: org.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/** POST /api/auth/login — Authenticate an existing organization. */
export async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(formatZodError(parsed.error));
    }

    const { email, password } = parsed.data;
    const org = await Organization.findOne({ email }).select('+passwordHash');

    if (!org) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isPasswordValid = await comparePassword(password, org.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!org.isActive) {
      return res.status(403).json({
        message: 'This organization account is deactivated. Please contact support.',
      });
    }

    const token = signOrgToken(org._id);
    res.cookie('token', token, getAuthCookieOptions());

    return res.status(200).json({
      message: 'Logged in successfully.',
      token,
      organization: org.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/** POST /api/auth/logout — Clear the organization auth cookie. */
export function logout(_req, res) {
  res.clearCookie('token', {
    ...getAuthCookieOptions(),
    maxAge: 0,
  });
  return res.status(200).json({ message: 'Logged out successfully.' });
}

/** GET /api/auth/me — Return currently authenticated organization. */
export function getMe(req, res) {
  return res.status(200).json({
    organization: req.org.toJSON(),
  });
}
