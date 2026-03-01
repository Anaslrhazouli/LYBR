export const AUTH_COOKIE_NAME = 'access_token';

const COOKIE_BASE = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? ('none' as const) : ('lax' as const),
  path: '/',
};

const ONE_HOUR_MS = 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export const AUTH_COOKIE_OPTIONS = { ...COOKIE_BASE, maxAge: ONE_HOUR_MS };

export const REMEMBER_ME_COOKIE_OPTIONS = { ...COOKIE_BASE, maxAge: THIRTY_DAYS_MS };
