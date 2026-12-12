import { EMAIL_ACTIONS } from './pipeline.js';

// The action keys a deep link is allowed to carry -- derived from
// pipeline.js's EMAIL_ACTIONS (the single source of truth) instead of a
// separately hardcoded copy. Anything else is simply invalid (NFR3's
// safe-degrade).
export function isValidLinkAction(action) {
  return EMAIL_ACTIONS.some((a) => a.key === action);
}

export function getLinkActionLabel(action) {
  const entry = EMAIL_ACTIONS.find((a) => a.key === action);
  return entry ? entry.label : '';
}

// Reads `cadet` and `action` from a URLSearchParams-compatible query
// string. Returns null unless both are present -- only a cadet ID and an
// action key ever travel in the URL, never PII (FR2.2).
export function parseActionLink(search) {
  const params = new URLSearchParams(search);
  const cadetId = params.get('cadet');
  const action = params.get('action');
  if (!cadetId || !action) return null;
  return { cadetId, action };
}

// Mirrors the existing touch() pattern in DetailView.jsx -- this is the
// only place the actual mutation happens (FR2.3).
export function applyLinkAction(cadet, action, dateStr) {
  return { ...cadet, [action]: dateStr, lastTouched: dateStr };
}

export function buildActionLink(origin, basePath, cadetId, action) {
  const url = new URL(basePath, origin);
  url.searchParams.set('cadet', cadetId);
  url.searchParams.set('action', action);
  return url.toString();
}
