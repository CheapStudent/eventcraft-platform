import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const SALT_ROUNDS = 10;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return secret;
}

/** Hash a plaintext password using bcrypt. */
export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/** Compare a plaintext password against a stored bcrypt hash. */
export async function comparePassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

/** Sign a short-lived JWT carrying the organization ID. */
export function signOrgToken(orgId) {
  return jwt.sign({ orgId: String(orgId), role: 'organization' }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

/** Verify an organization JWT and return its decoded payload. */
export function verifyOrgToken(token) {
  return jwt.verify(token, getJwtSecret());
}

/** Sign a short-lived JWT carrying the platform admin ID. */
export function signAdminToken(adminId) {
  return jwt.sign({ adminId: String(adminId), role: 'admin' }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

/** Verify an admin JWT and return its decoded payload. */
export function verifyAdminToken(token) {
  return jwt.verify(token, getJwtSecret());
}

/** Build consistent cookie options for auth session cookies. */
export function getAuthCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}
