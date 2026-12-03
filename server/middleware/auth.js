/**
 * Require request to come from allowed origin (Referer) and have valid session.
 * Session is issued on first request from allowed origin (no login required for view-only).
 */

const allowedOrigin = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';

function normalizeOrigin(ref) {
  if (!ref || typeof ref !== 'string') return null;
  try {
    const u = new URL(ref);
    return u.origin;
  } catch {
    return null;
  }
}

/** True when Origin (or Referer URL origin) is on the allowlist — exact match only (no Referer prefix tricks). */
export function isAllowedAppOrigin(req, allowed = allowedOrigin) {
  const referer = req.get('Referer') || req.get('Referrer');
  const originHeader = req.get('Origin');
  const requestOrigin = originHeader || normalizeOrigin(referer);
  if (!requestOrigin) return false;
  const allowedOrigins = allowed.split(',').map((o) => o.trim()).filter(Boolean);
  return allowedOrigins.includes(requestOrigin);
}

export function requireAppOrigin(req, res, next) {
  if (!isAllowedAppOrigin(req)) {
    return res.status(403).json({ error: 'Forbidden: invalid or missing origin/referer' });
  }
  next();
}

export function requireSession(req, res, next) {
  if (!req.session?.allowed) {
    req.session = req.session || {};
    req.session.allowed = true;
  }
  next();
}
